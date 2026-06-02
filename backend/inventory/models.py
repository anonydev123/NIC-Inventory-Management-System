from django.db import models
from django.core.validators import MinValueValidator
from accounts.models import User


class InventoryCategory(models.Model):
    """Categories for inventory items"""
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'inventory_categories'
        verbose_name_plural = 'Inventory Categories'

    def __str__(self):
        return self.name


class Brand(models.Model):
    """Brand names for inventory items"""
    name = models.CharField(max_length=100, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'inventory_brands'
        verbose_name_plural = 'Inventory Brands'

    def __str__(self):
        return self.name


class InventoryItem(models.Model):
    """Main inventory items table"""
    STATUS_CHOICES = [
        ('PENDING_APPROVAL', 'Pending Approval'),
        ('APPROVED', 'Approved'),
    ]

    item_name = models.CharField(max_length=200)
    category = models.ForeignKey(
        InventoryCategory,
        on_delete=models.PROTECT,
        related_name='items'
    )
    brand = models.ForeignKey(
        Brand,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='items'
    )
    description = models.TextField(blank=True)
    unit = models.CharField(max_length=50, default='Units')  # Renamed from unit_of_measurement
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='PENDING_APPROVAL'
    )
    
    # Stock levels
    total_quantity = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)]
    )
    available_quantity = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)]
    )
    
    # Legacy field mapping (optional, but cleaner to just use new fields)
    # current_stock was the old name. We'll migrate data if needed, but for now we'll just replace it.
    
    minimum_stock_level = models.IntegerField(default=3)
    department_obj = models.ForeignKey(
        'accounts.Department',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='inventory_items'
    )
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='created_items'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'inventory_items'
        unique_together = [['item_name', 'category']]
        indexes = [
            models.Index(fields=['item_name']),
            models.Index(fields=['available_quantity']),
        ]

    def __str__(self):
        return f"{self.item_name} - {self.available_quantity} {self.unit}"


import datetime

class ItemRequest(models.Model):
    """Request for items by staff"""
    STATUS_CHOICES = [
        ('PENDING_CLERK', 'Pending Clerk Verification'),
        ('FORWARDED_TO_HOD', 'Forwarded to HOD'),
        ('APPROVED', 'Approved'),
        ('READY_FOR_COLLECTION', 'Ready for Collection'),
        ('COLLECTED', 'Collected by Employee'),
        ('PENDING_RETURN_VERIFICATION', 'Pending Return Verification'),
        ('RETURNED', 'Returned to Stock'),
        ('RETURNED_DAMAGED', 'Returned Damaged'),
        ('CANCELLED', 'Cancelled'),
        ('REJECTED', 'Rejected'),
        ('ON_HOLD', 'On Hold'),
    ]
    
    application_id = models.CharField(max_length=50, unique=True, blank=True, null=True)
    requester = models.ForeignKey(User, on_delete=models.CASCADE, related_name='inv_requests')
    reason = models.TextField(blank=True, null=True)
    hod_remarks = models.TextField(blank=True, null=True)
    clerk_remarks = models.TextField(blank=True, null=True)
    serial_numbers = models.TextField(blank=True, null=True, help_text="Comma-separated serial numbers for issued items")
    is_damaged = models.BooleanField(default=False)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='PENDING_CLERK')
    department_obj = models.ForeignKey(
        'accounts.Department',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='department_requests'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'inv_item_requests'
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        # Auto-assign department if not set
        if not self.department_obj and self.requester:
            if hasattr(self.requester, 'department_obj') and self.requester.department_obj:
                self.department_obj = self.requester.department_obj
            else:
                # Fallback or validation could go here
                pass

        if not self.application_id:
            # Get department code
            dept_code = "GEN" # Default if no department
            if self.requester and self.requester.department_obj:
                dept_code = self.requester.department_obj.code
            
            # Get current year
            year = datetime.date.today().year
            
            # Format prefix: DEPT2026
            prefix = f"{dept_code}{year}"
            
            # Find the highest sequence for this department and year
            last_request = ItemRequest.objects.filter(
                application_id__startswith=prefix
            ).order_by('-application_id').first()
            
            if last_request and last_request.application_id:
                # Extract the 3-digit sequence from the end
                try:
                    last_sequence = int(last_request.application_id[-3:])
                    new_sequence = last_sequence + 1
                except (ValueError, IndexError):
                    new_sequence = 1
            else:
                new_sequence = 1
            
            # Generate final ID: EDU2026001
            self.application_id = f"{prefix}{new_sequence:03d}"
            
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.application_id} - {self.status}"


