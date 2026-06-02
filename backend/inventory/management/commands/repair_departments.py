from django.core.management.base import BaseCommand
from inventory.models import ItemRequest, StockAdditionRequest

class Command(BaseCommand):
    help = 'Repair department data for existing ItemRequest and StockAdditionRequest records'

    def handle(self, *args, **options):
        # Repair ItemRequest
        item_requests = ItemRequest.objects.filter(department_obj__isnull=True)
        self.stdout.write(f"Found {item_requests.count()} ItemRequests without department_obj")
        
        ir_count = 0
        for ir in item_requests:
            if ir.requester and ir.requester.department_obj:
                ir.department_obj = ir.requester.department_obj
                ir.save()
                ir_count += 1
        
        self.stdout.write(self.style.SUCCESS(f"Successfully repaired {ir_count} ItemRequests"))

        # Repair StockAdditionRequest
        stock_additions = StockAdditionRequest.objects.filter(department_obj__isnull=True)
        self.stdout.write(f"Found {stock_additions.count()} StockAdditionRequests without department_obj")
        
        sa_count = 0
        for sa in stock_additions:
            if sa.clerk and sa.clerk.department_obj:
                sa.department_obj = sa.clerk.department_obj
                sa.save()
                sa_count += 1
        
        self.stdout.write(self.style.SUCCESS(f"Successfully repaired {sa_count} StockAdditionRequests"))
