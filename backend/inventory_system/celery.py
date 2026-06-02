"""
Celery configuration for inventory_system project.
"""
import os
from celery import Celery

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'inventory_system.settings')

app = Celery('inventory_system')
app.config_from_object('django.conf:settings', namespace='CELERY')
app.autodiscover_tasks()
