from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ('username', 'email', 'employee_id', 'role', 'department', 'is_active', 'created_at')
    list_filter = ('role', 'is_active', 'department')
    search_fields = ('username', 'email', 'employee_id', 'first_name', 'last_name')
    ordering = ('-created_at',)
    
    fieldsets = BaseUserAdmin.fieldsets + (
        ('Additional Information', {
            'fields': ('role', 'employee_id', 'department', 'phone_number')
        }),
    )
    
    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        ('Additional Information', {
            'fields': ('role', 'employee_id', 'department', 'phone_number', 'email', 'first_name', 'last_name')
        }),
    )
