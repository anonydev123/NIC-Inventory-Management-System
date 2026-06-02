# Troubleshooting Guide - Backend Issues

## Common Issues and Solutions

### 1. Import Error: rest_framework_simplejwt.token_blacklist

**Error:** `ModuleNotFoundError: No module named 'rest_framework_simplejwt.token_blacklist'`

**Solution:**
The token blacklist app has been added to `INSTALLED_APPS` in `settings.py`. Run migrations:
```bash
python manage.py migrate
```

### 2. Database Connection Errors

**Error:** `django.db.utils.OperationalError: could not connect to server`

**Solution:**
1. Ensure PostgreSQL is running
2. Check your `.env` file has correct database credentials:
   ```
   DB_NAME=inventory_db
   DB_USER=postgres
   DB_PASSWORD=postgres
   DB_HOST=localhost
   DB_PORT=5432
   ```
3. Create the database if it doesn't exist:
   ```sql
   CREATE DATABASE inventory_db;
   ```

### 3. Missing Migrations

**Error:** `django.db.migrations.exceptions.InconsistentMigrationHistory`

**Solution:**
Run migrations:
```bash
python manage.py makemigrations
python manage.py migrate
```

### 4. No Users Exist

**Solution:**
Create test users using one of these methods:

**Method 1: Management Command**
```bash
python manage.py create_test_users
```

**Method 2: Python Script**
```bash
python create_users.py
```

**Method 3: Django Shell**
```bash
python manage.py shell
```
Then:
```python
from accounts.models import User, UserRole
User.objects.create_user(
    username='worker1',
    email='worker1@example.com',
    password='worker123',
    employee_id='EMP001',
    role=UserRole.WORKER,
    department='IT Department'
)
```

### 5. JWT Token Blacklist Issues

**Error:** Token blacklist errors during logout

**Solution:**
Ensure `rest_framework_simplejwt.token_blacklist` is in `INSTALLED_APPS` and migrations are run:
```bash
python manage.py migrate token_blacklist
```

### 6. CORS Errors (Frontend can't connect)

**Error:** CORS policy blocking requests

**Solution:**
Check `CORS_ALLOWED_ORIGINS` in `settings.py`. It should include your frontend URL:
```python
CORS_ALLOWED_ORIGINS = [
    'http://localhost:4200',
    'http://127.0.0.1:4200',
]
```

### 7. Module Import Errors

**Error:** `ModuleNotFoundError` or `ImportError`

**Solution:**
1. Ensure virtual environment is activated:
   ```bash
   # Windows
   venv\Scripts\activate
   
   # Linux/Mac
   source venv/bin/activate
   ```

2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

### 8. Port Already in Use

**Error:** `Error: That port is already in use.`

**Solution:**
Use a different port:
```bash
python manage.py runserver 8001
```

Or kill the process using port 8000:
```bash
# Windows
netstat -ano | findstr :8000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:8000 | xargs kill
```

## Quick Health Check

Run these commands to verify everything is working:

```bash
# 1. Check Django configuration
python manage.py check

# 2. Check database connection
python manage.py dbshell

# 3. List all users
python manage.py shell
>>> from accounts.models import User
>>> User.objects.all()
>>> exit()

# 4. Run server
python manage.py runserver
```

## Getting Help

If issues persist:
1. Check Django logs in the console
2. Verify all dependencies are installed: `pip list`
3. Ensure database is accessible
4. Check `.env` file configuration
5. Review recent changes to settings.py
