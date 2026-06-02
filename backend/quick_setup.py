import os
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'inventory_system.settings')
django.setup()

from accounts.models import User, UserRole
from django.contrib.auth import authenticate

print("\n" + "="*70)
print("QUICK USER SETUP")
print("="*70 + "\n")

users_to_create = [
    ('worker1', 'worker123', UserRole.WORKER, 'EMP001', 'worker1@example.com', 'John', 'Worker', 'IT Department'),
    ('clerk1', 'clerk123', UserRole.CLERK, 'EMP002', 'clerk1@example.com', 'Jane', 'Clerk', 'Store Department'),
    ('hod1', 'hod123', UserRole.HOD, 'EMP003', 'hod1@example.com', 'Robert', 'HOD', 'IT Department'),
    ('superhead1', 'superhead123', UserRole.SUPER_HEAD, 'EMP004', 'superhead1@example.com', 'Admin', 'Super Head', 'Administration'),
]

for username, password, role, emp_id, email, fname, lname, dept in users_to_create:
    try:
        user = User.objects.get(username=username)
        print(f"User {username} already exists. Updating...")
        user.role = role
        user.employee_id = emp_id
        user.email = email
        user.first_name = fname
        user.last_name = lname
        user.department = dept
        user.is_active = True
        user.set_password(password)
        user.save()
        print(f"  ✓ Updated {username}")
    except User.DoesNotExist:
        user = User.objects.create_user(
            username=username,
            email=email,
            password=password,
            role=role,
            employee_id=emp_id,
            first_name=fname,
            last_name=lname,
            department=dept,
            is_active=True
        )
        print(f"  ✓ Created {username}")
    
    # Test authentication
    auth_user = authenticate(username=username, password=password)
    if auth_user:
        print(f"    ✓ Authentication works!")
    else:
        print(f"    ✗ Authentication FAILED!")

print("\n" + "="*70)
print("All users created/updated!")
print("="*70)
print("\nLOGIN CREDENTIALS:")
print("-"*70)
print("WORKER:    worker1 / worker123")
print("CLERK:     clerk1 / clerk123")
print("HOD:       hod1 / hod123")
print("SUPER HEAD: superhead1 / superhead123")
print("\nNOTE: Login API requires 'role' field:")
print('{"username": "worker1", "password": "worker123", "role": "WORKER"}')
print("="*70 + "\n")
