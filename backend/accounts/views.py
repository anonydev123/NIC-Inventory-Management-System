from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.permissions import IsAuthenticated, AllowAny, IsAdminUser
from django.contrib.auth import get_user_model
from .serializers import (
    UserSerializer, 
    LoginSerializer, 
    RegisterSerializer, 
    DepartmentSerializer
)
from .models import Department
from .permissions import IsHOD, IsClerk, IsSuperHead

User = get_user_model()


class DepartmentViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer
    permission_classes = [AllowAny]


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None
    filterset_fields = ['role', 'department_obj', 'is_active']
    search_fields = ['username', 'email', 'employee_id', 'employee_number', 'first_name', 'last_name']
    ordering_fields = ['created_at', 'username']
    ordering = ['-created_at']

    def get_queryset(self):
        user = self.request.user
        if not user.is_authenticated:
            return User.objects.none()
            
        # Super Head and Admin see everyone
        if user.is_superuser or user.role.upper() == 'SUPER_HEAD':
            return User.objects.all().order_by('-created_at')
        
        # HOD sees WORKER and CLERK in their own department, excluding themselves and superusers
        if user.role.upper() == 'HOD':
            return User.objects.filter(
                department_obj=user.department_obj,
                is_superuser=False,
                role__in=['WORKER', 'CLERK']
            ).exclude(id=user.id).order_by('-created_at')
            
        # Others see nothing by default in this viewset
        return User.objects.none()

    def get_permissions(self):
        if self.action in ['create', 'destroy', 'list', 'approval_stats', 'all_users', 'approve', 'remove', 'retrieve', 'update', 'partial_update']:
            return [(IsHOD | IsSuperHead | IsAdminUser)()]
        if self.action == 'pending':
            return [(IsClerk | IsHOD | IsSuperHead | IsAdminUser)()]
        return super().get_permissions()

    @action(detail=False, methods=['get'], permission_classes=[IsHOD])
    def approval_stats(self, request):
        """Get pending user approval counts based on role and department"""
        user = request.user
        if user.role.upper() == 'SUPER_HEAD':
            count = User.objects.filter(is_active=False, role='HOD').count()
        elif user.role.upper() == 'HOD':
            count = User.objects.filter(
                is_active=False, 
                role__in=['CLERK', 'WORKER'],
                department_obj=user.department_obj
            ).count()
        else:
            count = 0
        return Response({'pending_approvals': count})

    @action(detail=False, methods=['get'], permission_classes=[IsHOD])
    def all_users(self, request):
        """List all users for HOD/Super Head"""
        user = request.user
        if user.role.upper() == 'SUPER_HEAD':
            users = User.objects.all().order_by('-date_joined')
        else:
            users = User.objects.filter(department_obj=user.department_obj).order_by('-date_joined')
            
        serializer = self.get_serializer(users, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'], permission_classes=[IsClerk])
    def pending(self, request):
        """List users pending approval (is_active=False) with hierarchical isolation"""
        user = request.user
        user_role = user.role.upper() if user.role else ""
        
        # Super Head sees pending HODs
        if user_role == 'SUPER_HEAD' or user.is_superuser:
            pending_users = User.objects.filter(is_active=False, role='HOD')
        # HOD sees pending Clerks/Workers from their own department
        elif user_role == 'HOD':
            pending_users = User.objects.filter(
                is_active=False, 
                role__in=['CLERK', 'WORKER'],
                department_obj=user.department_obj
            )
        # Clerk can view pending WORKERs in their department
        elif user_role == 'CLERK':
            pending_users = User.objects.filter(
                is_active=False,
                role='WORKER',
                department_obj=user.department_obj
            )
        else:
            pending_users = User.objects.none()
            
        serializer = self.get_serializer(pending_users, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], permission_classes=[IsHOD])
    def approve(self, request, pk=None):
        """Approve a pending user (set is_active=True) with hierarchical check"""
        approver = request.user
        user_to_approve = self.get_object()
        
        if user_to_approve.is_active:
            return Response({'error': 'User is already active'}, status=status.HTTP_400_BAD_REQUEST)

        # Super Head approves HODs
        if approver.role.upper() == 'SUPER_HEAD' and user_to_approve.role.upper() == 'HOD':
            pass 
        # HOD approves Clerks/Workers from their department
        elif approver.role.upper() == 'HOD' and user_to_approve.role.upper() in ['CLERK', 'WORKER'] and user_to_approve.department_obj == approver.department_obj:
            pass
        else:
            return Response({'error': 'Permission denied or department mismatch'}, status=status.HTTP_403_FORBIDDEN)
            
        user_to_approve.is_active = True
        user_to_approve.save()
        return Response({'message': f'User {user_to_approve.username} approved successfully'})

    @action(detail=False, methods=['get'], permission_classes=[IsAuthenticated])
    def me(self, request):
        serializer = self.get_serializer(request.user)
        return Response(serializer.data)

    @action(detail=False, methods=['post'], permission_classes=[IsAuthenticated])
    def change_password(self, request):
        """Change password for any authenticated user"""
        user = request.user
        old_password = request.data.get('old_password')
        new_password = request.data.get('new_password')
        confirm_password = request.data.get('confirm_password')
        
        if not old_password or not new_password or not confirm_password:
            return Response(
                {'error': 'All password fields are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if new_password != confirm_password:
            return Response(
                {'error': 'New password and confirmation do not match.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if not user.check_password(old_password):
            return Response(
                {'error': 'Current password is incorrect.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        user.set_password(new_password)
        user.save()
        
        return Response({'message': 'Password changed successfully.'}, status=status.HTTP_200_OK)

    @action(detail=True, methods=['delete'], permission_classes=[IsHOD])
    def remove(self, request, pk=None):
        """Soft delete - deactivate user instead of deleting"""
        user = self.get_object()
        if user == request.user:
            return Response(
                {'error': 'You cannot remove your own account.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        user.is_active = False
        user.save()
        return Response({'message': 'User deactivated successfully.'}, status=status.HTTP_200_OK)


class AuthViewSet(viewsets.ViewSet):
    permission_classes = [AllowAny]

    @action(detail=False, methods=['get'])
    def departments(self, request):
        """Endpoint to get all departments for registration dropdown"""
        departments = Department.objects.all()
        serializer = DepartmentSerializer(departments, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['post'])
    def login(self, request):
        print("Login Data Received:", request.data)
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        
        refresh = RefreshToken.for_user(user)
        return Response({
            'refresh': str(refresh),
            'access': str(refresh.access_token),
            'user': UserSerializer(user).data
        })

    @action(detail=False, methods=['post'])
    def register(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response({
            'message': 'User registered successfully.',
            'user': UserSerializer(user).data
        }, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['post'], permission_classes=[IsAuthenticated])
    def logout(self, request):
        try:
            refresh_token = request.data.get('refresh')
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response({'message': 'Successfully logged out.'}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': 'Invalid token.'}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['post'], permission_classes=[AllowAny])
    def refresh(self, request):
        refresh_token = request.data.get('refresh')
        if not refresh_token:
            return Response({'error': 'Refresh token required.'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            token = RefreshToken(refresh_token)
            return Response({
                'access': str(token.access_token),
            })
        except Exception as e:
            return Response({'error': 'Invalid refresh token.'}, status=status.HTTP_400_BAD_REQUEST)
