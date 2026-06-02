# Software Requirements Specification
## for
# NIC Inventory Management System
**Version 1.0 approved**

**Prepared by:** [Your Name], NIC  
**Date:** [Date]

---

## Table of Contents

1. [Introduction](#1-introduction)
   - 1.1 Purpose
   - 1.2 Project Scope
   - 1.3 Definitions, Acronyms, Abbreviations
2. [Overall Description](#2-overall-description)
   - 2.1 Product Perspective
   - 2.2 Product Features
   - 2.3 User Classes and Characteristics
   - 2.4 Operating Environment
   - 2.5 Design and Implementation Constraints
   - 2.6 Assumptions and Dependencies
3. [System Features](#3-system-features)
   - 3.1 User Management and Authentication
   - 3.2 Inventory Master Management
   - 3.3 Request Management System
   - 3.4 Multi-Level Approval Workflow
   - 3.5 Stock Management and Tracking
   - 3.6 Notification System
   - 3.7 Reports and Analytics
4. [External Interface Requirements](#4-external-interface-requirements)
   - 4.1 User Interfaces
   - 4.2 Hardware Interfaces
   - 4.3 Software Interfaces
5. [Other Nonfunctional Requirements](#5-other-nonfunctional-requirements)
   - 5.1 Performance Requirements
   - 5.2 Security Requirements
   - 5.3 Reliability Requirements
   - 5.4 Scalability Requirements
6. [Appendix A: Approval Workflow Process](#appendix-a-approval-workflow-process)

---

## Revision History

| Version | Date | Author | Description |
|---------|------|--------|-------------|
| 1.0 | [Date] | [Your Name] | Initial version |

---

## 1. Introduction

### 1.1 Purpose

The purpose of this Software Requirements Specification (SRS) document is to provide a comprehensive description of the NIC Inventory Management System. This system is designed to digitize and streamline the management of inventory items, track stock levels, manage item requests through a multi-level approval workflow, and maintain complete audit trails of all transactions. The system ensures transparent distribution, simplifies request tracking, and maintains comprehensive history logs of all stock movements and request transactions for audit and accountability purposes.

### 1.2 Project Scope

The NIC Inventory Management System will:

- Maintain master records of inventory items, categories, and users with role-based access control.
- Support a four-tier hierarchical approval workflow (Worker → Clerk → HOD → Super Head).
- Track inventory stock levels with real-time updates and stock history.
- Manage item requests with complete lifecycle tracking from creation to delivery.
- Generate comprehensive reports for audit, inventory analysis, and transaction verification.
- Provide real-time notifications for request status changes and low stock alerts.
- Maintain complete audit logs of all approvals, rejections, and stock movements.

The system will be deployed as a web-based application with support for role-based access control, ensuring that each user role has appropriate permissions and access levels.

### 1.3 Definitions, Acronyms, Abbreviations

- **Inventory Item**: A physical item or product stored in the inventory system with attributes like name, category, stock level, and unit of measurement.
- **Request**: A formal request made by a Worker to obtain inventory items, which must go through the approval workflow.
- **Approval Workflow**: A multi-level hierarchical process where requests are reviewed and approved/rejected by different roles (Clerk, HOD, Super Head) in sequence.
- **Stock History**: A complete audit trail of all stock movements including additions, removals, adjustments, and request-related changes.
- **Approval Log**: A record of all approval actions taken on requests, including approver details, timestamps, comments, and status changes.
- **Role-Based Access Control (RBAC)**: A security model that restricts system access based on user roles (Worker, Clerk, HOD, Super Head).
- **JWT**: JSON Web Token, used for secure authentication and authorization.
- **HOD**: Head of Department, a role in the approval hierarchy.
- **API**: Application Programming Interface, the backend REST API endpoints.
- **RBAC**: Role-Based Access Control.

---

## 2. Overall Description

### 2.1 Product Perspective

Currently, inventory management and item request processing are handled manually or through disparate systems, making it difficult to track requests, monitor stock levels, and maintain accountability. This often leads to inefficiencies, errors, stock discrepancies, and lack of transparency in the approval process. The proposed NIC Inventory Management System will be a centralized digital solution that integrates user management, inventory tracking, request processing, and reporting into a single cohesive platform. The system ensures accuracy, transparency, reliable history log keeping, and streamlined operations across all organizational levels.

### 2.2 Product Features

The NIC Inventory Management System provides the following key features:

- **User Management and Authentication**: Role-based user accounts with JWT authentication, supporting four distinct roles (Worker, Clerk, HOD, Super Head).
- **Inventory Master Management**: Add, update, and manage inventory items with categories, stock levels, minimum stock thresholds, and unit of measurement tracking.
- **Request Management System**: Create, view, and track item requests with multiple items per request, priority levels, and status tracking.
- **Multi-Level Approval Workflow**: Hierarchical approval process with three approval stages (Clerk → HOD → Super Head) with complete audit trail.
- **Stock Management and Tracking**: Real-time stock level tracking, stock history logging, low stock alerts, and automatic stock deduction upon approval.
- **Notification System**: Real-time notifications for request status changes, approvals, rejections, and low stock alerts.
- **Reports and Analytics**: Comprehensive reporting capabilities including transaction reports, inventory summaries, approval analytics, and export functionality (CSV, Excel, PDF).

### 2.3 User Classes and Characteristics

The system supports four distinct user roles with specific responsibilities and access levels:

#### Worker
- Can create new item requests for inventory items.
- Can view their own requests and track their status.
- Can view request timeline and approval history.
- Cannot approve requests or manage inventory.
- Cannot view other users' requests.

#### Clerk
- Can manage inventory items (add, update, delete items and categories).
- Can add stock to inventory items.
- Can view all requests in the system.
- Can approve/reject requests at the Clerk level (PENDING_CLERK status).
- Can forward approved requests to HOD for next-level approval.
- Can mark approved requests as delivered.
- Can view stock history and low stock alerts.
- Cannot approve at HOD or Super Head levels.

#### HOD (Head of Department)
- Can view all requests in the system.
- Can approve/reject requests at the HOD level (PENDING_HOD status).
- Can view department-wise request analytics.
- Can view team member request history.
- Cannot manage inventory directly.
- Cannot approve at Clerk or Super Head levels.

#### Super Head
- Full system access with all permissions.
- Can manage users (create, update, deactivate user accounts).
- Can view all requests and transactions system-wide.
- Can approve/reject requests at the final level (PENDING_SUPER_HEAD status).
- Can view all reports and analytics.
- Can export transaction reports in multiple formats.
- Can view complete system audit logs.
- Can manage inventory (same as Clerk permissions).

### 2.4 Operating Environment

**Frontend:**
- Angular 16+ (Web Application)
- Angular Material for UI components
- NgRx for state management
- RxJS for reactive programming
- ngx-toastr for notifications

**Backend:**
- Django 4.2+ with Django REST Framework
- Python 3.10+
- RESTful API architecture
- JWT authentication (djangorestframework-simplejwt)
- Celery + Redis for asynchronous task processing

**Database:**
- PostgreSQL 14+
- Relational database for structured data
- ACID compliance for data integrity
- Support for complex queries and relationships

**Deployment:**
- Cloud/On-premise server
- Web server: Nginx or Apache
- Application server: Gunicorn or uWSGI
- HTTPS for secure communication

### 2.5 Design and Implementation Constraints

- The system must integrate with existing organizational infrastructure and security policies.
- All data transmission must be encrypted (HTTPS/TLS).
- Access must be role-based with comprehensive audit logging.
- The system must comply with data retention and privacy regulations.
- Database backups must be performed regularly.
- The system must support concurrent users without data conflicts.
- All API endpoints must follow RESTful conventions.
- The frontend must be responsive and support modern web browsers (Chrome, Firefox, Edge, Safari).

### 2.6 Assumptions and Dependencies

- All users will have internet access and modern web browsers.
- Users will be trained on the system before rollout.
- Initial inventory data and user accounts will be migrated/digitized prior to system deployment.
- PostgreSQL database server will be available and properly configured.
- Redis server will be available for Celery task queue management.
- Network infrastructure will support the system's performance requirements.
- Users will follow the defined approval workflow processes.

---

## 3. System Features

### 3.1 User Management and Authentication

#### 3.1.1 Description
The system provides comprehensive user management with role-based access control and secure JWT-based authentication. Users can log in, manage their profiles, and the Super Head can manage all user accounts.

#### 3.1.2 Functional Requirements
- **FR-1.1**: The system shall allow users to authenticate using username/email and password.
- **FR-1.2**: The system shall issue JWT access and refresh tokens upon successful authentication.
- **FR-1.3**: The system shall support token refresh mechanism for extended sessions.
- **FR-1.4**: The system shall allow users to log out, invalidating their tokens.
- **FR-1.5**: The system shall allow authenticated users to view their own profile information.
- **FR-1.6**: The Super Head shall be able to create new user accounts with role assignment.
- **FR-1.7**: The Super Head shall be able to update user information including role, department, and status.
- **FR-1.8**: The Super Head shall be able to deactivate user accounts.
- **FR-1.9**: The system shall support filtering and searching users by role, department, employee ID, and name.
- **FR-1.10**: The system shall enforce role-based access control for all operations.

#### 3.1.3 Input/Output
- **Input**: Username/email, password for login; user data for creation/update.
- **Output**: JWT tokens, user profile data, user list with pagination.

---

### 3.2 Inventory Master Management

#### 3.2.1 Description
The system allows authorized users (Clerk and Super Head) to manage inventory items, categories, and stock levels. Inventory items are organized by categories and tracked with current stock levels, minimum thresholds, and units of measurement.

#### 3.2.2 Functional Requirements
- **FR-2.1**: The system shall allow Clerk and Super Head to create inventory categories.
- **FR-2.2**: The system shall allow Clerk and Super Head to create new inventory items with name, category, description, unit of measurement, and minimum stock level.
- **FR-2.3**: The system shall allow Clerk and Super Head to update inventory item details.
- **FR-2.4**: The system shall allow Clerk and Super Head to delete inventory items (with proper validation).
- **FR-2.5**: The system shall display current stock levels for all inventory items.
- **FR-2.6**: The system shall track stock history for all inventory items.
- **FR-2.7**: The system shall allow Clerk and Super Head to add stock to inventory items.
- **FR-2.8**: The system shall generate low stock alerts when items fall below minimum threshold.
- **FR-2.9**: The system shall support searching and filtering inventory items by name, category, and stock level.
- **FR-2.10**: The system shall prevent duplicate items (same name and category combination).

#### 3.2.3 Input/Output
- **Input**: Item name, category, description, unit of measurement, minimum stock level, initial stock quantity.
- **Output**: Inventory item list, item details, stock history, low stock alerts.

---

### 3.3 Request Management System

#### 3.3.1 Description
Workers can create item requests specifying multiple inventory items with quantities. Requests are assigned unique request numbers and tracked through their complete lifecycle from creation to delivery.

#### 3.3.2 Functional Requirements
- **FR-3.1**: The system shall allow Workers to create new item requests.
- **FR-3.2**: The system shall allow Workers to add multiple items to a single request.
- **FR-3.3**: The system shall automatically generate unique request numbers for each request.
- **FR-3.4**: The system shall allow Workers to set request priority (Low, Medium, High).
- **FR-3.5**: The system shall allow Workers to add notes to requests.
- **FR-3.6**: The system shall allow Workers to view their own requests with status information.
- **FR-3.7**: The system shall allow authorized users (Clerk, HOD, Super Head) to view all requests.
- **FR-3.8**: The system shall support filtering requests by status, priority, requester, and date range.
- **FR-3.9**: The system shall support searching requests by request number and notes.
- **FR-3.10**: The system shall display request timeline showing all approval stages and status changes.

#### 3.3.3 Input/Output
- **Input**: Request items (inventory item ID, quantity requested), priority, notes.
- **Output**: Request list, request details with items, request timeline, request status.

---

### 3.4 Multi-Level Approval Workflow

#### 3.4.1 Description
The system implements a hierarchical approval workflow where requests must be approved by Clerk, then HOD, then Super Head before being marked as delivered. Each approval stage can also reject requests with reasons.

#### 3.4.2 Functional Requirements
- **FR-4.1**: The system shall route new requests to Clerk for initial approval (PENDING_CLERK status).
- **FR-4.2**: The Clerk shall be able to approve requests, checking stock availability before approval.
- **FR-4.3**: Upon Clerk approval, the system shall automatically forward requests to HOD (PENDING_HOD status).
- **FR-4.4**: The HOD shall be able to approve or reject requests at their level.
- **FR-4.5**: Upon HOD approval, the Clerk shall forward requests to Super Head (PENDING_SUPER_HEAD status).
- **FR-4.6**: The Super Head shall be able to approve or reject requests at the final level.
- **FR-4.7**: Upon Super Head approval, the system shall automatically deduct stock from inventory.
- **FR-4.8**: Any approver at any level shall be able to reject requests with mandatory rejection reason.
- **FR-4.9**: The system shall create approval log entries for all approval/rejection actions.
- **FR-4.10**: The system shall prevent approvers from approving requests not in their approval queue.
- **FR-4.11**: The Clerk shall be able to mark approved requests as delivered (DELIVERED status).
- **FR-4.12**: The system shall record delivery timestamp when requests are marked as delivered.

#### 3.4.3 Workflow States
The request status follows this state machine:
- PENDING_CLERK → APPROVED_CLERK → PENDING_HOD
- PENDING_HOD → APPROVED_HOD → PENDING_SUPER_HEAD (via Clerk forwarding)
- PENDING_SUPER_HEAD → APPROVED → DELIVERED
- Any stage can transition to REJECTED with appropriate reason
- Requests can be CANCELLED by the requester before approval

#### 3.4.4 Input/Output
- **Input**: Approval/rejection action, comments, rejection reason.
- **Output**: Updated request status, approval log entries, stock deduction confirmation.

---

### 3.5 Stock Management and Tracking

#### 3.5.1 Description
The system maintains real-time stock levels, tracks all stock movements, and provides stock history for audit purposes. Stock is automatically deducted when requests are approved by Super Head.

#### 3.5.2 Functional Requirements
- **FR-5.1**: The system shall maintain current stock levels for all inventory items.
- **FR-5.2**: The system shall track all stock changes including additions, removals, adjustments, and request-related deductions.
- **FR-5.3**: The system shall record stock history with action type, quantity changed, previous stock, new stock, performer, timestamp, and notes.
- **FR-5.4**: The system shall automatically deduct stock when requests are approved by Super Head.
- **FR-5.5**: The system shall prevent stock deduction if insufficient stock is available.
- **FR-5.6**: The system shall generate low stock alerts when items fall below minimum threshold.
- **FR-5.7**: The system shall allow viewing stock history for any inventory item.
- **FR-5.8**: The system shall prevent negative stock levels.

#### 3.5.3 Input/Output
- **Input**: Stock addition quantity, adjustment quantity, notes.
- **Output**: Updated stock levels, stock history records, low stock alerts.

---

### 3.6 Notification System

#### 3.6.1 Description
The system provides real-time notifications to users about request status changes, approvals, rejections, and low stock alerts.

#### 3.6.2 Functional Requirements
- **FR-6.1**: The system shall send notifications when requests are created.
- **FR-6.2**: The system shall send notifications when requests are approved or rejected.
- **FR-6.3**: The system shall send notifications when requests are delivered.
- **FR-6.4**: The system shall send low stock alerts to Clerk and Super Head.
- **FR-6.5**: The system shall allow users to view their notifications.
- **FR-6.6**: The system shall allow users to mark notifications as read.
- **FR-6.7**: The system shall allow users to mark all notifications as read.
- **FR-6.8**: The system shall support filtering notifications by type and read status.

#### 3.6.3 Input/Output
- **Input**: Notification type, recipient user, message, related request ID.
- **Output**: Notification list, unread notification count, notification details.

---

### 3.7 Reports and Analytics

#### 3.7.1 Description
The system provides comprehensive reporting capabilities for transactions, inventory analysis, and audit purposes. Reports can be exported in multiple formats.

#### 3.7.2 Functional Requirements
- **FR-7.1**: The system shall generate transaction reports with request details, requester information, items, quantities, dates, and approval chain.
- **FR-7.2**: The system shall support filtering reports by requester, item type, status, date range, and department.
- **FR-7.3**: The system shall allow exporting reports to CSV, Excel, and PDF formats.
- **FR-7.4**: The system shall provide inventory summary reports showing current stock levels, low stock items, and stock movements.
- **FR-7.5**: The system shall provide approval analytics showing approval times, rejection rates, and department-wise statistics.
- **FR-7.6**: The Super Head shall have access to all reports and analytics.
- **FR-7.7**: The HOD shall have access to department-wise reports and analytics.
- **FR-7.8**: The system shall generate reports with complete audit trail information.

#### 3.7.3 Input/Output
- **Input**: Report filters (date range, status, requester, item type, department).
- **Output**: Report data in various formats (JSON, CSV, Excel, PDF), analytics data.

---

## 4. External Interface Requirements

### 4.1 User Interfaces

- The system shall provide a web-based user interface accessible through modern web browsers (Chrome, Firefox, Edge, Safari).
- The interface shall be responsive and support desktop, tablet, and mobile devices.
- The interface shall provide role-based dashboards with appropriate features for each role.
- The interface shall include:
  - Login page with role selection
  - Role-specific dashboards (Worker, Clerk, HOD, Super Head)
  - Inventory management interface (for Clerk and Super Head)
  - Request creation and management interface
  - Approval interface with request details and action buttons
  - Notification center
  - Reports and analytics interface
  - User management interface (for Super Head)
- The interface shall support search and filter capabilities for large datasets.
- The interface shall provide pagination for list views.
- The interface shall display real-time status updates and notifications.
- The interface shall use Angular Material components for consistent UI/UX.

### 4.2 Hardware Interfaces

- Standard PC or laptop with internet connectivity
- Minimum screen resolution: 1366x768 pixels
- Modern web browser with JavaScript enabled
- Network connectivity for API communication

### 4.3 Software Interfaces

- Django REST Framework API endpoints for backend communication
- PostgreSQL database for data persistence
- Redis server for Celery task queue management
- JWT token-based authentication for secure API access
- RESTful API architecture following standard HTTP methods (GET, POST, PUT, PATCH, DELETE)
- JSON data format for API requests and responses
- CORS (Cross-Origin Resource Sharing) configuration for frontend-backend communication

---

## 5. Other Nonfunctional Requirements

### 5.1 Performance Requirements

- The system shall support at least 1000+ concurrent users without performance degradation.
- The system shall handle at least 10,000+ inventory items and 50,000+ requests without performance issues.
- API response time shall be less than 500ms for standard operations (95th percentile).
- Page load time shall be less than 3 seconds for initial page load.
- Database queries shall be optimized with proper indexing.
- The system shall support pagination for large datasets (20 items per page by default).
- The system shall implement caching where appropriate to improve performance.

### 5.2 Security Requirements

- The system shall implement role-based authentication and authorization.
- All passwords shall be hashed using secure algorithms (Django's PBKDF2).
- All data transmission shall be encrypted using HTTPS/TLS.
- JWT tokens shall have appropriate expiration times (15 minutes for access tokens, 7 days for refresh tokens).
- The system shall implement CSRF protection for state-changing operations.
- The system shall validate all user inputs to prevent SQL injection and XSS attacks.
- The system shall implement rate limiting to prevent abuse.
- All sensitive operations shall be logged for audit purposes.
- User sessions shall timeout after period of inactivity.
- The system shall enforce strong password policies.

### 5.3 Reliability Requirements

- The system shall have 99.5% uptime availability.
- The system shall implement database backups on a daily basis.
- The system shall provide error handling and user-friendly error messages.
- The system shall log all errors for debugging and monitoring purposes.
- The system shall implement transaction management to ensure data consistency.
- The system shall prevent data loss through proper database transactions.

### 5.4 Scalability Requirements

- The system architecture shall support horizontal scaling.
- The database shall be designed to handle growth in data volume.
- The system shall support adding new roles or features without major architectural changes.
- The API shall be stateless to support load balancing.

---

## Appendix A: Approval Workflow Process

The following document details the workflows governing the NIC Inventory Management System request approval process.

### Flow A – Standard Request Approval Cycle

1. **Worker creates a request** with one or more inventory items and quantities.
2. **Request status is set to PENDING_CLERK** automatically.
3. **Clerk reviews the request:**
   - Clerk checks stock availability for requested items.
   - If stock is insufficient, Clerk can reject with reason.
   - If stock is sufficient, Clerk approves the request.
   - Request status changes to APPROVED_CLERK, then automatically to PENDING_HOD.
4. **HOD reviews the request:**
   - HOD can approve or reject the request.
   - If approved, request status changes to APPROVED_HOD.
   - Clerk then forwards the request to Super Head (status: PENDING_SUPER_HEAD).
5. **Super Head reviews the request:**
   - Super Head can approve or reject the request.
   - If approved, request status changes to APPROVED.
   - Stock is automatically deducted from inventory.
   - Stock history records are created for each item.
6. **Clerk marks the request as DELIVERED.**
7. **Request status changes to DELIVERED**, and delivery timestamp is recorded.

### Flow B – Request Rejection Cycle

At any approval stage (Clerk, HOD, or Super Head), the approver can reject the request:

1. Approver selects reject action.
2. Approver must provide a rejection reason (mandatory).
3. Approver can add optional comments.
4. Request status changes to REJECTED.
5. Approval log entry is created with rejection details.
6. Notification is sent to the requester (Worker).
7. No stock is deducted.

### Flow C – Request Cancellation

Workers can cancel their own requests before they are approved:

1. Worker selects cancel action on their pending request.
2. Request status changes to CANCELLED.
3. Request cannot be reactivated or approved after cancellation.

**Note:** All workflow transitions are logged in the ApprovalLog table with complete audit trail including approver, timestamp, action, comments, and status changes.

---

## Database Schema Overview

### Key Entities

1. **User** - User accounts with roles (Worker, Clerk, HOD, Super Head)
2. **InventoryCategory** - Categories for organizing inventory items
3. **InventoryItem** - Inventory items with stock levels and details
4. **StockHistory** - Complete audit trail of all stock movements
5. **ItemRequest** - Request records with status and metadata
6. **RequestItem** - Items within each request (many-to-many relationship)
7. **ApprovalLog** - Complete audit trail of all approval actions
8. **Notification** - User notifications for various events

### Key Relationships

- User → ItemRequest (One-to-Many: requester)
- ItemRequest → RequestItem (One-to-Many: items in request)
- RequestItem → InventoryItem (Many-to-One: requested item)
- InventoryItem → InventoryCategory (Many-to-One: category)
- ItemRequest → ApprovalLog (One-to-Many: approval history)
- User → Notification (One-to-Many: user notifications)
- InventoryItem → StockHistory (One-to-Many: stock changes)

---

## API Endpoints Summary

### Authentication (`/api/auth/`)
- `POST /api/auth/login/` - User login
- `POST /api/auth/logout/` - User logout
- `POST /api/auth/refresh/` - Refresh access token

### Users (`/api/users/`)
- `GET /api/users/users/` - List users (Super Head only)
- `POST /api/users/users/` - Create user (Super Head only)
- `GET /api/users/users/{id}/` - Get user details
- `PUT /api/users/users/{id}/` - Update user (Super Head only)
- `GET /api/users/users/me/` - Get current user profile

### Inventory (`/api/inventory/`)
- `GET /api/inventory/categories/` - List categories
- `POST /api/inventory/categories/` - Create category
- `GET /api/inventory/items/` - List inventory items
- `POST /api/inventory/items/` - Create inventory item
- `POST /api/inventory/items/add_stock/` - Add stock to item
- `GET /api/inventory/items/{id}/history/` - Get stock history

### Requests (`/api/requests/`)
- `GET /api/requests/requests/` - List requests
- `POST /api/requests/requests/` - Create request
- `GET /api/requests/requests/{id}/` - Get request details
- `POST /api/requests/requests/{id}/approve/` - Approve request
- `POST /api/requests/requests/{id}/reject/` - Reject request
- `POST /api/requests/requests/{id}/deliver/` - Mark as delivered
- `GET /api/requests/requests/{id}/timeline/` - Get approval timeline

### Notifications (`/api/notifications/`)
- `GET /api/notifications/notifications/` - List notifications
- `PUT /api/notifications/notifications/{id}/mark_read/` - Mark as read
- `POST /api/notifications/notifications/mark_all_read/` - Mark all as read

---

**End of Document**
