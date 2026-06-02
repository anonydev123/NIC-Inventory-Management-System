"""
Management command to create test users for all roles.
Usage: python manage.py create_test_users
"""
from django.core.management.base import BaseCommand
from accounts.models import User, UserRole


class Command(BaseCommand):
    help = 'Creates test users for all roles (Worker, Clerk, HOD)'

    def handle(self, *args, **options):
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
            }
        ]

        created_count = 0
        updated_count = 0

        for user_data in test_users:
            username = user_data['username']
            password = user_data.pop('password')
            
            # Check if user already exists
            user, created = User.objects.get_or_create(
                username=username,
                defaults=user_data
            )
            
            if created:
                user.set_password(password)
                user.save()
                created_count += 1
                self.stdout.write(
                    self.style.SUCCESS(
                        f'✓ Created user: {username} ({user.get_role_display()}) - Password: {password}'
                    )
                )
            else:
                # Update existing user
                for key, value in user_data.items():
                    setattr(user, key, value)
                user.set_password(password)
                user.is_active = True
                user.save()
                updated_count += 1
                self.stdout.write(
                    self.style.WARNING(
                        f'↻ Updated user: {username} ({user.get_role_display()}) - Password: {password}'
                    )
                )

        self.stdout.write(self.style.SUCCESS('\n' + '='*60))
        self.stdout.write(self.style.SUCCESS('Test Users Summary:'))
        self.stdout.write(self.style.SUCCESS('='*60))
        self.stdout.write(self.style.SUCCESS(f'Created: {created_count}'))
        self.stdout.write(self.style.SUCCESS(f'Updated: {updated_count}'))
        self.stdout.write(self.style.SUCCESS('\nLogin Credentials:'))
        self.stdout.write(self.style.SUCCESS('='*60))
        
        for user_data in test_users:
            self.stdout.write(
                self.style.SUCCESS(
                    f"\n{user_data['role']}:"
                )
            )
            self.stdout.write(f"  Username: {user_data['username']}")
            self.stdout.write(f"  Password: worker123" if user_data['username'] == 'worker1' else 
                            f"  Password: clerk123" if user_data['username'] == 'clerk1' else
                            f"  Password: hod123" if user_data['username'] == 'hod1' else
                            f"  Password: superhead123")
            self.stdout.write(f"  Email: {user_data['email']}")
