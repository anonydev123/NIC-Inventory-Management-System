from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ItemRequestViewSet

router = DefaultRouter()
router.register(r'requests', ItemRequestViewSet, basename='request')

urlpatterns = [
    path('', include(router.urls)),
]
