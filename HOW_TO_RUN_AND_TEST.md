# How to Run and Test Your Inventory Management System

## 🚀 Starting Both Servers

### Step 1: Start Backend Server

Open a **PowerShell** or **Command Prompt** terminal:

```powershell
# Navigate to project root
cd C:\Users\khawa\OneDrive\Desktop\NIC_INVENTORY_MANAGEMENT

# Activate virtual environment
venv\Scripts\Activate.ps1

# Navigate to backend
cd backend

# Start Django server
python manage.py runserver
```

**Expected Output:**
```
Watching for file changes with StatReloader
Performing system checks...

System check identified no issues (0 silenced).
January 13, 2026 - 17:30:00
Django version 4.2.7, using settings 'inventory_system.settings'
Starting development server at http://127.0.0.1:8000/
Quit the server with CTRL-BREAK.
```

✅ **Backend is running at:** `http://localhost:8000` or `http://127.0.0.1:8000`

---

### Step 2: Start Frontend Server

Open a **NEW** PowerShell or Command Prompt terminal (keep backend running):

```powershell
# Navigate to project root
cd C:\Users\khawa\OneDrive\Desktop\NIC_INVENTORY_MANAGEMENT

# Navigate to frontend
cd frontend

# Start Angular dev server
npm start
```

**Expected Output:**
```
✔ Browser application bundle generation complete.

** Angular Live Development Server is listening on localhost:4200 **
```

✅ **Frontend is running at:** `http://localhost:4200` (or another port if 4200 is busy)

---

## 🔍 Verifying Both Servers Are Running

### Quick Checks:

1. **Backend Check:**
   - Open browser: `http://localhost:8000/api/`
   - You should see API endpoints or a 404 (which is normal - means server is running)
   - Or check: `http://localhost:8000/admin/` (Django admin login page)

2. **Frontend Check:**
   - Open browser: `http://localhost:4200`
   - You should see the **Role Selection** page

3. **Terminal Check:**
   - Backend terminal should show: `Starting development server at http://127.0.0.1:8000/`
   - Frontend terminal should show: `Angular Live Development Server is listening on localhost:4200`

---

## 👤 Creating Your First User (Superuser)

Before you can login, you need to create a user account. You have two options:

### Option 1: Create Superuser via Django Admin (Recommended)

In the **backend terminal** (with venv activated):

```powershell
cd backend
python manage.py createsuperuser
```

Follow the prompts:
- Username: (enter your username)
- Email address: (enter your email)
- Password: (enter a secure password)
- Employee ID: (enter a unique employee ID)
- Role: Choose from WORKER, CLERK, HOD, or SUPER_HEAD

### Option 2: Access Django Admin

1. Go to: `http://localhost:8000/admin/`
2. Login with your superuser credentials
3. Navigate to **Users** section
4. Create new users with different roles

---

## 🌐 Accessing the Application

### Main Application URLs:

1. **Frontend Application:**
   - `http://localhost:4200` - Main application (Role Selection)
   - `http://localhost:4200/login` - Login page

2. **Backend API:**
   - `http://localhost:8000/api/` - API root
   - `http://localhost:8000/admin/` - Django admin panel
   - `http://localhost:8000/api/auth/` - Authentication endpoints
   - `http://localhost:8000/api/users/` - User management
   - `http://localhost:8000/api/inventory/` - Inventory management
   - `http://localhost:8000/api/requests/` - Request management

### Application Flow:

1. **Start at:** `http://localhost:4200`
   - You'll see the **Role Selection** page
   - Choose your role (Worker, Clerk, HOD, or Super Head)

2. **Login Page:**
   - Enter your username and password
   - Click "Login"

3. **Dashboard:**
   - After successful login, you'll be redirected to your role-specific dashboard
   - URLs:
     - Worker: `http://localhost:4200/worker/dashboard`
     - Clerk: `http://localhost:4200/clerk/dashboard`
     - HOD: `http://localhost:4200/hod/dashboard`
     - Super Head: `http://localhost:4200/super-head/dashboard`

