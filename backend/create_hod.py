import os
import django

# Set the Django settings module
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'inventory_system.settings')
django.setup()

from django.contrib.auth import get_user_model
from accounts.models import UserRole, Department

User = get_user_model()

def create_initial_data():
    # 1. Create Initial Department
    dept_name = "Education"
    dept_code = "EDU"
    
    department, created = Department.objects.get_or_create(
        code=dept_code,
        defaults={'name': dept_name}
    )
    if created:
        print(f"Created Department: {dept_name} ({dept_code})")
    else:
        print(f"Department already exists: {dept_name} ({dept_code})")

    # 2. Create Initial HOD
    email = 'admin@nic.in'
    username = 'admin'
    password = 'AdminPassword123!'
    employee_id = 'EMP001'
    role = UserRole.HOD

    user = User.objects.filter(email=email).first() or \
           User.objects.filter(username=username).first() or \
           User.objects.filter(employee_id=employee_id).first()

    if user:
        user.username = username
        user.email = email
        user.set_password(password)
        user.role = role
        user.employee_id = employee_id
        user.department_obj = department
        user.is_superuser = True
        user.is_staff = True
        user.is_active = True
        user.save()
        print(f"Updated HOD user: {username} ({email}) assigned to {dept_code}")
    else:
        user = User.objects.create_user(
            username=username,
            email=email,
            password=password,
            role=role,
            employee_id=employee_id,
            department_obj=department,
            is_superuser=True,
            is_staff=True,
            is_active=True
        )
        print(f"Created HOD user: {username} ({email}) assigned to {dept_code}")

if __name__ == '__main__':
    create_initial_data()
