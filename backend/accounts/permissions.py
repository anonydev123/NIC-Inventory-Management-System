from rest_framework import permissions


class IsHOD(permissions.BasePermission):
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            print(f"DEBUG: User: Anonymous, Role: None, Allowed: False (Not Authenticated)")
            return False
            
        if request.user.is_superuser:
            print(f"DEBUG: User: {request.user.username}, Role: Superuser, Allowed: True")
            return True
            
        user_role = request.user.role.upper() if request.user.role else ""
        result = user_role in ['HOD', 'SUPER_HEAD', 'ADMIN']
        print(f"DEBUG: User: {request.user.username}, Role: {user_role}, Allowed: {result} (IsHOD)")
        return result


class IsSuperHead(permissions.BasePermission):
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            print(f"DEBUG: User: Anonymous, Role: None, Allowed: False (Not Authenticated)")
            return False
            
        if request.user.is_superuser:
            print(f"DEBUG: User: {request.user.username}, Role: Superuser, Allowed: True")
            return True
            
        user_role = request.user.role.upper() if request.user.role else ""
        result = user_role == 'SUPER_HEAD'
        print(f"DEBUG: User: {request.user.username}, Role: {user_role}, Allowed: {result} (IsSuperHead)")
        return result


class IsClerk(permissions.BasePermission):
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            print(f"DEBUG: User: Anonymous, Role: None, Allowed: False (Not Authenticated)")
            return False
            
        if request.user.is_superuser:
            print(f"DEBUG: User: {request.user.username}, Role: Superuser, Allowed: True")
            return True
            
        user_role = request.user.role.upper() if request.user.role else ""
        result = user_role in ['CLERK', 'HOD', 'SUPER_HEAD', 'ADMIN']
        print(f"DEBUG: User: {request.user.username}, Role: {user_role}, Allowed: {result} (IsClerk)")
        return result


class CanApproveRequest(permissions.BasePermission):
    """Role-based approval permissions"""
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        if request.user.is_superuser:
            return True
        return True

    def has_object_permission(self, request, view, obj):
        if not request.user.is_authenticated:
            return False
            
        if request.user.is_superuser:
            print(f"DEBUG: User: {request.user.username}, Role: Superuser, Allowed: True (CanApproveRequest Obj)")
            return True
            
        user_role = request.user.role.upper() if request.user.role else ""
        request_status = obj.status
        
        # Super Head can approve anything
        if user_role in ['SUPER_HEAD', 'ADMIN']:
            print(f"DEBUG: User: {request.user.username}, Role: {user_role}, Allowed: True (Admin/SH can approve)")
            return True

        # Clerk verifies PENDING_CLERK
        if user_role == 'CLERK' and request_status == 'PENDING_CLERK':
            print(f"DEBUG: User: {request.user.username}, Role: CLERK, Allowed: True (Clerk verifying PENDING_CLERK)")
            return True
        
        # HOD approves PENDING_HOD
        if user_role == 'HOD' and request_status == 'PENDING_HOD':
            print(f"DEBUG: User: {request.user.username}, Role: HOD, Allowed: True (HOD approving PENDING_HOD)")
            return True
        
        print(f"DEBUG: User: {request.user.username}, Role: {user_role}, Status: {request_status}, Allowed: False (CanApproveRequest Obj)")
        return False
