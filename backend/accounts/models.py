import datetime
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.core.validators import MinValueValidator


class Department(models.Model):
    name = models.CharField(max_length=100, unique=True)
    code = models.CharField(max_length=10, unique=True)  # e.g., EDU, IT, PWR
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.code})"


class UserRole(models.TextChoices):
    HOD = 'HOD', 'Head of Department'
    WORKER = 'WORKER', 'Worker'
    CLERK = 'CLERK', 'Clerk'


class User(AbstractUser):
    """Extended User model with role-based authentication"""
    role = models.CharField(
        max_length=20,
        choices=UserRole.choices,
        default=UserRole.WORKER
    )
    employee_id = models.CharField(max_length=50, unique=True)
    employee_number = models.CharField(max_length=50, unique=True, blank=True, null=True)
    department_obj = models.ForeignKey(Department, on_delete=models.SET_NULL, null=True, blank=True, related_name='users')
    department = models.CharField(max_length=100, blank=True) # Keeping for backward compatibility if needed, but preferred to use department_obj
    phone_number = models.CharField(max_length=15, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'users'
        indexes = [
            models.Index(fields=['role', 'is_active']),
            models.Index(fields=['employee_id']),
            models.Index(fields=['employee_number']),
        ]

    def save(self, *args, **kwargs):
        if not self.employee_number:
            # Generate employee_number: EMP-YYYY-001
            year = datetime.date.today().year
            last_user = User.objects.filter(employee_number__startswith=f"EMP-{year}-").order_by('-employee_number').first()
            if last_user and last_user.employee_number:
                last_number = int(last_user.employee_number.split('-')[-1])
                new_number = last_number + 1
            else:
                new_number = 1
            self.employee_number = f"EMP-{year}-{new_number:03d}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.get_full_name()} ({self.get_role_display()})"
