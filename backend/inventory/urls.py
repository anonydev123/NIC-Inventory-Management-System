from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    InventoryCategoryViewSet, 
    BrandViewSet,
    InventoryItemViewSet, 
    ClerkSummaryView, 
    ClerkRecentActivityView, 
    ReceiveItemView, 
    ItemRequestViewSet, 
    InventoryStatsView,
    StockAdditionRequestViewSet,
    StockUpdateRequestViewSet,
    StatisticsViewSet
)

router = DefaultRouter()
router.register(r'categories', InventoryCategoryViewSet, basename='category')
router.register(r'brands', BrandViewSet, basename='brand')
router.register(r'items', InventoryItemViewSet, basename='item')
router.register(r'requests', ItemRequestViewSet, basename='request')
router.register(r'stock-addition-requests', StockAdditionRequestViewSet, basename='stock-addition-request')
router.register(r'stock-update-requests', StockUpdateRequestViewSet, basename='stock-update-request')
router.register(r'statistics', StatisticsViewSet, basename='statistics')

urlpatterns = [
    path('', include(router.urls)),
    path('clerk/summary/', ClerkSummaryView.as_view(), name='clerk-summary'),
    path('clerk/recent-activity/', ClerkRecentActivityView.as_view(), name='clerk-recent-activity'),
    path('clerk/receive-item/', ReceiveItemView.as_view(), name='receive-item'),
    path('stats/', InventoryStatsView.as_view(), name='inventory-stats'),
]
