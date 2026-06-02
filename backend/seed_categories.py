import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'inventory_system.settings')
django.setup()

from inventory.models import InventoryCategory

categories = [
    "Stationery",
    "IT Equipment",
    "Furniture",
    "Cleaning Supplies",
    "Electronics"
]

for cat_name in categories:
    cat, created = InventoryCategory.objects.get_or_create(name=cat_name)
    if created:
        print(f"Created category: {cat_name}")
    else:
        print(f"Category already exists: {cat_name}")
