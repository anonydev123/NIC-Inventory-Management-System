# Inventory Management System - Frontend

Angular 16+ frontend for the Inventory Management System.

## Setup Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Update API URL:**
   - Update the `apiUrl` in `src/app/core/services/auth.service.ts` if your backend runs on a different port

3. **Run development server:**
   ```bash
   npm start
   ```

4. **Build for production:**
   ```bash
   npm run build
   ```

## Project Structure

- `src/app/core/` - Core services, guards, interceptors, and models
- `src/app/features/` - Feature modules (auth, worker, clerk, hod, super-head)
- `src/app/features/shared/` - Shared components and modules

## Development

The frontend uses:
- Angular 16+
- Angular Material
- NgRx (for state management)
- RxJS
- ngx-toastr (for notifications)

## API Configuration

Make sure the backend API is running on `http://localhost:8000` or update the API URL in the services.
