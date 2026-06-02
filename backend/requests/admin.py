from django.contrib import admin
from .models import ItemRequest, RequestItem, ApprovalLog


class RequestItemInline(admin.TabularInline):
    model = RequestItem
    extra = 1


@admin.register(ItemRequest)
class ItemRequestAdmin(admin.ModelAdmin):
    list_display = ('request_number', 'requester', 'status', 'priority', 'created_at', 'updated_at')
    list_filter = ('status', 'priority', 'created_at')
    search_fields = ('request_number', 'requester__username', 'requester__email')
    readonly_fields = ('request_number', 'created_at', 'updated_at', 'delivered_at')
    inlines = [RequestItemInline]


@admin.register(RequestItem)
class RequestItemAdmin(admin.ModelAdmin):
    list_display = ('request', 'inventory_item', 'quantity_requested', 'quantity_approved')
    list_filter = ('request__status',)
    search_fields = ('request__request_number', 'inventory_item__item_name')


@admin.register(ApprovalLog)
class ApprovalLogAdmin(admin.ModelAdmin):
    list_display = ('request', 'approver', 'approver_role', 'action', 'previous_status', 
                    'new_status', 'timestamp')
    list_filter = ('action', 'approver_role', 'timestamp')
    search_fields = ('request__request_number', 'approver__username', 'comments')
    readonly_fields = ('timestamp',)
