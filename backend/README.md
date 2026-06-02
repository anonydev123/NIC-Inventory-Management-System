# Inventory Management System - Backend

Django REST Framework backend for the Inventory Management System.

## Setup Instructions

1. **Create and activate virtual environment:**
   ```bash
   python -m venv venv
   # Windows
   venv\Scripts\activate
   # Linux/Mac
   source venv/bin/activate
   ```

2. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

3. **Set up environment variables:**
   - Copy `.env.example` to `.env`
   - Update the values in `.env` with your configuration

4. **Set up PostgreSQL database:**
   - Create a database named `inventory_db` (or as specified in `.env`)
   - Update database credentials in `.env`

5. **Run migrations:**
   ```bash
   python manage.py makemigrations
   python manage.py migrate
   ```

6. **Create superuser:**
   ```bash
   python manage.py createsuperuser
   ```

7. **Run development server:**
   ```bash
   python manage.py runserver
   ```

## Project Structure

- `accounts/` - User management and authentication
- `inventory/` - Inventory items and stock management
- `requests/` - Request workflow and approval system
- `notifications/` - Notification system

## API Endpoints

- `/api/auth/` - Authentication endpoints
- `/api/users/` - User management
- `/api/inventory/` - Inventory management
- `/api/requests/` - Request management
- `/api/notifications/` - Notifications

## Development

The backend uses:
- Django 4.2+
- Django REST Framework
- JWT Authentication
- PostgreSQL
- Celery + Redis (for async tasks)
