#!/usr/bin/env python
"""
Verification script to check backend setup and create users.
"""
import os
import sys
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'inventory_system.settings')

try:
    django.setup()
except Exception as e:
    print(f"ERROR: Failed to setup Django: {e}")
    sys.exit(1)

from accounts.models import User, UserRole

def main():
    print("="*70)
    print("NIC Inventory Management System - Backend Verification")
    print("="*70)
    print()
    
    # Check database connection
    try:
        user_count = User.objects.count()
        print(f"✓ Database connection: OK ({user_count} users found)")
    except Exception as e:
        print(f"✗ Database connection: FAILED - {e}")
        return
    
    # Check if test users exist
    test_usernames = ['worker1', 'clerk1', 'hod1', 'superhead1']
    existing_users = User.objects.filter(username__in=test_usernames)
    existing_usernames = set(existing_users.values_list('username', flat=True))
    
    print(f"✓ Test users check: {len(existing_usernames)}/{len(test_usernames)} exist")
    print()
    
    # Create missing users
    test_users_data = [
        {
            'username': 'worker1',
            'email': 'worker1@example.com',
            'password': 'worker123',
            'first_name': 'John',
            'last_name': 'Worker',
            'employee_id': 'EMP001',
            'role': UserRole.WORKER,
            'department': 'IT Department'
        },
        {
            'username': 'clerk1',
            'email': 'clerk1@example.com',
            'password': 'clerk123',
            'first_name': 'Jane',
            'last_name': 'Clerk',
            'employee_id': 'EMP002',
            'role': UserRole.CLERK,
            'department': 'Store Department'
        },
        {
            'username': 'hod1',
            'email': 'hod1@example.com',
            'password': 'hod123',
            'first_name': 'Robert',
            'last_name': 'HOD',
            'employee_id': 'EMP003',
            'role': UserRole.HOD,
            'department': 'IT Department'
        },
        {
            'username': 'superhead1',
            'email': 'superhead1@example.com',
            'password': 'superhead123',
            'first_name': 'Admin',
            'last_name': 'Super Head',
            'employee_id': 'EMP004',
            'role': UserRole.SUPER_HEAD,
            'department': 'Administration'
        }
    ]
    
    created = 0
    updated = 0
    
    for user_data in test_users_data:
        username = user_data['username']
        password = user_data.pop('password')
        
        try:
            user = User.objects.get(username=username)
            # Update existing
            for key, value in user_data.items():
                setattr(user, key, value)
            user.set_password(password)
            user.is_active = True
            user.save()
            updated += 1
            print(f"  ↻ Updated: {username}")
        except User.DoesNotExist:
            # Create new
            user = User.objects.create(**user_data)
            user.set_password(password)
            user.save()
            created += 1
            print(f"  ✓ Created: {username}")
    
    print()
    print("="*70)
    print("Summary:")
    print("="*70)
    print(f"  Created: {created}")
    print(f"  Updated: {updated}")
    print()
    print("Login Credentials:")
    print("-"*70)
    print("  WORKER:")
    print("    Username: worker1")
    print("    Password: worker123")
    print()
    print("  CLERK:")
    print("    Username: clerk1")
    print("    Password: clerk123")
    print()
    print("  HOD:")
    print("    Username: hod1")
    print("    Password: hod123")
    print()
    print("  SUPER HEAD:")
    print("    Username: superhead1")
    print("    Password: superhead123")
    print("="*70)
    print()
    print("✓ Setup verification complete!")
    print()

if __name__ == '__main__':
    main()
