from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import get_user_model
from django.db.models import Sum, Count, Q
from django.utils import timezone
from datetime import timedelta

from .models import Customer, Product, Order, OrderItem, Shipment, Payment
from .serializers import (
    UserSerializer, RegisterSerializer,
    CustomerSerializer, ProductSerializer,
    OrderSerializer, OrderWriteSerializer,
    ShipmentSerializer, PaymentSerializer,
)

User = get_user_model()


# ── JWT with extra claims ─────────────────────────────────────────────────────

class CustomTokenSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['name']            = user.name
        token['role']            = user.role
        token['avatar_initials'] = user.avatar_initials
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data['user'] = UserSerializer(self.user).data
        return data


class CustomTokenView(TokenObtainPairView):
    serializer_class = CustomTokenSerializer


# ── Auth ──────────────────────────────────────────────────────────────────────

class AuthViewSet(viewsets.ViewSet):
    permission_classes = [permissions.AllowAny]

    @action(detail=False, methods=['post'])
    def register(self, request):
        s = RegisterSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        user = s.save()
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'], permission_classes=[permissions.IsAuthenticated])
    def me(self, request):
        return Response(UserSerializer(request.user).data)


# ── Dashboard ─────────────────────────────────────────────────────────────────

class DashboardViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=['get'])
    def kpis(self, request):
        now   = timezone.now()
        start = now - timedelta(days=30)

        total_revenue = Payment.objects.filter(status='confirmed').aggregate(t=Sum('amount'))['t'] or 0
        active_orders = Order.objects.filter(status__in=['Pending', 'Processing', 'Shipped']).count()
        new_customers = Customer.objects.filter(created_at__gte=start).count()
        pending_ship  = Shipment.objects.filter(status='Pending').count()

        monthly = (
            Order.objects
            .filter(created_at__gte=now - timedelta(days=180))
            .extra(select={'month': "strftime('%%Y-%%m', created_at)"})
            .values('month')
            .annotate(revenue=Sum('total_amount'), orders=Count('id'))
            .order_by('month')
        )

        return Response({
            'total_revenue':     total_revenue,
            'active_orders':     active_orders,
            'new_customers':     new_customers,
            'pending_shipments': pending_ship,
            'monthly_chart':     list(monthly),
        })


# ── CRUD ViewSets ─────────────────────────────────────────────────────────────

class CustomerViewSet(viewsets.ModelViewSet):
    queryset           = Customer.objects.all().order_by('-created_at')
    serializer_class   = CustomerSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        q  = self.request.query_params.get('q')
        if q:
            qs = qs.filter(
                Q(company_name__icontains=q) |
                Q(contact_name__icontains=q) |
                Q(email__icontains=q)
            )
        return qs


class ProductViewSet(viewsets.ModelViewSet):
    queryset           = Product.objects.all().order_by('name')
    serializer_class   = ProductSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        q  = self.request.query_params.get('q')
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(sku__icontains=q))
        return qs


class OrderViewSet(viewsets.ModelViewSet):
    queryset           = Order.objects.prefetch_related('items__product', 'payments').select_related('customer').order_by('-created_at')
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return OrderWriteSerializer
        return OrderSerializer

    def get_queryset(self):
        qs     = super().get_queryset()
        st     = self.request.query_params.get('status')
        q      = self.request.query_params.get('q')
        if st:
            qs = qs.filter(status=st)
        if q:
            qs = qs.filter(
                Q(id__icontains=q) |
                Q(customer__company_name__icontains=q)
            )
        return qs


class ShipmentViewSet(viewsets.ModelViewSet):
    queryset           = Shipment.objects.select_related('order__customer').order_by('-created_at')
    serializer_class   = ShipmentSerializer
    permission_classes = [permissions.IsAuthenticated]


class PaymentViewSet(viewsets.ModelViewSet):
    queryset           = Payment.objects.select_related('order__customer').order_by('-created_at')
    serializer_class   = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated]