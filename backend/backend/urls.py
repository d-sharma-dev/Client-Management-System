from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from core.views import (
    CustomTokenView, AuthViewSet, DashboardViewSet,
    CustomerViewSet, ProductViewSet, OrderViewSet,
    ShipmentViewSet, PaymentViewSet,
)

router = DefaultRouter()
router.register(r'auth',      AuthViewSet,      basename='auth')
router.register(r'dashboard', DashboardViewSet, basename='dashboard')
router.register(r'customers', CustomerViewSet)
router.register(r'products',  ProductViewSet)
router.register(r'orders',    OrderViewSet)
router.register(r'shipments', ShipmentViewSet)
router.register(r'payments',  PaymentViewSet)

urlpatterns = [
    path('admin/',             admin.site.urls),
    path('api/token/',         CustomTokenView.as_view(),  name='token_obtain'),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/',               include(router.urls)),
]