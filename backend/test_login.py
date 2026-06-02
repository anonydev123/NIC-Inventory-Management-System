#!/usr/bin/env python
"""
Test script to verify users exist and can be authenticated
"""
import os
import sys
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'inventory_system.settings')
django.setup()

from accounts.models import User, UserRole
from django.contrib.auth import authenticate

def check_user(username, password, role):
    try:
        user = User.objects.get(username=username)
        is_auth = authenticate(username=username, password=password)
        status = "✓ AUTH OK" if is_auth else "✗ AUTH FAILED"
        print(f"{status} - {username} ({role}) - Password: {password}")
        return True, is_auth is not None
    except User.DoesNotExist:
        print(f"✗ USER NOT FOUND - {username}")
        return False, False

print("\n" + "="*70)
print("Testing Login Credentials")
print("="*70 + "\n")

# Test credentials
credentials = [
    ('worker1', 'worker123', 'WORKER'),
    ('clerk1', 'clerk123', 'CLERK'),
    ('hod1', 'hod123', 'HOD'),
    ('superhead1', 'superhead123', 'SUPER_HEAD'),
]

print("Checking existing users...")
for username, password, role in credentials:
    exists, can_auth = check_user(username, password, role)

print("\n" + "="*70)
print("Total users in database:", User.objects.count())
print("="*70 + "\n")

# Now create users if they don't exist
print("Creating/Updating test users...")
print("-"*70)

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
    except Exception as e:
        print(f"  ✗ ERROR with {username}: {e}")

print("\n" + "="*70)
print(f"Summary: Created={created}, Updated={updated}")
print("="*70)

# Test again after creation
print("\nTesting authentication again...")
print("-"*70)

for username, password, role in credentials:
    exists, can_auth = check_user(username, password, role)

print("\n" + "="*70)
print("Login Credentials Summary:")
print("="*70)
print("\nWORKER:")
print("  Username: worker1")
print("  Password: worker123")
print("\nCLERK:")
print("  Username: clerk1")
print("  Password: clerk123")
print("\nHOD:")
print("  Username: hod1")
print("  Password: hod123")
print("\nSUPER HEAD:")
print("  Username: superhead1")
print("  Password: superhead123")
print("="*70 + "\n")
