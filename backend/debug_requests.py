import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'inventory_system.settings')
django.setup()

from inventory.models import ItemRequest

requests = ItemRequest.objects.all()
print(f"Total requests: {requests.count()}")
for r in requests:
    print(f"ID: {r.id}, Requester: {r.requester.username} (ID: {r.requester.id}), Status: {r.status}")
