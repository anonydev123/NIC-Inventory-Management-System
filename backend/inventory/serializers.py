from django.utils import timezone
from datetime import timedelta
from rest_framework import serializers
from .models import InventoryCategory, Brand, InventoryItem, StockHistory, ItemRequest, RequestItem, StockAdditionRequest, RequestRemark, StockUpdateRequest


class InventoryCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = InventoryCategory
        fields = '__all__'
        read_only_fields = ('created_at',)


class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = '__all__'
        read_only_fields = ('created_at',)


class RequestRemarkSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.get_full_name', read_only=True)
    user_role = serializers.CharField(source='user.role', read_only=True)

    class Meta:
        model = RequestRemark
        fields = ['id', 'request', 'user', 'user_name', 'user_role', 'remark', 'from_status', 'to_status', 'timestamp']
        read_only_fields = ('id', 'timestamp')


class StockUpdateRequestSerializer(serializers.ModelSerializer):
    item_name = serializers.CharField(source='item.item_name', read_only=True)
    clerk_name = serializers.CharField(source='clerk.get_full_name', read_only=True)
    
    class Meta:
        model = StockUpdateRequest
        fields = '__all__'
        read_only_fields = ('clerk', 'status', 'timestamp', 'updated_at')


class InventoryItemSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    brand_name = serializers.CharField(source='brand.name', read_only=True, default=None)
    
    class Meta:
        model = InventoryItem
        fields = [
            'id', 'item_name', 'category', 'category_name', 'brand', 'brand_name',
            'description', 'unit', 'status', 'total_quantity', 
            'available_quantity', 'minimum_stock_level', 'department_obj', 
            'created_by', 'created_at', 'updated_at'
        ]
        read_only_fields = ('created_at', 'updated_at', 'created_by')

    def to_representation(self, instance):
        representation = super().to_representation(instance)
        request = self.context.get('request')
        if request and hasattr(request, 'user') and request.user.is_authenticated:
            user_role = getattr(request.user, 'role', '')
            if user_role and user_role.upper() == 'WORKER':
                representation['total_quantity'] = None
                representation['available_quantity'] = None
                representation['minimum_stock_level'] = None
        return representation


class StockHistorySerializer(serializers.ModelSerializer):
    item_name = serializers.CharField(source='item.item_name', read_only=True)
    performed_by_name = serializers.CharField(source='performed_by.get_full_name', read_only=True)
    issued_to_name = serializers.CharField(source='issued_to.get_full_name', read_only=True, allow_null=True)
    
    class Meta:
        model = StockHistory
        fields = '__all__'
        read_only_fields = ('timestamp',)


class RequestItemSerializer(serializers.ModelSerializer):
    item_name = serializers.CharField(source='inventory_item.item_name', read_only=True)
    item_brand = serializers.CharField(source='inventory_item.brand.name', read_only=True, default=None)
    item_unit = serializers.CharField(source='inventory_item.unit', read_only=True)
    available_stock = serializers.SerializerMethodField()
    duplicate_warning = serializers.SerializerMethodField()
    inventory_item = serializers.PrimaryKeyRelatedField(
        queryset=InventoryItem.objects.all(),
        allow_null=True,
        required=False
    )
    
    class Meta:
        model = RequestItem
        fields = [
            'id', 'inventory_item', 'item_name', 'item_brand', 'item_unit', 'custom_item_name', 
            'quantity_requested', 'quantity_approved', 'available_stock', 'duplicate_warning'
        ]
        read_only_fields = ('quantity_approved',)

    def get_available_stock(self, obj):
        if obj.inventory_item:
            return obj.inventory_item.available_quantity
        return "N/A - New Item"

    def get_duplicate_warning(self, obj):
        lookback_days = 15
        threshold_date = timezone.now() - timedelta(days=lookback_days)
        
        # Current requester
        requester = obj.request.requester
        
        # Check for matching standard item or custom item text
        if obj.inventory_item:
            duplicates = RequestItem.objects.filter(
                request__requester=requester,
                inventory_item=obj.inventory_item,
                request__created_at__gte=threshold_date
            ).exclude(id=obj.id)
        else:
            duplicates = RequestItem.objects.filter(
                request__requester=requester,
                custom_item_name__iexact=obj.custom_item_name,
                request__created_at__gte=threshold_date
            ).exclude(id=obj.id)
            
        if duplicates.exists():
            last_dup = duplicates.order_by('-request__created_at').first()
            days_ago = (timezone.now() - last_dup.request.created_at).days
            return f"Warning: This user requested this item {days_ago} days ago."
        return None

    def validate(self, data):
        if not data.get('inventory_item') and not data.get('custom_item_name'):
            raise serializers.ValidationError("Either inventory item or custom item name must be provided.")
        return data


