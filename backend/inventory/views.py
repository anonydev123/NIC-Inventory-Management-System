from rest_framework import viewsets, status
from rest_framework.views import APIView
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import models, transaction
from django.db.models import Count, Sum, F, Q
from django.db.models.functions import TruncMonth
from django.shortcuts import get_object_or_404
from .models import (
    InventoryCategory, Brand, InventoryItem, StockHistory, ItemRequest, 
    RequestItem, StockAdditionRequest, RequestRemark, StockUpdateRequest
)
from accounts.models import User
from .serializers import (
    InventoryCategorySerializer, 
    BrandSerializer,
    InventoryItemSerializer, 
    StockHistorySerializer, 
    ItemRequestSerializer,
    StockAdditionRequestSerializer,
    WorkerItemSerializer,
    RequestRemarkSerializer,
    StockUpdateRequestSerializer
)
from accounts.permissions import IsClerk, IsHOD
import datetime
from django.utils import timezone

class InventoryStatsView(APIView):
    permission_classes = [IsClerk]

    def get(self, request):
        user = request.user
        user_role = user.role.upper() if user.role else ""
        is_admin = user.is_superuser or user_role in ['SUPER_HEAD', 'ADMIN']

        # Monthly requests for current year
        current_year = timezone.now().year
        monthly_requests = ItemRequest.objects.filter(created_at__year=current_year)
        
        # Filter by department if not admin
        if not is_admin:
            monthly_requests = monthly_requests.filter(requester__department_obj=user.department_obj)

        monthly_requests = monthly_requests.annotate(month=TruncMonth('created_at'))\
            .values('month')\
            .annotate(count=Count('id'))\
            .order_by('month')
            
        monthly_data = []
        for entry in monthly_requests:
            monthly_data.append({
                'month': entry['month'].strftime('%B'),
                'count': entry['count']
            })

        # Top 5 most requested products
        top_products_qs = RequestItem.objects.all()
        if not is_admin:
            top_products_qs = top_products_qs.filter(request__requester__department_obj=user.department_obj)

        top_products = top_products_qs.values('inventory_item__item_name')\
            .annotate(total_requested=Sum('quantity_requested'))\
            .order_by('-total_requested')[:5]
            
        top_products_data = [
            {'name': item['inventory_item__item_name'], 'count': item['total_requested']}
            for item in top_products
        ]

        return Response({
            'monthly_requests': monthly_data,
            'top_products': top_products_data
        })

class ClerkSummaryView(APIView):
    permission_classes = [IsAuthenticated, IsClerk]

    def get(self, request):
        user = request.user
        user_role = user.role.upper() if user.role else ""
        is_admin = user.is_superuser or user_role in ['SUPER_HEAD', 'ADMIN']

        if is_admin:
            # Global counts for Admin
            low_stock_count = InventoryItem.objects.filter(
                available_quantity__lte=models.F('minimum_stock_level')
            ).count()
            total_items_count = InventoryItem.objects.count()
            stock_verifications = ItemRequest.objects.filter(status='PENDING_CLERK').count()
            pending_issues = ItemRequest.objects.filter(status='APPROVED').count()
        else:
            # Departmental counts for Clerk
            low_stock_count = InventoryItem.objects.filter(
                department_obj=user.department_obj,
                available_quantity__lte=models.F('minimum_stock_level')
            ).count()
            total_items_count = InventoryItem.objects.filter(
                department_obj=user.department_obj
            ).count()
            stock_verifications = ItemRequest.objects.filter(
                requester__department_obj=user.department_obj,
                status='PENDING_CLERK'
            ).count()
            pending_issues = ItemRequest.objects.filter(
                requester__department_obj=user.department_obj,
                status='APPROVED'
            ).count()

        data = {
            'lowStock': low_stock_count,
            'pendingIssues': pending_issues,
            'stockVerifications': stock_verifications,
            'totalItems': total_items_count
        }
        return Response(data)


class ClerkRecentActivityView(APIView):
    permission_classes = [IsAuthenticated, IsClerk]

    def get(self, request):
        user = request.user
        user_role = user.role.upper() if user.role else ""
        is_admin = user.is_superuser or user_role in ['SUPER_HEAD', 'ADMIN']

        # Fetch real recent activity from StockHistory
        recent_history_qs = StockHistory.objects.select_related('item', 'performed_by')
        
        # Filter by department if not admin
        if not is_admin:
            recent_history_qs = recent_history_qs.filter(item__department_obj=user.department_obj)

        recent_history = recent_history_qs.all().order_by('-timestamp')[:10]
        
        data = []
        for h in recent_history:
            # Map action code to simple display string matching previous dummy data style
            action_map = {
                'ISSUE': 'Issue',
                'RECEIVE': 'Receive',
                'ADD': 'Add Stock',
                'REMOVE': 'Remove',
                'ADJUST': 'Adjust',
                'REQUEST_APPROVED': 'Approved'
            }
            
            data.append({
                'id': h.id,
                'date': h.timestamp.isoformat(),
                'type': action_map.get(h.action, h.action),
                'itemName': h.item.item_name,
                'quantity': h.quantity_changed,
                'doneBy': h.performed_by.get_full_name() if h.performed_by else 'Unknown'
            })
            
        return Response(data)


