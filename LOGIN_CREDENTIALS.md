# NIC Inventory Management System - Login Credentials

## Test User Accounts

All test users have been created with the following credentials:

### 1. WORKER (Role: Worker)
- **Username:** `worker1`
- **Password:** `worker123`
- **Email:** worker1@example.com
- **Employee ID:** EMP001
- **Department:** IT Department

**Capabilities:**
- Can create new item requests
- Can view their own requests and track status
- Cannot approve requests or manage inventory

---

### 2. CLERK (Role: Clerk)
- **Username:** `clerk1`
- **Password:** `clerk123`
- **Email:** clerk1@example.com
- **Employee ID:** EMP002
- **Department:** Store Department

**Capabilities:**
- Can manage inventory items (add, update, delete)
- Can add stock to inventory items
- Can view all requests
- Can approve/reject requests at Clerk level
- Can mark requests as delivered
- Can view stock history and low stock alerts

---

### 3. HOD (Role: Head of Department)
- **Username:** `hod1`
- **Password:** `hod123`
- **Email:** hod1@example.com
- **Employee ID:** EMP003
- **Department:** IT Department

**Capabilities:**
- Can view all requests
- Can approve/reject requests at HOD level
- Can view department-wise analytics
- Cannot manage inventory directly

---

### 4. SUPER HEAD (Role: Super Head)
- **Username:** `superhead1`
- **Password:** `superhead123`
- **Email:** superhead1@example.com
- **Employee ID:** EMP004
- **Department:** Administration

**Capabilities:**
- Full system access with all permissions
- Can manage users (create, update, deactivate)
- Can view all requests and transactions
- Can approve/reject requests at final level
- Can view all reports and analytics
- Can export transaction reports
- Can manage inventory

---

## How to Recreate Test Users

If you need to recreate these test users, run one of these commands:

### Option 1: Using Django Management Command
```bash
cd backend
python manage.py create_test_users
```

### Option 2: Using Python Script
```bash
cd backend
python create_users.py
```

---

## Quick Reference

| Role | Username | Password |
|------|----------|----------|
| Worker | worker1 | worker123 |
| Clerk | clerk1 | clerk123 |
| HOD | hod1 | hod123 |
| Super Head | superhead1 | superhead123 |

---

## Testing the System

1. **Start the Backend:**
   ```bash
   cd backend
   python manage.py runserver
   ```
   The API will be available at `http://localhost:8000`

2. **Start the Frontend:**
   ```bash
   cd frontend
   npm start
   ```
   The application will be available at `http://localhost:4200`

3. **Login:**
   - Go to the application URL
   - Select your role
   - Enter the corresponding username and password

---

## Security Note

⚠️ **Important:** These are test credentials for development purposes only. 
**DO NOT** use these credentials in production. Change all passwords before deploying to production.