class ItemRequestSerializer(serializers.ModelSerializer):
    items = RequestItemSerializer(many=True)
    requester_name = serializers.CharField(source='requester.get_full_name', read_only=True)
    clerk_status = serializers.SerializerMethodField()
    hod_status = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    clerk_remarks = serializers.SerializerMethodField()
    hod_remarks = serializers.SerializerMethodField()
    item_name = serializers.SerializerMethodField()
    item_details = serializers.SerializerMethodField()
    quantity = serializers.SerializerMethodField()
    total_quantity = serializers.SerializerMethodField()
    total_qty = serializers.SerializerMethodField()
    available_quantity = serializers.SerializerMethodField()
    
    class Meta:
        model = ItemRequest
        fields = [
            'id', 'application_id', 'requester', 'requester_name', 'reason', 
            'status', 'status_display', 'clerk_status', 'hod_status', 'clerk_remarks', 
            'hod_remarks', 'item_name', 'item_details', 'quantity', 'total_quantity', 
            'total_qty', 'available_quantity', 'created_at', 'updated_at', 'items'
        ]
        read_only_fields = ('id', 'application_id', 'requester', 'status', 'created_at', 'updated_at')

    def get_clerk_status(self, obj):
        if obj.status == 'PENDING_CLERK':
            return 'PENDING'
        elif obj.status in ['FORWARDED_TO_HOD', 'READY_FOR_COLLECTION', 'APPROVED']:
            return 'STOCK_VERIFIED'
        elif obj.status in ['COLLECTED', 'COMPLETED', 'ISSUED']:
            return 'FINISHED'
        elif obj.status == 'REJECTED':
            return 'CLERK_REJECTED'
        return 'PENDING'

    def get_hod_status(self, obj):
        if obj.status == 'PENDING_CLERK':
            return 'WAITING_FOR_CLERK'
        elif obj.status == 'FORWARDED_TO_HOD':
            return 'HOD_PENDING'
        elif obj.status in ['READY_FOR_COLLECTION', 'APPROVED']:
            return 'HOD_APPROVED'
        elif obj.status in ['COLLECTED', 'COMPLETED', 'ISSUED']:
            return 'FINISHED'
        elif obj.status == 'REJECTED':
            return 'HOD_REJECTED'
        return 'WAITING_FOR_CLERK'

    def get_clerk_remarks(self, obj):
        # We now use the RequestRemark model, but keep these for compatibility
        # Include remarks for both FORWARDED_TO_HOD and ON_HOLD
        last_clerk_remark = obj.remarks.filter(to_status__in=['FORWARDED_TO_HOD', 'ON_HOLD']).last()
        if last_clerk_remark:
            return last_clerk_remark.remark
        return ""

    def get_hod_remarks(self, obj):
        # We now use the RequestRemark model, but keep these for compatibility
        last_hod_remark = obj.remarks.filter(to_status__in=['READY_FOR_COLLECTION', 'REJECTED']).last()
        if last_hod_remark:
            return last_hod_remark.remark
        return ""

    def get_item_name(self, obj):
        first_item = obj.items.first()
        if not first_item:
            return "No Items"
        if first_item.inventory_item:
            return first_item.inventory_item.item_name
        return f"{first_item.custom_item_name} (Custom)"

    def get_item_details(self, obj):
        items = obj.items.all()
        details = []
        for i in items:
            name = i.inventory_item.item_name if i.inventory_item else f"{i.custom_item_name} (Custom)"
            details.append(f"{name} ({i.quantity_requested})")
        return ", ".join(details)

    def get_quantity(self, obj):
        return sum(item.quantity_requested for item in obj.items.all())

    def get_total_quantity(self, obj):
        return self.get_quantity(obj)

    def get_total_qty(self, obj):
        return self.get_quantity(obj)

    def get_available_quantity(self, obj):
        return self.get_quantity(obj)

    def create(self, validated_data):
        items_data = validated_data.pop('items')
        # Assign requester from context
        request = self.context.get('request')
        if request and hasattr(request, 'user'):
            validated_data['requester'] = request.user
            
        item_request = ItemRequest.objects.create(**validated_data)
        
        for item_data in items_data:
            RequestItem.objects.create(request=item_request, **item_data)
            
        return item_request


class StockAdditionRequestSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    brand_name = serializers.CharField(source='brand.name', read_only=True, default=None)
    clerk_name = serializers.CharField(source='clerk.get_full_name', read_only=True)
    department_name = serializers.CharField(source='department_obj.name', read_only=True)
    clerk_status = serializers.SerializerMethodField()
    total_quantity = serializers.IntegerField(source='quantity', read_only=True)
    available_quantity = serializers.IntegerField(source='quantity', read_only=True)
    
    class Meta:
        model = StockAdditionRequest
        fields = [
            'id', 'item_name', 'category', 'category_name', 'brand', 'brand_name',
            'description', 'quantity', 'total_quantity', 'available_quantity', 'unit', 
            'clerk', 'clerk_name', 'department_obj', 'department_name', 
            'status', 'clerk_status', 'remarks', 'created_at', 'updated_at'
        ]
        read_only_fields = ('clerk', 'status', 'department_obj', 'created_at', 'updated_at')

    def get_clerk_status(self, obj):
        if obj.status == 'PENDING_HOD':
            return 'PENDING'
        elif obj.status == 'APPROVED':
            return 'STOCKED'
        elif obj.status == 'REJECTED':
            return 'REJECTED'
        return obj.status


class WorkerItemSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    brand_name = serializers.CharField(source='brand.name', read_only=True, default=None)
    
    class Meta:
        model = InventoryItem
        fields = (
            'id', 'item_name', 'category', 'category_name', 'brand', 'brand_name',
            'description', 'unit', 'status', 'department_obj', 
            'total_quantity', 'available_quantity'
        )
        read_only_fields = ('id', 'status', 'department_obj', 'total_quantity', 'available_quantity')

    def to_representation(self, instance):
        representation = super().to_representation(instance)
        # Force null for workers in this specific serializer as well
        request = self.context.get('request')
        if request and hasattr(request, 'user') and request.user.is_authenticated:
            user_role = getattr(request.user, 'role', '')
            if user_role and user_role.upper() == 'WORKER':
                representation['total_quantity'] = None
                representation['available_quantity'] = None
        return representation

