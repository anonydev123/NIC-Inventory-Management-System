from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from .models import ItemRequest, RequestItem, ApprovalLog, RequestStatus
from .serializers import ItemRequestSerializer, ApprovalLogSerializer
from accounts.permissions import IsClerk, IsHOD, CanApproveRequest
from inventory.models import InventoryItem, StockHistory


class ItemRequestViewSet(viewsets.ModelViewSet):
    queryset = ItemRequest.objects.select_related('requester').prefetch_related('items').all()
    serializer_class = ItemRequestSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ['status', 'priority']
    search_fields = ['request_number', 'notes']
    ordering_fields = ['created_at', 'updated_at', 'priority']
    ordering = ['-created_at']

    def get_queryset(self):
        user = self.request.user
        user_role = user.role.upper() if user.role else ""
        queryset = super().get_queryset()
        
        # Superuser / Admin bypass
        if user.is_superuser or user_role in ['SUPER_HEAD', 'ADMIN']:
            return queryset
        
        # Role-based filtering with departmental isolation
        if user_role == 'WORKER':
            return queryset.filter(requester=user)
        elif user_role == 'CLERK':
            return queryset.filter(requester__department_obj=user.department_obj)
        elif user_role == 'HOD':
            # HODs see all requests in their department (unfiltered by status for history)
            return queryset.filter(requester__department_obj=user.department_obj)
        
        return queryset.none()

    @action(detail=False, methods=['get'], permission_classes=[IsClerk])
    def ready_to_issue(self, request):
        """Worker requests that are HOD-approved and ready for the Clerk to issue"""
        user = request.user
        approved_requests = ItemRequest.objects.filter(
            requester__department_obj=user.department_obj,
            status=RequestStatus.APPROVED
        ).select_related('requester').prefetch_related('items')
        
        serializer = self.get_serializer(approved_requests, many=True)
        return Response(serializer.data)

    def perform_create(self, serializer):
        serializer.save(requester=self.request.user)

    @action(detail=True, methods=['post'], permission_classes=[CanApproveRequest])
    def approve(self, request, pk=None):
        request_obj = self.get_object()
        comments = request.data.get('comments', '')
        
        with transaction.atomic():
            previous_status = request_obj.status
            approver = request.user
            
            if approver.role == 'CLERK' and request_obj.status == RequestStatus.PENDING_CLERK:
                # Clerk verifies stock and forwards to HOD
                request_obj.status = RequestStatus.PENDING_HOD
                request_obj.save()
                
                ApprovalLog.objects.create(
                    request=request_obj,
                    approver=approver,
                    approver_role=approver.role,
                    action='VERIFIED',
                    comments=comments,
                    previous_status=previous_status,
                    new_status=request_obj.status
                )
                
            elif approver.role == 'HOD' and request_obj.status == RequestStatus.PENDING_HOD:
                # HOD gives final approval
                request_obj.status = RequestStatus.APPROVED
                request_obj.save()
                
                ApprovalLog.objects.create(
                    request=request_obj,
                    approver=approver,
                    approver_role=approver.role,
                    action='APPROVED',
                    comments=comments,
                    previous_status=previous_status,
                    new_status=request_obj.status
                )
                
                # Deduct inventory stock upon HOD approval
                for item in request_obj.items.all():
                    inventory_item = item.inventory_item
                    previous_stock = inventory_item.available_quantity
                    inventory_item.available_quantity -= item.quantity_requested
                    inventory_item.save()
                    
                    StockHistory.objects.create(
                        item=inventory_item,
                        action='REQUEST_APPROVED',
                        quantity_changed=-item.quantity_requested,
                        previous_stock=previous_stock,
                        new_stock=inventory_item.available_quantity,
                        performed_by=approver,
                        notes=f'Approved request {request_obj.request_number}'
                    )
            
            serializer = self.get_serializer(request_obj)
            return Response(serializer.data)

    @action(detail=True, methods=['post'], permission_classes=[CanApproveRequest])
    def reject(self, request, pk=None):
        request_obj = self.get_object()
        rejection_reason = request.data.get('rejection_reason', '')
        comments = request.data.get('comments', '')
        
        if not rejection_reason:
            return Response(
                {'error': 'Rejection reason is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        previous_status = request_obj.status
        request_obj.status = RequestStatus.REJECTED
        request_obj.rejection_reason = rejection_reason
        request_obj.save()
        
        ApprovalLog.objects.create(
            request=request_obj,
            approver=request.user,
            approver_role=request.user.role,
            action='REJECTED',
            comments=comments,
            previous_status=previous_status,
            new_status=request_obj.status
        )
        
        serializer = self.get_serializer(request_obj)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def timeline(self, request, pk=None):
        request_obj = self.get_object()
        logs = ApprovalLog.objects.filter(request=request_obj).order_by('timestamp')
        serializer = ApprovalLogSerializer(logs, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], permission_classes=[IsClerk])
    def deliver(self, request, pk=None):
        request_obj = self.get_object()
        
        if request_obj.status != RequestStatus.APPROVED:
            return Response(
                {'error': 'Only approved requests can be delivered.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        from django.utils import timezone
        request_obj.status = RequestStatus.DELIVERED
        request_obj.delivered_at = timezone.now()
        request_obj.save()
        
        serializer = self.get_serializer(request_obj)
        return Response(serializer.data)
