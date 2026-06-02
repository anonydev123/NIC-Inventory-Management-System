import os
import sys
import django

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'inventory_system.settings')
django.setup()

from django.contrib.auth import get_user_model
from accounts.models import UserRole

User = get_user_model()

def reset_admin_user():
    print("Resetting Admin User...")
    
    username = 'admin'
    email = 'admin@nic.in'
    password = 'AdminPassword123!'
    role = 'SUPER_HEAD'
    
    try:
        # Try to find by username first
        try:
            user = User.objects.get(username=username)
            print(f"Found user by username: {username}")
        except User.DoesNotExist:
            # Try to find by email
            try:
                user = User.objects.get(email=email)
                print(f"Found user by email: {email}")
            except User.DoesNotExist:
                user = None
        
        if user:
            # Update existing user
            print("Updating existing user...")
            user.username = username
            user.email = email
            user.role = role
            user.is_active = True
            user.is_staff = True
            user.is_superuser = True
            user.set_password(password)
            user.save()
            print("✓ User updated successfully.")
        else:
            # Create new user
            print("Creating new user...")
            user = User.objects.create(
                username=username,
                email=email,
                role=role,
                is_active=True,
                is_staff=True,
                is_superuser=True
            )
            user.set_password(password)
            user.save()
            print("✓ User created successfully.")
            
        # Verify
        u = User.objects.get(username=username)
        print(f"Verification: User '{u.username}' exists with role '{u.role}' and active={u.is_active}")
        if u.check_password(password):
            print("✓ Password verification PASSED")
        else:
            print("✗ Password verification FAILED")
            
    except Exception as e:
        print(f"✗ Error: {e}")

if __name__ == '__main__':
    reset_admin_user()