class StockAdditionRequest(models.Model):
    """Request for adding new stock by Clerk, requiring HOD approval"""
    STATUS_CHOICES = [
        ('PENDING_HOD', 'Pending HOD Verification'),
        ('APPROVED', 'Approved'),
        ('REJECTED', 'Rejected'),
    ]
    
    item_name = models.CharField(max_length=200)
    category = models.ForeignKey(
        InventoryCategory,
        on_delete=models.PROTECT,
        related_name='stock_requests'
    )
    brand = models.ForeignKey(
        Brand,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='stock_requests'
    )
    description = models.TextField(blank=True)
    quantity = models.IntegerField(validators=[MinValueValidator(1)])
    unit = models.CharField(max_length=50, default='Units')
    
    clerk = models.ForeignKey(User, on_delete=models.CASCADE, related_name='clerk_stock_requests')
    department_obj = models.ForeignKey(
        'accounts.Department',
        on_delete=models.CASCADE,
        related_name='stock_addition_requests',
        null=True,
        blank=True
    )
    status = models.CharField(
        max_length=30, 
        choices=STATUS_CHOICES, 
        default='PENDING_HOD'
    )
    remarks = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'stock_addition_requests'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.item_name} ({self.quantity}) - {self.status}"


class RequestItem(models.Model):
    """Items within a request"""
    request = models.ForeignKey(ItemRequest, on_delete=models.CASCADE, related_name='items')
    inventory_item = models.ForeignKey(InventoryItem, on_delete=models.CASCADE, null=True, blank=True)
    custom_item_name = models.CharField(max_length=255, null=True, blank=True)
    quantity_requested = models.IntegerField(validators=[MinValueValidator(1)])
    quantity_approved = models.IntegerField(null=True, blank=True, validators=[MinValueValidator(0)])
    
    class Meta:
        db_table = 'inv_request_items'

    def __str__(self):
        if self.inventory_item:
            return f"{self.inventory_item.item_name} ({self.quantity_requested})"
        return f"{self.custom_item_name} (Custom) ({self.quantity_requested})"


class StockHistory(models.Model):
    """Track all stock changes"""
    ACTION_CHOICES = [
        ('ADD', 'Stock Added'),
        ('REMOVE', 'Stock Removed'),
        ('ADJUST', 'Stock Adjusted'),
        ('REQUEST_APPROVED', 'Request Approved'),
        ('ISSUE', 'Item Issued'),
        ('RECEIVE', 'Item Received'),
    ]
    
    item = models.ForeignKey(
        InventoryItem,
        on_delete=models.CASCADE,
        related_name='stock_history'
    )
    action = models.CharField(max_length=20, choices=ACTION_CHOICES)
    quantity_changed = models.IntegerField()
    previous_stock = models.IntegerField()
    new_stock = models.IntegerField()
    performed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='performed_actions')
    issued_to = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='received_items')
    notes = models.TextField(blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'stock_history'
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['-timestamp']),
            models.Index(fields=['item', '-timestamp']),
        ]

    def __str__(self):
        return f"{self.item.item_name} - {self.action} - {self.quantity_changed}"


class StockUpdateRequest(models.Model):
    """Request for updating existing stock levels by Clerk, requiring HOD approval"""
    STATUS_CHOICES = [
        ('PENDING', 'Pending HOD Approval'),
        ('APPROVED', 'Approved'),
        ('REJECTED', 'Rejected'),
    ]
    
    item = models.ForeignKey(
        InventoryItem,
        on_delete=models.CASCADE,
        related_name='stock_update_requests'
    )
    clerk = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='clerk_stock_updates'
    )
    quantity_to_add = models.IntegerField(validators=[MinValueValidator(1)])
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='PENDING'
    )
    remarks = models.TextField(blank=True, null=True)
    timestamp = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'stock_update_requests'
        ordering = ['-timestamp']

    def __str__(self):
        return f"Update for {self.item.item_name} (+{self.quantity_to_add}) - {self.status}"


class RequestRemark(models.Model):
    """Historical record for ItemRequest movements and remarks"""
    request = models.ForeignKey(
        ItemRequest, 
        on_delete=models.CASCADE, 
        related_name='remarks'
    )
    user = models.ForeignKey(
        User, 
        on_delete=models.SET_NULL, 
        null=True, 
        related_name='request_remarks'
    )
    remark = models.TextField()
    from_status = models.CharField(max_length=50)
    to_status = models.CharField(max_length=50)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'request_remarks'
        ordering = ['-timestamp']

    def __str__(self):
        return f"Remark for {self.request.application_id} by {self.user.username}"
