#!/usr/bin/env python
"""
Setup users - outputs results to file
"""
import os
import sys
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'inventory_system.settings')
django.setup()

from accounts.models import User, UserRole
from django.contrib.auth import authenticate

output_file = 'user_setup_results.txt'

def log(message):
    print(message)
    with open(output_file, 'a', encoding='utf-8') as f:
        f.write(message + '\n')

# Clear previous output
with open(output_file, 'w', encoding='utf-8') as f:
    f.write('='*70 + '\n')
    f.write('User Setup and Verification Results\n')
    f.write('='*70 + '\n\n')

log('='*70)
log('Setting up test users...')
log('='*70)

test_users = [
    {'username': 'worker1', 'password': 'worker123', 'role': UserRole.WORKER, 
     'email': 'worker1@example.com', 'employee_id': 'EMP001', 
     'first_name': 'John', 'last_name': 'Worker', 'department': 'IT Department'},
    {'username': 'clerk1', 'password': 'clerk123', 'role': UserRole.CLERK,
     'email': 'clerk1@example.com', 'employee_id': 'EMP002',
     'first_name': 'Jane', 'last_name': 'Clerk', 'department': 'Store Department'},
    {'username': 'hod1', 'password': 'hod123', 'role': UserRole.HOD,
     'email': 'hod1@example.com', 'employee_id': 'EMP003',
     'first_name': 'Robert', 'last_name': 'HOD', 'department': 'IT Department'},
    {'username': 'superhead1', 'password': 'superhead123', 'role': UserRole.SUPER_HEAD,
     'email': 'superhead1@example.com', 'employee_id': 'EMP004',
     'first_name': 'Admin', 'last_name': 'Super Head', 'department': 'Administration'},
]

created = 0
updated = 0

for user_data in test_users:
    password = user_data.pop('password')
    username = user_data['username']
    
    try:
        user = User.objects.get(username=username)
        # Update existing
        for key, value in user_data.items():
            setattr(user, key, value)
        user.set_password(password)
        user.is_active = True
        user.save()
        updated += 1
        log(f'✓ Updated: {username}')
    except User.DoesNotExist:
        # Create new
        user = User.objects.create(**user_data)
        user.set_password(password)
        user.is_active = True
        user.save()
        created += 1
        log(f'✓ Created: {username}')
    except Exception as e:
        log(f'✗ ERROR with {username}: {str(e)}')

log('')
log('='*70)
log(f'Summary: Created={created}, Updated={updated}')
log('='*70)
log('')

# Test authentication
log('Testing authentication...')
log('-'*70)

for test_user in test_users:
    username = test_user['username']
    password = test_user.get('password', '')
    
    # Re-add password for testing
    if not password:
        password_map = {
            'worker1': 'worker123',
            'clerk1': 'clerk123',
            'hod1': 'hod123',
            'superhead1': 'superhead123'
        }
        password = password_map.get(username, '')
    
    try:
        user = User.objects.get(username=username)
        is_auth = authenticate(username=username, password=password)
        if is_auth:
            log(f'✓ AUTH OK: {username} ({user.role}) - Password works!')
        else:
            log(f'✗ AUTH FAILED: {username} - Password does not work!')
            log(f'  User exists: Yes, Role: {user.role}, Active: {user.is_active}')
    except User.DoesNotExist:
        log(f'✗ USER NOT FOUND: {username}')
    except Exception as e:
        log(f'✗ ERROR: {username} - {str(e)}')

log('')
log('='*70)
log('Login Credentials:')
log('='*70)
log('')
log('IMPORTANT: Login API requires "role" field in request!')
log('')
log('WORKER:')
log('  Username: worker1')
log('  Password: worker123')
log('  Role: WORKER')
log('  API Request: {"username": "worker1", "password": "worker123", "role": "WORKER"}')
log('')
log('CLERK:')
log('  Username: clerk1')
log('  Password: clerk123')
log('  Role: CLERK')
log('  API Request: {"username": "clerk1", "password": "clerk123", "role": "CLERK"}')
log('')
log('HOD:')
log('  Username: hod1')
log('  Password: hod123')
log('  Role: HOD')
log('  API Request: {"username": "hod1", "password": "hod123", "role": "HOD"}')
log('')
log('SUPER HEAD:')
log('  Username: superhead1')
log('  Password: superhead123')
log('  Role: SUPER_HEAD')
log('  API Request: {"username": "superhead1", "password": "superhead123", "role": "SUPER_HEAD"}')
log('')
log('='*70)

log('\nResults saved to: user_setup_results.txt')
log('\nDone!')
