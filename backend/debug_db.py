import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'inventory_system.settings')
django.setup()

from django.contrib.auth import get_user_model
from accounts.models import UserRole

User = get_user_model()

def debug_admin_user():
    email = 'admin@nic.in'
    password = 'AdminPassword123!'
    
    print(f"--- Debugging User: {email} ---")
    
    try:
        user = User.objects.get(email=email)
        print(f"User found: ID={user.id}, Username={user.username}")
        print(f"Role: {user.role} (Expected: {UserRole.SUPER_HEAD})")
        print(f"Is Active: {user.is_active}")
        
        # Check password
        is_password_correct = user.check_password(password)
        print(f"Password Check ('{password}'): {is_password_correct}")
        
        if not is_password_correct:
            print("Password check failed. Resetting password...")
            user.set_password(password)
            user.save()
            print("Password reset and saved (hashed).")
            
            # Verify again
            if user.check_password(password):
                print("Verification: Password is now correct.")
            else:
                print("Verification: Password check STILL failed. Something is wrong.")
        else:
            print("Password is correct.")

        # Check Role String Exactness
        if user.role != 'SUPER_HEAD':
            print(f"WARNING: Role mismatch! Current: '{user.role}', Expected: 'SUPER_HEAD'")
            user.role = UserRole.SUPER_HEAD
            user.save()
            print("Role corrected to 'SUPER_HEAD'")
            
    except User.DoesNotExist:
        print("User not found!")
    except Exception as e:
        print(f"An error occurred: {e}")

if __name__ == '__main__':
    debug_admin_user()
