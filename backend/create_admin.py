import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'inventory_system.settings')
django.setup()

from django.contrib.auth import get_user_model
from accounts.models import UserRole

User = get_user_model()

def create_admin_hod():
    email = 'admin@nic.in'
    password = 'AdminPassword123!'
    role = UserRole.HOD
    username = 'admin'
    employee_id = 'EMP001'

    user = None
    if User.objects.filter(email=email).exists():
        user = User.objects.get(email=email)
        print(f"Found user by email {email}")
    elif User.objects.filter(employee_id=employee_id).exists():
        user = User.objects.get(employee_id=employee_id)
        print(f"Found user by employee_id {employee_id}")
    elif User.objects.filter(username=username).exists():
        user = User.objects.get(username=username)
        print(f"Found user by username {username}")

    if user:
        user.email = email
        user.username = username
        user.set_password(password)
        user.role = role
        user.employee_id = employee_id
        user.is_superuser = True
        user.is_staff = True
        user.save()
        print(f"Updated user {user.username} ({email}) with role {role}")
    else:
        user = User.objects.create_user(
            username=username,
            email=email,
            password=password,
            role=role,
            employee_id=employee_id,
            is_superuser=True,
            is_staff=True
        )
        print(f"Created user {username} ({email}) with role {role}")

if __name__ == '__main__':
    create_admin_hod()
