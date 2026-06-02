# Quick Fix: Create Users and Test Login

## Step 1: Create Users (Run this in Django Shell)

Open Django shell:
```bash
cd backend
python manage.py shell
```

Then paste this entire block:

```python
from accounts.models import User, UserRole
from django.contrib.auth import authenticate

users_data = [
    ('worker1', 'worker123', UserRole.WORKER, 'EMP001', 'worker1@example.com', 'John', 'Worker', 'IT Department'),
    ('clerk1', 'clerk123', UserRole.CLERK, 'EMP002', 'clerk1@example.com', 'Jane', 'Clerk', 'Store Department'),
    ('hod1', 'hod123', UserRole.HOD, 'EMP003', 'hod1@example.com', 'Robert', 'HOD', 'IT Department'),
    ('superhead1', 'superhead123', UserRole.SUPER_HEAD, 'EMP004', 'superhead1@example.com', 'Admin', 'Super Head', 'Administration'),
]

for username, password, role, emp_id, email, fname, lname, dept in users_data:
    try:
        user = User.objects.get(username=username)
        user.role = role
        user.employee_id = emp_id
        user.email = email
        user.first_name = fname
        user.last_name = lname
        user.department = dept
        user.is_active = True
        user.set_password(password)
        user.save()
        print(f"✓ Updated: {username}")
    except User.DoesNotExist:
        user = User.objects.create_user(
            username=username, email=email, password=password,
            role=role, employee_id=emp_id,
            first_name=fname, last_name=lname, department=dept, is_active=True
        )
        print(f"✓ Created: {username}")
    
    # Test auth
    auth_user = authenticate(username=username, password=password)
    print(f"  Auth test: {'✓ PASS' if auth_user else '✗ FAIL'}")

print("\nDone! Users created/updated.")
```

## Step 2: Test Login (Important!)

The login API at `/api/auth/auth/login/` **REQUIRES 3 FIELDS**:

```json
{
  "username": "worker1",
  "password": "worker123",
  "role": "WORKER"    ← THIS IS REQUIRED!
}
```

## Step 3: Test with curl

```bash
curl -X POST http://localhost:8000/api/auth/auth/login/ ^
  -H "Content-Type: application/json" ^
  -d "{\"username\": \"worker1\", \"password\": \"worker123\", \"role\": \"WORKER\"}"
```

## Step 4: Check Frontend

Make sure your frontend login component sends the `role` field along with username and password!

The role should match the role selected on the role selection page.
