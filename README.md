# Inventory Management System

A comprehensive Role-Based Inventory Management System with real-time request tracking, approval workflows, and complete transaction auditing.

## Project Structure

```
NIC_INVENTORY_MANAGEMENT/
├── backend/                 # Django REST API
│   ├── accounts/           # User management and authentication
│   ├── inventory/          # Inventory items and stock management
│   ├── requests/           # Request workflow and approval system
│   ├── notifications/      # Notification system
│   ├── inventory_system/   # Django project settings
│   ├── manage.py
│   ├── requirements.txt
│   └── README.md
│
├── frontend/               # Angular application
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/       # Services, guards, interceptors, models
│   │   │   ├── features/   # Feature modules
│   │   │   │   ├── auth/   # Authentication (role selection, login)
│   │   │   │   ├── worker/ # Worker dashboard and features
│   │   │   │   ├── clerk/  # Clerk dashboard and features
│   │   │   │   ├── hod/    # HOD dashboard and features
│   │   │   │   ├── super-head/ # Super Head dashboard and features
│   │   │   │   └── shared/ # Shared components and modules
│   │   │   └── app.module.ts
│   │   └── main.ts
│   ├── package.json
│   ├── angular.json
│   └── README.md
│
├── .cursorrules            # Project standards and conventions
├── MASTER PROMPT.txt       # Complete project requirements
└── README.md               # This file
```

## Quick Start

### Backend Setup

1. Navigate to backend directory:
   ```bash
   cd backend
   ```

2. Create and activate virtual environment:
   ```bash
   python -m venv venv
   # Windows
   venv\Scripts\activate
   # Linux/Mac
   source venv/bin/activate
   ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Set up environment variables:
   - Copy `.env.example` to `.env`
   - Update database and other configuration values

5. Set up PostgreSQL database and run migrations:
   ```bash
   python manage.py makemigrations
   python manage.py migrate
   ```

6. Create superuser:
   ```bash
   python manage.py createsuperuser
   ```

7. Run development server:
   ```bash
   python manage.py runserver
   ```

### Frontend Setup

1. Navigate to frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run development server:
   ```bash
   npm start
   ```

4. Open browser to `http://localhost:4200`

## Features

### Role-Based Access Control
- **Worker**: Create and track inventory requests
- **Clerk**: Manage inventory and approve requests
- **HOD**: Review and approve department requests
- **Super Head**: Complete system oversight and reports

### Core Functionality
- Inventory management with stock tracking
- Multi-level approval workflow
- Real-time notifications
- Complete audit trail
- Transaction reports and analytics
- Role-based dashboards

## Technology Stack

### Backend
- Django 4.2+
- Django REST Framework
- PostgreSQL
- JWT Authentication
- Celery + Redis

### Frontend
- Angular 16+
- Angular Material
- NgRx
- RxJS
- ngx-toastr

## API Endpoints

- `/api/auth/` - Authentication
- `/api/users/` - User management
- `/api/inventory/` - Inventory management
- `/api/requests/` - Request management
- `/api/notifications/` - Notifications

## Development

See `.cursorrules` for detailed coding standards and conventions.

## Documentation

- Backend documentation: `backend/README.md`
- Frontend documentation: `frontend/README.md`
- Complete requirements: `MASTER PROMPT.txt`

## License

This project is proprietary software.