---

## 🧪 Testing the System

### Test Checklist:

#### 1. **Backend API Test:**
```powershell
# Test if backend is responding (in a new terminal)
curl http://localhost:8000/api/
# Or open in browser: http://localhost:8000/api/
```

#### 2. **Frontend Test:**
- Open: `http://localhost:4200`
- You should see the Role Selection interface
- Select a role → Should navigate to login page
- Try logging in with your created user

#### 3. **Database Connection Test:**
```powershell
# In backend terminal (with venv activated)
cd backend
python manage.py shell

# In Python shell:
>>> from accounts.models import User
>>> User.objects.count()
# Should return number of users (at least 1 if you created superuser)
>>> exit()
```

#### 4. **CORS Test:**
- Frontend should be able to make API calls to backend
- Check browser console (F12) for any CORS errors
- Should see successful API calls in Network tab

---

## 🐛 Troubleshooting

### Backend Issues:

**Problem:** `ModuleNotFoundError: No module named 'django'`
- **Solution:** Make sure virtual environment is activated
  ```powershell
  venv\Scripts\Activate.ps1
  ```

**Problem:** `relation "users" does not exist`
- **Solution:** Run migrations
  ```powershell
  cd backend
  python manage.py migrate
  ```

**Problem:** Port 8000 already in use
- **Solution:** Use a different port
  ```powershell
  python manage.py runserver 8001
  ```
  Then update frontend API URL in `frontend/src/app/core/services/auth.service.ts`

### Frontend Issues:

**Problem:** Port 4200 already in use
- **Solution:** Angular will automatically ask to use a different port, or:
  ```powershell
  ng serve --port 4201
  ```

**Problem:** Cannot connect to backend API
- **Solution:** 
  1. Verify backend is running on port 8000
  2. Check CORS settings in `backend/inventory_system/settings.py`
  3. Verify API URL in `frontend/src/app/core/services/auth.service.ts` is `http://localhost:8000/api`

**Problem:** Compilation errors
- **Solution:** Check terminal for specific errors and fix them

---

## 📊 System Status Dashboard

### Quick Status Check Commands:

```powershell
# Check if backend port is in use
netstat -ano | findstr :8000

# Check if frontend port is in use
netstat -ano | findstr :4200

# Check Python processes
tasklist | findstr python

# Check Node processes
tasklist | findstr node
```

---

## 🎯 Next Steps After Setup

1. **Create Test Users:**
   - Create users with different roles (Worker, Clerk, HOD, Super Head)
   - Test role-based access control

2. **Add Inventory Items:**
   - Login as Clerk or Super Head
   - Add some inventory items to test the system

3. **Test Request Workflow:**
   - Login as Worker → Create a request
   - Login as Clerk → Approve the request
   - Login as HOD → Review the request
   - Login as Super Head → Final approval

4. **Explore Features:**
   - Test notifications
   - View reports and analytics
   - Test search and filtering

---

## 📝 Important Notes

- **Always activate venv** before running backend commands
- **Keep both terminals open** - one for backend, one for frontend
- **Backend must be running** before frontend can make API calls
- **Database must be set up** and migrations run before starting backend
- **CORS is configured** for `localhost:4200` - if using different port, update settings

---

## ✅ Success Indicators

You'll know everything is working when:

1. ✅ Backend terminal shows: `Starting development server at http://127.0.0.1:8000/`
2. ✅ Frontend terminal shows: `Angular Live Development Server is listening on localhost:4200`
3. ✅ Browser opens to `http://localhost:4200` and shows Role Selection page
4. ✅ You can login with your created user
5. ✅ You can access your role-specific dashboard
6. ✅ No errors in browser console (F12 → Console tab)

---

**Happy Coding! 🚀**
