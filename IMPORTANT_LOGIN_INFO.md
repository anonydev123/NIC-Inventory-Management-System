# ⚠️ IMPORTANT: Login Credentials Issue

## Critical Finding: Login API Requires "role" Field

The login endpoint requires **3 fields** in the request, not just username and password:

1. `username`
2. `password`
3. `role` - **THIS IS REQUIRED!**

## Correct Login Request Format

The login API at `/api/auth/auth/login/` expects:

```json
{
  "username": "worker1",
  "password": "worker123",
  "role": "WORKER"
}
```

**NOT just:**
```json
{
  "username": "worker1",
  "password": "worker123"
}
```

## All Login Credentials

### WORKER
```json
{
  "username": "worker1",
  "password": "worker123",
  "role": "WORKER"
}
```

### CLERK
```json
{
  "username": "clerk1",
  "password": "clerk123",
  "role": "CLERK"
}
```

### HOD
```json
{
  "username": "hod1",
  "password": "hod123",
  "role": "HOD"
}
```

### SUPER HEAD
```json
{
  "username": "superhead1",
  "password": "superhead123",
  "role": "SUPER_HEAD"
}
```

## To Create/Verify Users

Run this command in the backend directory:

```bash
cd backend
python quick_setup.py
```

Or use Django shell:
```bash
python manage.py shell
```

Then in the shell:
```python
from accounts.models import User, UserRole
from django.contrib.auth import authenticate

# Create user
user = User.objects.create_user(
    username='worker1',
    password='worker123',
    email='worker1@example.com',
    role=UserRole.WORKER,
    employee_id='EMP001',
    first_name='John',
    last_name='Worker',
    department='IT Department'
)

# Test authentication
authenticate(username='worker1', password='worker123')
```

## Why Login Might Be Failing

1. **Missing "role" field** in login request - The API validates that the user's role matches the provided role
2. **Users don't exist** - Run `quick_setup.py` to create them
3. **Password not set correctly** - The setup script should fix this
4. **User is inactive** - Check `user.is_active = True`

## Testing Login with curl

```bash
curl -X POST http://localhost:8000/api/auth/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"username": "worker1", "password": "worker123", "role": "WORKER"}'
```

## Frontend Integration

Make sure your frontend login form includes the **role** field when sending the login request!

The role should match the role selected on the role selection page.
