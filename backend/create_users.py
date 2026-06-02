#!/usr/bin/env python
"""
Script to create test users for all roles.
Run this with: python create_users.py
"""
import os
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'inventory_system.settings')
django.setup()

from accounts.models import User, UserRole

# Define test users data
test_users = [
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

print('='*70)
print('Creating Test Users for NIC Inventory Management System')
print('='*70)
print()

created_count = 0
updated_count = 0

for user_data in test_users:
    username = user_data['username']
    password = user_data.pop('password')
    
    # Check if user already exists
    try:
        user = User.objects.get(username=username)
        # Update existing user
        for key, value in user_data.items():
            setattr(user, key, value)
        user.set_password(password)
        user.is_active = True
        user.save()
        updated_count += 1
        print(f'↻ Updated user: {username} ({user.get_role_display()})')
    except User.DoesNotExist:
        # Create new user
        user = User.objects.create(**user_data)
        user.set_password(password)
        user.save()
        created_count += 1
        print(f'✓ Created user: {username} ({user.get_role_display()})')

print()
print('='*70)
print('Summary:')
print('='*70)
print(f'Created: {created_count}')
print(f'Updated: {updated_count}')
print()
print('='*70)
print('Login Credentials:')
print('='*70)
print()
print('WORKER:')
print('  Username: worker1')
print('  Password: worker123')
print('  Email: worker1@example.com')
print()
print('CLERK:')
print('  Username: clerk1')
print('  Password: clerk123')
print('  Email: clerk1@example.com')
print()
print('HOD (Head of Department):')
print('  Username: hod1')
print('  Password: hod123')
print('  Email: hod1@example.com')
print()
print('SUPER HEAD:')
print('  Username: superhead1')
print('  Password: superhead123')
print('  Email: superhead1@example.com')
print()
print('='*70)
