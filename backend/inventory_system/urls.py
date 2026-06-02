"""
URL configuration for inventory_system project.
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('accounts.urls')),
    path('api/admin/', include('accounts.admin_urls')),
    path('api/users/', include('accounts.urls')),
    path('api/inventory/', include('inventory.urls')),
    path('api/requests/', include('requests.urls')),
    path('api/notifications/', include('notifications.urls')),
    path('api/reports/', include('requests.urls')),  # Reports will be in requests app
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
