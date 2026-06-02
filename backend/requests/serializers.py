from rest_framework import serializers
from .models import ItemRequest, RequestItem, ApprovalLog
from inventory.serializers import InventoryItemSerializer
from inventory.models import InventoryItem
from accounts.serializers import UserSerializer


class RequestItemSerializer(serializers.ModelSerializer):
    inventory_item = InventoryItemSerializer(read_only=True)
    inventory_item_id = serializers.PrimaryKeyRelatedField(
        queryset=InventoryItem.objects.all(),
        source='inventory_item',
        write_only=True,
        required=False
    )
    
    class Meta:
        model = RequestItem
        fields = '__all__'


class ItemRequestSerializer(serializers.ModelSerializer):
    items = RequestItemSerializer(many=True, read_only=True)
    requester = UserSerializer(read_only=True)
    items_data = serializers.ListField(
        child=serializers.DictField(),
        write_only=True,
        required=False
    )
    
    class Meta:
        model = ItemRequest
        fields = '__all__'
        read_only_fields = ('request_number', 'created_at', 'updated_at', 'delivered_at')

    def create(self, validated_data):
        items_data = validated_data.pop('items_data', [])
        request = ItemRequest.objects.create(**validated_data)
        
        for item_data in items_data:
            RequestItem.objects.create(
                request=request,
                inventory_item_id=item_data['inventory_item_id'],
                quantity_requested=item_data['quantity_requested']
            )
        
        return request


class ApprovalLogSerializer(serializers.ModelSerializer):
    approver = UserSerializer(read_only=True)
    
    class Meta:
        model = ApprovalLog
        fields = '__all__'
        read_only_fields = ('timestamp',)
