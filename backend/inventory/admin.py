from django.contrib import admin
from .models import InventoryCategory, InventoryItem, StockHistory


@admin.register(InventoryCategory)
class InventoryCategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'description', 'created_at')
    search_fields = ('name', 'description')


@admin.register(InventoryItem)
class InventoryItemAdmin(admin.ModelAdmin):
    list_display = ('item_name', 'category', 'total_quantity', 'available_quantity', 'unit', 
                    'minimum_stock_level', 'created_by', 'created_at')
    list_filter = ('category', 'created_at')
    search_fields = ('item_name', 'description')
    readonly_fields = ('created_at', 'updated_at')


@admin.register(StockHistory)
class StockHistoryAdmin(admin.ModelAdmin):
    list_display = ('item', 'action', 'quantity_changed', 'previous_stock', 
                    'new_stock', 'performed_by', 'timestamp')
    list_filter = ('action', 'timestamp')
    search_fields = ('item__item_name', 'notes')
    readonly_fields = ('timestamp',)