class ReceiveItemView(APIView):
    permission_classes = [IsAuthenticated, IsClerk]

    def post(self, request):
        item_id = request.data.get('item_id')
        quantity = request.data.get('quantity')
        notes = request.data.get('notes', '')

        if not all([item_id, quantity]):
            return Response({'error': 'Missing required fields'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            quantity = int(quantity)
            if quantity <= 0:
                raise ValueError
        except ValueError:
            return Response({'error': 'Invalid quantity'}, status=status.HTTP_400_BAD_REQUEST)

        item = get_object_or_404(InventoryItem, id=item_id)
        
        # Check department permission if not admin
        user = request.user
        user_role = user.role.upper() if user.role else ""
        is_admin = user.is_superuser or user_role in ['SUPER_HEAD', 'ADMIN']
        
        if not is_admin and item.department_obj != user.department_obj:
            return Response({'error': 'You do not have permission to receive items for this department'}, status=status.HTTP_403_FORBIDDEN)

        # Update stock
        item.available_quantity += quantity
        item.total_quantity += quantity
        item.save()

        # Log History
        StockHistory.objects.create(
            item=item,
            action='RECEIVE',
            quantity_changed=quantity,
            performed_by=request.user,
            notes=notes
        )

        return Response({'message': 'Item received successfully'})

# backend/inventory/views.py

from rest_framework import viewsets, permissions
from .models import InventoryCategory, InventoryItem, ItemRequest
from .serializers import (
    InventoryCategorySerializer, 
    InventoryItemSerializer, 
    ItemRequestSerializer
)

# This is the one Django is complaining about!
class InventoryCategoryViewSet(viewsets.ModelViewSet):
    queryset = InventoryCategory.objects.all().order_by('id')
    serializer_class = InventoryCategorySerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

class BrandViewSet(viewsets.ModelViewSet):
    queryset = Brand.objects.all().order_by('id')
    serializer_class = BrandSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

# You likely need this one too for the Clerk's "Add Item" form to work
class InventoryItemViewSet(viewsets.ModelViewSet):
    queryset = InventoryItem.objects.all().order_by('-id')
    serializer_class = InventoryItemSerializer
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.request.user.role == 'WORKER':
            return WorkerItemSerializer
        return InventoryItemSerializer

    def perform_create(self, serializer):
        # Clerk/HOD adds item -> status depends on role
        # Assign to their department
        status = 'PENDING_APPROVAL'
        user_role = self.request.user.role.upper() if self.request.user.role else ""
        if user_role in ['HOD', 'SUPER_HEAD'] or self.request.user.is_superuser:
            status = 'APPROVED'
            
        serializer.save(
            created_by=self.request.user, 
            status=status,
            department_obj=self.request.user.department_obj if not self.request.user.is_superuser else None
        )

    def get_queryset(self):
        # Filter inventory so users only see items belonging to their own department
        # Super Head/Superuser can see all items
        user = self.request.user
        
        if user.is_superuser or (user.role and user.role.upper() in ['SUPER_HEAD', 'ADMIN']):
            return InventoryItem.objects.all().order_by('id')
        
        user_role = user.role.upper() if user.role else ""
        
        # Workers see approved items in their department
        if user_role == 'WORKER':
            return InventoryItem.objects.filter(
                department_obj=user.department_obj,
                status='APPROVED'
            ).order_by('id')
            
        return InventoryItem.objects.filter(
            department_obj=user.department_obj
        ).order_by('id')

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def approve_inventory(self, request, pk=None):
        """Super Head approves inventory item"""
        if request.user.role.upper() != 'SUPER_HEAD':
            return Response({'error': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)
            
        item = self.get_object()
        item.status = 'APPROVED'
        item.save()
        return Response({'message': 'Item approved and live in inventory'})

class StockAdditionRequestViewSet(viewsets.ModelViewSet):
    queryset = StockAdditionRequest.objects.all()
    serializer_class = StockAdditionRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        user_role = user.role.upper() if user.role else ""
        status_filter = self.request.query_params.get('status')
        
        if user.is_superuser or user_role in ['SUPER_HEAD', 'ADMIN']:
            queryset = StockAdditionRequest.objects.all().order_by('-created_at')
        elif user_role == 'HOD':
            # HODs see requests in their department. 
            # If no status filter is provided, default to PENDING_HOD for action list
            queryset = StockAdditionRequest.objects.filter(
                Q(department_obj=user.department_obj) | Q(clerk__department_obj=user.department_obj)
            ).order_by('-created_at').distinct()
            
            if not status_filter:
                queryset = queryset.filter(status='PENDING_HOD')
        elif user_role == 'CLERK':
            # Clerks see all requests for their department
            queryset = StockAdditionRequest.objects.filter(
                Q(department_obj=user.department_obj) | Q(clerk__department_obj=user.department_obj)
            ).order_by('-created_at').distinct()
        else:
            queryset = StockAdditionRequest.objects.none()

        if status_filter and status_filter.lower() not in ['null', 'undefined', '']:
            queryset = queryset.filter(status=status_filter)
            
        return queryset

    def perform_create(self, serializer):
        # Separation of Duties: Only Clerks (or Admins) can create stock additions
        user = self.request.user
        user_role = user.role.upper() if user.role else ""
        
        if user_role == 'HOD' and not user.is_superuser:
            raise serializers.ValidationError("HODs cannot create stock addition requests. This is a Clerk-only action.")

        # Auto-assign department and clerk
        serializer.save(
            clerk=user, 
            status='PENDING_HOD',
            department_obj=user.department_obj
        )

    @action(detail=True, methods=['post'], permission_classes=[IsHOD])
    def approve(self, request, pk=None):
        """HOD approves stock addition - moves it to InventoryItem atomically"""
        import traceback
        user = request.user
        user_role = user.role.upper() if user.role else ""
        is_admin = user.is_superuser or user_role in ['SUPER_HEAD', 'ADMIN']
            
        stock_request = self.get_object()
        
        # 2. Department Check
        if not is_admin and stock_request.department_obj != user.department_obj:
             return Response({'error': f'Access Denied: This request belongs to {stock_request.department_obj.name if stock_request.department_obj else "another department"}, but you are in {user.department_obj.name if user.department_obj else "N/A"}.'}, status=status.HTTP_403_FORBIDDEN)

        # 3. Status Check
        if stock_request.status != 'PENDING_HOD':
            return Response({'error': f'Invalid Action: Request is already {stock_request.status} and cannot be approved.'}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            try:
                # Try to find existing item in the SAME department (case-insensitive name)
                item = InventoryItem.objects.filter(
                    item_name__iexact=stock_request.item_name,
                    category=stock_request.category,
                    brand=stock_request.brand,
                    department_obj=stock_request.department_obj
                ).first()
                
                if item:
                    # Fix: Handle potential None quantities to avoid TypeError
                    # Use explicit math instead of F() for presentation-day reliability as requested
                    previous_stock = item.available_quantity if item.available_quantity is not None else 0
                    
                    item.total_quantity = (item.total_quantity or 0) + stock_request.quantity
                    item.available_quantity = (item.available_quantity or 0) + stock_request.quantity
                    item.save()
                else:
                    # Create new one
                    previous_stock = 0
                    item = InventoryItem.objects.create(
                        item_name=stock_request.item_name,
                        category=stock_request.category,
                        brand=stock_request.brand,
                        department_obj=stock_request.department_obj,
                        description=stock_request.description,
                        unit=stock_request.unit,
                        total_quantity=stock_request.quantity,
                        available_quantity=stock_request.quantity,
                        status='APPROVED',
                        created_by=stock_request.clerk
                    )
                    
                # Record history
                remarks = request.data.get('remarks', f"Approved stock addition request #{stock_request.id}")
                StockHistory.objects.create(
                    item=item,
                    action='ADD',
                    quantity_changed=stock_request.quantity,
                    previous_stock=previous_stock,
                    new_stock=item.available_quantity,
                    performed_by=request.user,
                    notes=remarks
                )
                
                # Update stock request status
                stock_request.status = 'APPROVED'
                stock_request.remarks = remarks
                
                # Safety check for approved_by field as requested by user
                if hasattr(stock_request, 'approved_by'):
                    stock_request.approved_by = request.user
                elif hasattr(stock_request, 'approved_by_id'):
                    stock_request.approved_by_id = request.user.id
                    
                stock_request.save()
                
                return Response({'message': 'Stock approved successfully'}, status=status.HTTP_200_OK)
                
            except Exception as e:
                # Log the actual traceback for debugging as requested
                print("--- CRITICAL ERROR IN STOCK APPROVAL ---")
                traceback.print_exc()
                return Response(
                    {'error': f'Internal Server Error: {str(e)}'}, 
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def reject(self, request, pk=None):
        """HOD rejects stock addition"""
        user = request.user
        user_role = user.role.upper() if user.role else ""
        is_admin = user.is_superuser or user_role in ['SUPER_HEAD', 'ADMIN']
        
        if not is_admin and user_role != 'HOD':
            return Response({'error': f'Access Denied: You are logged in as {user_role}, but only HODs can reject stock.'}, status=status.HTTP_403_FORBIDDEN)
            
        stock_request = self.get_object()
        
        if not is_admin and stock_request.department_obj != user.department_obj:
             return Response({'error': 'Access Denied: You can only reject requests for your own department'}, status=status.HTTP_403_FORBIDDEN)

        if stock_request.status != 'PENDING_HOD':
            return Response({'error': 'Request already processed'}, status=status.HTTP_400_BAD_REQUEST)

        remarks = request.data.get('remarks', 'Rejected by HOD')
        
        stock_request.status = 'REJECTED'
        stock_request.remarks = remarks
        stock_request.save()
        
        return Response({'message': 'Stock addition request rejected'})


# ... Keep your new ItemRequestViewSet below these ...
class ItemRequestViewSet(viewsets.ModelViewSet):
    """
    ViewSet for handling ItemRequests.
    Standard users see only their requests.
    Clerks/HODs see all (or filtered by status).
    """
    serializer_class = ItemRequestSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['get'], permission_classes=[IsHOD])
    def stats(self, request):
        """HOD Analytics data"""
        from django.db.models import Count, Sum
        from django.utils import timezone
        
        # Superuser role check bypass (IsHOD already allows superuser, but let's be explicit in the logic if needed)
        user_role = request.user.role.upper() if request.user.role else ""
        is_admin = request.user.is_superuser or user_role == 'SUPER_HEAD'
        
        # Most requested items
        most_requested_qs = RequestItem.objects.all()
        if not is_admin:
            most_requested_qs = most_requested_qs.filter(request__requester__department_obj=request.user.department_obj)
            
        most_requested = most_requested_qs.values('inventory_item__item_name')\
            .annotate(total=Count('id'))\
            .order_by('-total')[:5]
            
        # Stock distribution by category
        stock_dist_qs = InventoryItem.objects.all()
        if not is_admin:
            stock_dist_qs = stock_dist_qs.filter(department_obj=request.user.department_obj)
            
        stock_dist = stock_dist_qs.values('category__name')\
            .annotate(total=Sum('available_quantity'))\
            .order_by('-total')
            
        return Response({
            'most_requested': most_requested,
            'stock_distribution': stock_dist
        })

    def get_queryset(self):
        user = self.request.user
        user_role = user.role.upper() if user.role else ""
        status_filter = self.request.query_params.get('status')
        
        if user.is_superuser or user_role in ['SUPER_HEAD', 'ADMIN']:
            queryset = ItemRequest.objects.all().order_by('-created_at')
        elif user_role in ['HOD', 'CLERK']:
            # HODs and Clerks see requests for their own department
            # Robust filter: use department_obj OR requester's department
            queryset = ItemRequest.objects.filter(
                Q(department_obj=user.department_obj) | Q(requester__department_obj=user.department_obj)
            ).order_by('-created_at').distinct()
        else:
            # Worker sees only their own requests.
            queryset = ItemRequest.objects.filter(requester=user).order_by('-created_at')

        # Only apply status filter if it's a valid non-empty string and not "null"/"undefined"
        if status_filter and status_filter.lower() not in ['null', 'undefined', '']:
            queryset = queryset.filter(status=status_filter)
            
        return queryset

    def perform_update(self, serializer):
        """
        Custom perform_update to handle status transitions and logging
        when a request is updated directly.
        """
        instance = serializer.instance
        old_status = instance.status
        serializer.save()
        new_status = instance.status
        
        if old_status != new_status:
            # If status changed to COMPLETED, ensure it's logged in remarks
            from .models import RequestRemark
            RequestRemark.objects.create(
                request=instance,
                user=self.request.user,
                remark=f"Status transitioned from {old_status} to {new_status}",
                from_status=old_status,
                to_status=new_status
            )

    @action(detail=False, methods=['get'], permission_classes=[IsClerk])
    def hod_summary(self, request):
        """HOD Dashboard Summary Statistics - Pending Actions Only"""
        user = request.user
        user_role = user.role.upper() if user.role else ""
        is_admin = user.is_superuser or user_role in ['SUPER_HEAD', 'ADMIN']

        if is_admin:
            # Global counts for Admin - All pending across all departments
            pending_worker_requests = ItemRequest.objects.filter(status='FORWARDED_TO_HOD').count()
            pending_stock_additions = StockAdditionRequest.objects.filter(status='PENDING_HOD').count()
            total_inventory_items = InventoryItem.objects.count()
        else:
            # Departmental counts for HOD - Only their department's pending actions
            pending_worker_requests = ItemRequest.objects.filter(
                department_obj=user.department_obj,
                status='FORWARDED_TO_HOD'
            ).count()
            pending_stock_additions = StockAdditionRequest.objects.filter(
                department_obj=user.department_obj,
                status='PENDING_HOD'
            ).count()
            total_inventory_items = InventoryItem.objects.filter(
                department_obj=user.department_obj
            ).count()

        return Response({
            'pendingWorkerRequests': pending_worker_requests or 0,
            'pendingStockAdditions': pending_stock_additions or 0,
            'totalInventoryItems': total_inventory_items or 0
        })

    @action(detail=False, methods=['get'], permission_classes=[IsClerk])
    def clerk_summary(self, request):
        """Clerk Dashboard Summary - Action Oriented"""
        from django.db import models
        user = request.user
        user_role = user.role.upper() if user.role else ""
        is_admin = user.is_superuser or user_role in ['SUPER_HEAD', 'ADMIN']

        if is_admin:
            # Global counts for Admin
            low_stock_count = InventoryItem.objects.filter(
                available_quantity__lte=models.F('minimum_stock_level')
            ).count()
            total_items_count = InventoryItem.objects.count()
            
            # Action-Oriented Clerk Counts for Admin
            stock_verifications = ItemRequest.objects.filter(status__in=['PENDING_CLERK', 'ON_HOLD']).count()
            pending_issues = ItemRequest.objects.filter(status='APPROVED').count() # Updated to match user instruction
        else:
            # Departmental counts for Clerk
            low_stock_count = InventoryItem.objects.filter(
                department_obj=user.department_obj,
                available_quantity__lte=models.F('minimum_stock_level')
            ).count()
            total_items_count = InventoryItem.objects.filter(
                department_obj=user.department_obj
            ).count()
            
            # Action-Oriented Clerk Counts for Department
            stock_verifications = ItemRequest.objects.filter(
                department_obj=user.department_obj,
                status__in=['PENDING_CLERK', 'ON_HOLD']
            ).count()
            pending_issues = ItemRequest.objects.filter(
                department_obj=user.department_obj,
                status='APPROVED' # Updated to match user instruction
            ).count()

        return Response({
            'lowStock': low_stock_count or 0,
            'pendingIssues': pending_issues or 0,
            'stockVerifications': stock_verifications or 0,
            'totalItems': total_items_count or 0
        })

    def perform_create(self, serializer):
        serializer.save(requester=self.request.user)

    @action(detail=True, methods=['get'], permission_classes=[IsAuthenticated])
    def remarks(self, request, pk=None):
        """Get all remarks/history for a specific request"""
        item_request = self.get_object()
        remarks = item_request.remarks.all().order_by('timestamp')
        serializer = RequestRemarkSerializer(remarks, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], permission_classes=[IsHOD])
    def approve_reject(self, request, pk=None):
        """HOD approves or rejects the request"""
        user_role = request.user.role.upper() if request.user.role else ""
        if user_role not in ['HOD', 'SUPER_HEAD'] and not request.user.is_superuser:
            return Response({'error': 'Only HOD or Super Head can approve or reject requests'}, status=status.HTTP_403_FORBIDDEN)
            
        item_request = self.get_object()
        
        # Ensure request is in a state that HOD can approve (FORWARDED_TO_HOD)
        if item_request.status != 'FORWARDED_TO_HOD' and not request.user.is_superuser:
            return Response({'error': f'Request is in {item_request.status} status and cannot be approved by HOD.'}, status=status.HTTP_400_BAD_REQUEST)

        action_type = request.data.get('action') # APPROVED or REJECTED
        remark_text = request.data.get('remarks', '')
        
        if action_type not in ['APPROVED', 'REJECTED']:
            return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)
            
        # Enforce mandatory remarks for rejection
        if action_type == 'REJECTED' and not remark_text.strip():
            return Response({'error': 'Remarks are required for rejection'}, status=status.HTTP_400_BAD_REQUEST)
            
        from_status = item_request.status
        item_request.sh_action = action_type
        
        if action_type == 'APPROVED':
            # Check availability again before final approval
            for req_item in item_request.items.all():
                inv_item = req_item.inventory_item
                if inv_item.available_quantity < req_item.quantity_requested:
                    return Response(
                        {'error': f'Insufficient stock for {inv_item.item_name}. Available: {inv_item.available_quantity}'}, 
                        status=status.HTTP_400_BAD_REQUEST
                    )
            
            # Change status to APPROVED and deduct available stock
            item_request.status = 'APPROVED'
            
            with transaction.atomic():
                item_request.save()
                for req_item in item_request.items.all():
                    inv_item = req_item.inventory_item
                    previous_stock = inv_item.available_quantity
                    inv_item.available_quantity = F('available_quantity') - req_item.quantity_requested
                    inv_item.save()
                    inv_item.refresh_from_db()
                    
                    # Record in history that stock is now "reserved" (deducted from available)
                    StockHistory.objects.create(
                        item=inv_item,
                        action='APPROVE',
                        quantity_changed=-req_item.quantity_requested,
                        previous_stock=previous_stock,
                        new_stock=inv_item.available_quantity,
                        performed_by=request.user,
                        notes=f"Stock reserved upon HOD approval for request #{item_request.application_id}"
                    )
                
                # Create remark history entry
                RequestRemark.objects.create(
                    request=item_request,
                    user=request.user,
                    remark=remark_text or f"Approved by {request.user.role}",
                    from_status=from_status,
                    to_status=item_request.status
                )
        else:
            item_request.status = 'REJECTED'
            with transaction.atomic():
                item_request.save()
                # Create remark history entry
                RequestRemark.objects.create(
                    request=item_request,
                    user=request.user,
                    remark=remark_text or f"Rejected by {request.user.role}",
                    from_status=from_status,
                    to_status=item_request.status
                )
            
        return Response({'message': f'Request {action_type.lower()} successfully'})

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def confirm_collection(self, request, pk=None):
        """Final Handshake Step: Worker confirms they collected the item"""
        item_request = self.get_object()
        
        if item_request.status not in ['APPROVED', 'READY_FOR_COLLECTION']:
            return Response(
                {'error': 'Request is not approved or ready for collection'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
            
        # Ensure only the requester or an admin/staff can confirm collection.
        is_requester = int(item_request.requester.id) == int(request.user.id)
        user_role = request.user.role.upper() if request.user.role else ""
        is_admin = request.user.is_superuser or user_role in ['ADMIN', 'SUPER_HEAD', 'CLERK']
        is_staff = request.user.is_staff

        if not (is_requester or is_admin or is_staff):
            return Response(
                {'error': f'You are logged in as {request.user.username}, but this request belongs to {item_request.requester.username}. Only the requester, Clerks, or Admins can confirm collection.'}, 
                status=status.HTTP_403_FORBIDDEN
            )

        from_status = item_request.status
        with transaction.atomic():
            # Deduct total stock upon final collection (available was already deducted at approval)
            for req_item in item_request.items.all():
                inv_item = req_item.inventory_item
                
                previous_total = inv_item.total_quantity
                inv_item.total_quantity = F('total_quantity') - req_item.quantity_requested
                inv_item.save()
                inv_item.refresh_from_db()
                
                # Record in history (Total stock change)
                StockHistory.objects.create(
                    item=inv_item,
                    action='ISSUE',
                    quantity_changed=-req_item.quantity_requested,
                    previous_stock=inv_item.available_quantity,
                    new_stock=inv_item.available_quantity,
                    performed_by=request.user,
                    issued_to=item_request.requester,
                    notes=f"Collected by worker. Total quantity updated for request #{item_request.application_id}"
                )

            # Update status to COLLECTED (which is the required state before COMPLETED or for returns)
            item_request.status = 'COLLECTED'
            item_request.save()

            # Create remark history entry
            RequestRemark.objects.create(
                request=item_request,
                user=request.user,
                remark='Confirmed collection by worker. Items handed over.',
                from_status=from_status,
                to_status='COLLECTED'
            )
            
        return Response({'message': 'Items marked as collected and stock updated'})

    @action(detail=True, methods=['post'], permission_classes=[IsClerk])
    def verify_forward(self, request, pk=None):
        """Step 2: Clerk verifies stock, adjusts quantity, and forwards to HOD"""
        print(f"DEBUG: User {request.user.username} has role: {request.user.role}")
        
        if request.user.role.upper() != 'CLERK' and not request.user.is_superuser:
            return Response({'error': 'Only Clerk or Admin can verify and forward requests'}, status=status.HTTP_403_FORBIDDEN)
            
        item_request = self.get_object()
        remark_text = request.data.get('remark', '')
        new_quantity = request.data.get('quantity')
        action_type = request.data.get('action', 'FORWARD') # FORWARD, REJECT, or HOLD
        
        if item_request.status != 'PENDING_CLERK' and action_type != 'FORWARD':
             # Allow actions if already on hold? Or keep strict. 
             # Let's allow transitions from PENDING_CLERK or ON_HOLD
             if item_request.status not in ['PENDING_CLERK', 'ON_HOLD']:
                return Response(
                    {'error': f'Request is in {item_request.status} status and cannot be processed by Clerk.'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
        elif item_request.status != 'PENDING_CLERK' and item_request.status != 'ON_HOLD':
             return Response(
                {'error': 'Request is not in a processable status for Clerk'}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        if not remark_text:
            return Response({'error': 'Remark is mandatory'}, status=status.HTTP_400_BAD_REQUEST)

        from_status = item_request.status
        log_remark = remark_text
        to_status = 'FORWARDED_TO_HOD'

        if action_type == 'REJECT':
            to_status = 'REJECTED'
        elif action_type == 'HOLD':
            to_status = 'ON_HOLD'

        with transaction.atomic():
            # Update quantity if provided and changed (only for FORWARD)
            if action_type == 'FORWARD' and new_quantity is not None:
                first_item = item_request.items.first()
                if first_item:
                    old_qty = first_item.quantity_requested
                    if int(new_quantity) != old_qty:
                        first_item.quantity_requested = int(new_quantity)
                        first_item.save()
                        log_remark = f"Quantity adjusted from {old_qty} to {new_quantity}. {remark_text}"
            
            # Update status
            item_request.status = to_status
            item_request.save()
            
            # Create remark history entry
            RequestRemark.objects.create(
                request=item_request,
                user=request.user,
                remark=log_remark,
                from_status=from_status,
                to_status=to_status
            )
        
        return Response({'message': f'Request successfully {to_status.lower()}'})

    @action(detail=False, methods=['get'], permission_classes=[IsClerk])
    def statistics(self, request):
        """Financial Year Statistics for Clerk with optional Month filter"""
        fy = request.query_params.get('financial_year')
        month = request.query_params.get('month')
        
        if not fy:
            # Default to current FY
            now = timezone.now()
            if now.month >= 4:
                fy = f"{now.year}-{now.year + 1}"
            else:
                fy = f"{now.year - 1}-{now.year}"
        
        try:
            start_year = int(fy.split('-')[0])
            end_year = int(fy.split('-')[1])
            start_date = timezone.make_aware(datetime.datetime(start_year, 4, 1))
            end_date = timezone.make_aware(datetime.datetime(end_year, 3, 31, 23, 59, 59))
        except (ValueError, IndexError):
            return Response({'error': 'Invalid financial year format. Use YYYY-YYYY'}, status=status.HTTP_400_BAD_REQUEST)

        # Base filter for issued items within the FY
        filters = {
            'request__status__in': ['ISSUED', 'COLLECTED', 'COMPLETED', 'RETURNED', 'RETURNED_DAMAGED'],
            'request__updated_at__range': (start_date, end_date)
        }
        
        # Apply optional month filter
        if month and month.isdigit():
            filters['request__updated_at__month'] = int(month)

        issued_items = RequestItem.objects.filter(**filters).select_related(
            'inventory_item', 'inventory_item__brand', 'inventory_item__category', 'request__requester'
        )

        # 1. Year-wise totals
        year_wise = issued_items.values(
            'inventory_item__item_name', 
            'inventory_item__brand__name',
            'inventory_item__category__name'
        ).annotate(
            total_issued=Sum('quantity_requested')
        ).order_by('-total_issued')

        # 2. Month-wise usage
        month_wise = issued_items.annotate(
            month=TruncMonth('request__updated_at')
        ).values(
            'month',
            'inventory_item__item_name'
        ).annotate(
            total_issued=Sum('quantity_requested')
        ).order_by('month', 'inventory_item__item_name')

        # 3. Worker-wise usage
        worker_wise = issued_items.values(
            'request__requester__username',
            'request__requester__first_name',
            'request__requester__last_name',
            'inventory_item__item_name'
        ).annotate(
            total_issued=Sum('quantity_requested')
        ).order_by('request__requester__username')

        return Response({
            'financial_year': fy,
            'selected_month': month,
            'year_wise_totals': list(year_wise),
            'month_wise_usage': list(month_wise),
            'worker_wise_usage': list(worker_wise)
        })

    @action(detail=False, methods=['get'], permission_classes=[IsClerk])
    def export_csv(self, request):
        """Export FY Statistics to CSV with optional Month filter"""
        import csv
        from django.http import HttpResponse
        
        fy = request.query_params.get('financial_year')
        month = request.query_params.get('month')
        
        if not fy:
            return Response({'error': 'Financial year is required'}, status=status.HTTP_400_BAD_REQUEST)
            
        try:
            start_year = int(fy.split('-')[0])
            end_year = int(fy.split('-')[1])
            start_date = timezone.make_aware(datetime.datetime(start_year, 4, 1))
            end_date = timezone.make_aware(datetime.datetime(end_year, 3, 31, 23, 59, 59))
        except (ValueError, IndexError):
            return Response({'error': 'Invalid financial year format'}, status=status.HTTP_400_BAD_REQUEST)

        response = HttpResponse(content_type='text/csv')
        filename = f"inventory_report_{fy}"
        if month and month.isdigit():
            filename += f"_month_{month}"
        response['Content-Disposition'] = f'attachment; filename="{filename}.csv"'

        writer = csv.writer(response)
        writer.writerow(['Date Issued', 'Item Name', 'Brand', 'Category', 'Quantity Issued', 'Worker Name', 'App ID'])

        # Base filter for issued items within the FY
        filters = {
            'request__status__in': ['ISSUED', 'COLLECTED', 'COMPLETED', 'RETURNED', 'RETURNED_DAMAGED'],
            'request__updated_at__range': (start_date, end_date)
        }
        
        # Apply optional month filter
        if month and month.isdigit():
            filters['request__updated_at__month'] = int(month)

        issued_items = RequestItem.objects.filter(**filters).select_related(
            'inventory_item', 'inventory_item__brand', 'inventory_item__category', 'request__requester'
        )

        for item in issued_items:
            writer.writerow([
                item.request.updated_at.strftime('%Y-%m-%d'),
                item.inventory_item.item_name if item.inventory_item else item.custom_item_name,
                item.inventory_item.brand.name if item.inventory_item and item.inventory_item.brand else 'N/A',
                item.inventory_item.category.name if item.inventory_item else 'N/A',
                item.quantity_requested,
                item.request.requester.get_full_name(),
                item.request.application_id
            ])

        return response

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated, IsClerk])
    def verify_stock(self, request, pk=None):
        """Step 2: Clerk verifies stock availability"""
        # This action is now effectively part of verify_forward or confirm_collection
        # Keeping it for backward compatibility if needed, but the main logic is elsewhere.
        item_request = self.get_object()
        
        if item_request.status != 'PENDING_CLERK':
            return Response(
                {'error': 'Request is not in PENDING_CLERK status'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
            
        # Check availability for all items in the request
        for req_item in item_request.items.all():
            if req_item.inventory_item.available_quantity < req_item.quantity_requested:
                return Response(
                    {'error': f'Insufficient stock for {req_item.inventory_item.item_name}. Requested: {req_item.quantity_requested}, Available: {req_item.inventory_item.available_quantity}'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
        
        return Response({'message': 'Stock verified'})

    @action(detail=True, methods=['post'], permission_classes=[IsClerk])
    def issue_request(self, request, pk=None):
        """Step 3: Clerk physically prepares the items and adds serial numbers"""
        item_request = self.get_object()
        serial_numbers = request.data.get('serial_numbers', '')
        
        if item_request.status != 'APPROVED':
            return Response(
                {'error': 'Request must be APPROVED before issuance'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
            
        from_status = item_request.status
        with transaction.atomic():
            item_request.status = 'READY_FOR_COLLECTION'
            if serial_numbers:
                item_request.serial_numbers = serial_numbers
            item_request.save()
            
            # Create remark history entry
            RequestRemark.objects.create(
                request=item_request,
                user=request.user,
                remark=f"Items ready for collection. Serial numbers: {serial_numbers}" if serial_numbers else "Items ready for collection.",
                from_status=from_status,
                to_status='READY_FOR_COLLECTION'
            )
            
        return Response({'message': 'Items are now ready for collection'})

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def cancel_request(self, request, pk=None):
        """Worker cancels their own request before collection"""
        item_request = self.get_object()
        
        # Only requester can cancel
        if item_request.requester != request.user and not request.user.is_superuser:
            return Response({'error': 'Only the requester can cancel this request'}, status=status.HTTP_403_FORBIDDEN)
            
        if item_request.status in ['COLLECTED', 'COMPLETED', 'RETURNED']:
            return Response({'error': 'Cannot cancel a request that has already been collected or completed'}, status=status.HTTP_400_BAD_REQUEST)
            
        from_status = item_request.status
        with transaction.atomic():
            # If request was already APPROVED, stock was reserved (deducted from available_quantity)
            # We must restore it.
            if from_status in ['APPROVED', 'READY_FOR_COLLECTION']:
                for req_item in item_request.items.all():
                    inv_item = req_item.inventory_item
                    previous_stock = inv_item.available_quantity
                    inv_item.available_quantity = F('available_quantity') + req_item.quantity_requested
                    inv_item.save()
                    inv_item.refresh_from_db()
                    
                    # Record stock restoration in history
                    StockHistory.objects.create(
                        item=inv_item,
                        action='ADD', # Restoration is an addition back to available
                        quantity_changed=req_item.quantity_requested,
                        previous_stock=previous_stock,
                        new_stock=inv_item.available_quantity,
                        performed_by=request.user,
                        notes=f"Stock restored due to cancellation of request #{item_request.application_id}"
                    )
            
            item_request.status = 'CANCELLED'
            item_request.save()
            
            # Create remark history entry
            RequestRemark.objects.create(
                request=item_request,
                user=request.user,
                remark=f"Request cancelled by {request.user.role}",
                from_status=from_status,
                to_status='CANCELLED'
            )
            
        return Response({'message': 'Request cancelled successfully'})

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def return_request(self, request, pk=None):
        """Worker initiates return of collected items"""
        item_request = self.get_object()
        is_damaged = request.data.get('is_damaged', False)
        return_remarks = request.data.get('return_remarks', '')
        
        if item_request.status != 'COLLECTED':
            return Response({'error': 'Only collected items can be returned'}, status=status.HTTP_400_BAD_REQUEST)
            
        if item_request.requester != request.user and not request.user.is_superuser:
            return Response({'error': 'Only the requester can return these items'}, status=status.HTTP_403_FORBIDDEN)
            
        from_status = item_request.status
        with transaction.atomic():
            item_request.status = 'PENDING_RETURN_VERIFICATION'
            item_request.is_damaged = is_damaged
            if return_remarks:
                item_request.clerk_remarks = return_remarks # Reuse clerk_remarks for return context
            item_request.save()
            
            # Create remark history entry
            RequestRemark.objects.create(
                request=item_request,
                user=request.user,
                remark=f"Return initiated by worker. Damaged: {is_damaged}. Remarks: {return_remarks}",
                from_status=from_status,
                to_status='PENDING_RETURN_VERIFICATION'
            )
            
        return Response({'message': 'Return initiated. Please hand over the items to the clerk.'})

    @action(detail=True, methods=['post'], permission_classes=[IsClerk])
    def verify_return(self, request, pk=None):
        """Clerk verifies and receives the returned items"""
        item_request = self.get_object()
        
        if item_request.status != 'PENDING_RETURN_VERIFICATION':
            return Response({'error': 'Request is not pending return verification'}, status=status.HTTP_400_BAD_REQUEST)
            
        from_status = item_request.status
        is_damaged = request.data.get('is_damaged', item_request.is_damaged)
        return_remarks = request.data.get('return_remarks', '')
        
        with transaction.atomic():
            # Update request status and flags
            item_request.is_damaged = is_damaged
            if return_remarks:
                item_request.clerk_remarks = return_remarks
            
            if not is_damaged:
                item_request.status = 'RETURNED'
                for req_item in item_request.items.all():
                    inv_item = req_item.inventory_item
                    previous_available = inv_item.available_quantity
                    
                    inv_item.total_quantity = F('total_quantity') + req_item.quantity_requested
                    inv_item.available_quantity = F('available_quantity') + req_item.quantity_requested
                    inv_item.save()
                    inv_item.refresh_from_db()
                    
                    # Audit logging
                    StockHistory.objects.create(
                        item=inv_item,
                        action='ADD',
                        quantity_changed=req_item.quantity_requested,
                        previous_stock=previous_available,
                        new_stock=inv_item.available_quantity,
                        performed_by=request.user,
                        notes=f"Stock returned and restored for request #{item_request.application_id}"
                    )
            else:
                item_request.status = 'RETURNED_DAMAGED'
                # If damaged, we might want to log it specifically in StockHistory but not update inventory counts
                for req_item in item_request.items.all():
                    inv_item = req_item.inventory_item
                    StockHistory.objects.create(
                        item=inv_item,
                        action='OTHER',
                        quantity_changed=0,
                        previous_stock=inv_item.available_quantity,
                        new_stock=inv_item.available_quantity,
                        performed_by=request.user,
                        notes=f"Damaged item returned for request #{item_request.application_id}. Not added back to stock."
                    )
            
            item_request.save()
            
            # Create remark history entry
            RequestRemark.objects.create(
                request=item_request,
                user=request.user,
                remark=f"Return verified by clerk. Damaged: {is_damaged}. Remarks: {return_remarks}",
                from_status=from_status,
                to_status=item_request.status
            )
            
        return Response({'message': f'Return processed successfully as {item_request.status}'})


class StockUpdateRequestViewSet(viewsets.ModelViewSet):
    queryset = StockUpdateRequest.objects.all()
    serializer_class = StockUpdateRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        user_role = user.role.upper() if user.role else ""
        
        if user.is_superuser or user_role in ['SUPER_HEAD', 'ADMIN']:
            return StockUpdateRequest.objects.all().order_by('-timestamp')
            
        if user_role == 'HOD':
            return StockUpdateRequest.objects.filter(item__department_obj=user.department_obj).order_by('-timestamp')
        elif user_role == 'CLERK':
            return StockUpdateRequest.objects.filter(clerk=user).order_by('-timestamp')
        return StockUpdateRequest.objects.none()

    def perform_create(self, serializer):
        serializer.save(clerk=self.request.user, status='PENDING')

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        user_role = request.user.role.upper() if request.user.role else ""
        if user_role != 'HOD' and not request.user.is_superuser:
            return Response({'error': 'Only HOD or Admin can approve stock updates'}, status=status.HTTP_403_FORBIDDEN)
        
        update_req = self.get_object()
        if update_req.status != 'PENDING':
            return Response({'error': 'Request already processed'}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            item = update_req.item
            previous_stock = item.available_quantity
            
            item.total_quantity = F('total_quantity') + update_req.quantity_to_add
            item.available_quantity = F('available_quantity') + update_req.quantity_to_add
            item.save()
            item.refresh_from_db()

            update_req.status = 'APPROVED'
            update_req.remarks = request.data.get('remarks', 'Approved by HOD')
            update_req.save()

            # Audit logging in StockHistory
            StockHistory.objects.create(
                item=item,
                action='ADD',
                quantity_changed=update_req.quantity_to_add,
                previous_stock=previous_stock,
                new_stock=item.available_quantity,
                performed_by=request.user,
                notes=f"Approved stock update request #{update_req.id}. Remarks: {update_req.remarks}"
            )

        return Response({'message': 'Stock update approved and inventory updated'})

    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        user_role = request.user.role.upper() if request.user.role else ""
        if user_role != 'HOD' and not request.user.is_superuser:
            return Response({'error': 'Only HOD or Admin can reject stock updates'}, status=status.HTTP_403_FORBIDDEN)
        
        update_req = self.get_object()
        remarks = request.data.get('remarks')
        if not remarks:
            return Response({'error': 'Rejection remarks are mandatory'}, status=status.HTTP_400_BAD_REQUEST)

        update_req.status = 'REJECTED'
        update_req.remarks = remarks
        update_req.save()

        return Response({'message': 'Stock update request rejected'})


class StatisticsViewSet(viewsets.ViewSet):
    permission_classes = [IsClerk]  # IsClerk now includes HOD, Admin, and Super Head

    @action(detail=False, methods=['get'])
    def summary(self, request):
        """Global statistics summary with Monthly/Yearly leaders and Bar Chart data"""
        from django.db.models import Count, Sum
        from django.db.models.functions import TruncMonth
        
        user = request.user
        user_role = user.role.upper() if user.role else ""
        is_admin = user.is_superuser or user_role in ['SUPER_HEAD', 'ADMIN']
        now = timezone.now()
        
        # Base querysets
        request_item_qs = RequestItem.objects.all()
        
        # Filter by department if not admin
        if not is_admin:
            request_item_qs = request_item_qs.filter(request__department_obj=user.department_obj)

        # 1. Monthly Top Item (Current Month)
        monthly_leader = request_item_qs.filter(
            request__created_at__month=now.month, 
            request__created_at__year=now.year
        ).values('inventory_item__id', 'inventory_item__item_name')\
        .annotate(total_requested=Sum('quantity_requested'))\
        .order_by('-total_requested').first()

        # 2. Yearly Top Item (Current Year)
        yearly_leader = request_item_qs.filter(
            request__created_at__year=now.year
        ).values('inventory_item__id', 'inventory_item__item_name')\
        .annotate(total_requested=Sum('quantity_requested'))\
        .order_by('-total_requested').first()
            
        # 3. Bar Chart Data (Top 5 Items for current year)
        bar_chart_data = request_item_qs.filter(
            request__created_at__year=now.year
        ).values('inventory_item__id', 'inventory_item__item_name')\
        .annotate(count=Sum('quantity_requested'))\
        .order_by('-count')[:5]

        # Convert to format suitable for frontend
        chart_labels = [item['inventory_item__item_name'] for item in bar_chart_data]
        chart_counts = [item['count'] for item in bar_chart_data]

        return Response({
            'monthly_top_item': monthly_leader['inventory_item__item_name'] if monthly_leader else 'No Data',
            'monthly_id': monthly_leader['inventory_item__id'] if monthly_leader else None,
            'monthly_count': monthly_leader['total_requested'] if monthly_leader else 0,
            'yearly_top_item': yearly_leader['inventory_item__item_name'] if yearly_leader else 'No Data',
            'yearly_id': yearly_leader['inventory_item__id'] if yearly_leader else None,
            'yearly_count': yearly_leader['total_requested'] if yearly_leader else 0,
            'chart_data': {
                'labels': chart_labels,
                'counts': chart_counts
            }
        })

    @action(detail=False, methods=['get'])
    def details(self, request):
        """Detailed requests for a specific item within a month or year"""
        item_id = request.query_params.get('item_id')
        period = request.query_params.get('period', 'month') # 'month' or 'year'
        
        if not item_id:
            return Response({'error': 'item_id is required'}, status=status.HTTP_400_BAD_REQUEST)
            
        user = request.user
        user_role = user.role.upper() if user.role else ""
        is_admin = user.is_superuser or user_role in ['SUPER_HEAD', 'ADMIN']
        now = timezone.now()
        
        request_item_qs = RequestItem.objects.filter(inventory_item_id=item_id)
        
        # Period filtering
        if period == 'month':
            request_item_qs = request_item_qs.filter(
                request__created_at__month=now.month, 
                request__created_at__year=now.year
            )
        else: # year
            request_item_qs = request_item_qs.filter(
                request__created_at__year=now.year
            )
            
        # Department filtering
        if not is_admin:
            request_item_qs = request_item_qs.filter(request__department_obj=user.department_obj)
            
        details = request_item_qs.select_related('request__requester', 'request__department_obj')\
            .values(
                'request__application_id',
                'request__requester__username',
                'request__requester__first_name',
                'request__requester__last_name',
                'request__department_obj__name',
                'request__created_at',
                'request__status',
                'request__reason',
                'quantity_requested'
            ).order_by('-request__created_at')
            
        formatted_details = []
        for d in details:
            formatted_details.append({
                'app_id': d['request__application_id'],
                'requester_name': f"{d['request__requester__first_name']} {d['request__requester__last_name']}".strip() or d['request__requester__username'],
                'department': d['request__department_obj__name'],
                'date': d['request__created_at'],
                'status': d['request__status'],
                'quantity': d['quantity_requested'],
                'remarks': d['request__reason']
            })
            
        return Response(formatted_details)

    @action(detail=False, methods=['get'])
    def top_items(self, request):
        """List of items ordered by total number of requests"""
        from django.db.models import Count
        
        user = request.user
        user_role = user.role.upper() if user.role else ""
        is_admin = user.is_superuser or user_role in ['SUPER_HEAD', 'ADMIN']
        
        request_item_qs = RequestItem.objects.all()
        if not is_admin:
            request_item_qs = request_item_qs.filter(request__department_obj=user.department_obj)
        
        items = request_item_qs.values('inventory_item__id', 'inventory_item__item_name')\
            .annotate(total_requests=Count('id'))\
            .order_by('-total_requests')
            
        return Response(items)

    @action(detail=False, methods=['get'])
    def approved_items(self, request):
        """List of items ordered by count of APPROVED or COMPLETED statuses"""
        from django.db.models import Count
        
        user = request.user
        user_role = user.role.upper() if user.role else ""
        is_admin = user.is_superuser or user_role in ['SUPER_HEAD', 'ADMIN']
        
        request_item_qs = RequestItem.objects.filter(request__status__in=['APPROVED', 'COMPLETED', 'READY_FOR_COLLECTION', 'COLLECTED', 'RETURNED'])
        if not is_admin:
            request_item_qs = request_item_qs.filter(request__department_obj=user.department_obj)
        
        items = request_item_qs.values('inventory_item__id', 'inventory_item__item_name')\
            .annotate(approval_count=Count('id'))\
            .order_by('-approval_count')
            
        return Response(items)

    @action(detail=False, methods=['get'])
    def top_requesters(self, request):
        """List of Workers ordered by total number of requests"""
        from django.db.models import Count
        
        user = request.user
        user_role = user.role.upper() if user.role else ""
        is_admin = user.is_superuser or user_role in ['SUPER_HEAD', 'ADMIN']
        
        item_request_qs = ItemRequest.objects.all()
        if not is_admin:
            item_request_qs = item_request_qs.filter(department_obj=user.department_obj)
        
        workers = item_request_qs.values('requester__id', 'requester__username', 'requester__first_name', 'requester__last_name')\
            .annotate(total_requests=Count('id'))\
            .order_by('-total_requests')
            
        return Response(workers)

    @action(detail=False, methods=['get'], url_path='item-detail/(?P<item_id>[^/.]+)')
    def item_worker_detail(self, request, item_id=None):
        """Returns all workers who requested a specific item with details"""
        user = request.user
        user_role = user.role.upper() if user.role else ""
        is_admin = user.is_superuser or user_role in ['SUPER_HEAD', 'ADMIN']
        
        request_item_qs = RequestItem.objects.filter(inventory_item_id=item_id)
        if not is_admin:
            request_item_qs = request_item_qs.filter(request__department_obj=user.department_obj)

        details = request_item_qs\
            .select_related('request__requester')\
            .values(
                'request__application_id',
                'request__requester__username',
                'request__requester__first_name',
                'request__requester__last_name',
                'request__created_at',
                'request__status',
                'quantity_requested'
            ).order_by('-request__created_at')
            
        # Format the data for frontend
        formatted_details = []
        for d in details:
            formatted_details.append({
                'app_id': d['request__application_id'],
                'worker_name': f"{d['request__requester__first_name']} {d['request__requester__last_name']}".strip() or d['request__requester__username'],
                'date': d['request__created_at'],
                'status': d['request__status'],
                'quantity': d['quantity_requested']
            })
            
        return Response(formatted_details)

    @action(detail=False, methods=['get'])
    def status_distribution(self, request):
        """Returns the distribution of request statuses"""
        from django.db.models import Count
        
        user = request.user
        user_role = user.role.upper() if user.role else ""
        is_admin = user.is_superuser or user_role in ['SUPER_HEAD', 'ADMIN']
        
        item_request_qs = ItemRequest.objects.all()
        if not is_admin:
            item_request_qs = item_request_qs.filter(department_obj=user.department_obj)
        
        distribution = item_request_qs.values('status')\
            .annotate(count=Count('id'))
            
        return Response(distribution)
