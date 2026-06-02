from django.db import models
from django.core.validators import MinValueValidator
from django.utils import timezone
from accounts.models import User, UserRole
from inventory.models import InventoryItem


class RequestStatus(models.TextChoices):
    PENDING_CLERK = 'PENDING_CLERK', 'Pending Clerk Verification'
    PENDING_HOD = 'PENDING_HOD', 'Pending HOD Approval'
    APPROVED = 'APPROVED', 'Fully Approved'
    DELIVERED = 'DELIVERED', 'Delivered'
    REJECTED = 'REJECTED', 'Rejected'
    CANCELLED = 'CANCELLED', 'Cancelled'


class ItemRequest(models.Model):
    """Main request table for inventory items"""
    request_number = models.CharField(max_length=50, unique=True)
    requester = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='item_requests'
    )
    status = models.CharField(
        max_length=30,
        choices=RequestStatus.choices,
        default=RequestStatus.PENDING_CLERK
    )
    priority = models.CharField(
        max_length=10,
        choices=[('LOW', 'Low'), ('MEDIUM', 'Medium'), ('HIGH', 'High')],
        default='MEDIUM'
    )
    notes = models.TextField(blank=True)
    rejection_reason = models.TextField(blank=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    delivered_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'item_requests'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status', '-created_at']),
            models.Index(fields=['requester', '-created_at']),
            models.Index(fields=['request_number']),
        ]

    def __str__(self):
        return f"Request #{self.request_number} - {self.get_status_display()}"

    def save(self, *args, **kwargs):
        if not self.request_number:
            # Generate unique request number
            timestamp = timezone.now().strftime('%Y%m%d%H%M%S')
            self.request_number = f"REQ-{timestamp}-{self.requester.id}"
        super().save(*args, **kwargs)


class RequestItem(models.Model):
    """Items within each request"""
    request = models.ForeignKey(
        ItemRequest,
        on_delete=models.CASCADE,
        related_name='items'
    )
    inventory_item = models.ForeignKey(
        InventoryItem,
        on_delete=models.PROTECT,
        related_name='request_items'
    )
    quantity_requested = models.IntegerField(validators=[MinValueValidator(1)])
    quantity_approved = models.IntegerField(null=True, blank=True)
    
    class Meta:
        db_table = 'request_items'
        unique_together = [['request', 'inventory_item']]

    def __str__(self):
        return f"{self.inventory_item.item_name} x {self.quantity_requested}"


class ApprovalLog(models.Model):
    """Complete audit trail of all approvals"""
    request = models.ForeignKey(
        ItemRequest,
        on_delete=models.CASCADE,
        related_name='approval_logs'
    )
    approver = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    approver_role = models.CharField(max_length=20, choices=UserRole.choices)
    action = models.CharField(
        max_length=20,
        choices=[
            ('APPROVED', 'Approved'),
            ('REJECTED', 'Rejected'),
            ('FORWARDED', 'Forwarded'),
        ]
    )
    comments = models.TextField(blank=True)
    previous_status = models.CharField(max_length=30)
    new_status = models.CharField(max_length=30)
    timestamp = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'approval_logs'
        ordering = ['timestamp']
        indexes = [
            models.Index(fields=['request', 'timestamp']),
        ]

    def __str__(self):
        return f"{self.approver_role} - {self.action} at {self.timestamp}"
