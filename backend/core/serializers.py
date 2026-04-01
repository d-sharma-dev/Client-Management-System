from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Customer, Product, Order, OrderItem, Shipment, Payment

User = get_user_model()


# ── Auth / User ──────────────────────────────────────────────────────────────

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'email', 'name', 'role', 'avatar_initials', 'is_active']
        read_only_fields = ['avatar_initials']


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ['email', 'name', 'password', 'role']

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


# ── Customer ─────────────────────────────────────────────────────────────────

class CustomerSerializer(serializers.ModelSerializer):
    total_orders = serializers.SerializerMethodField()
    total_value  = serializers.SerializerMethodField()

    class Meta:
        model  = Customer
        fields = '__all__'

    def get_total_orders(self, obj):
        return obj.orders.count()

    def get_total_value(self, obj):
        from django.db.models import Sum
        result = obj.orders.aggregate(total=Sum('total_amount'))
        return result['total'] or 0


# ── Product ──────────────────────────────────────────────────────────────────

class ProductSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Product
        fields = '__all__'


# ── Order ────────────────────────────────────────────────────────────────────

class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)

    class Meta:
        model  = OrderItem
        fields = ['id', 'product', 'product_name', 'quantity', 'unit_price', 'line_total']
        read_only_fields = ['line_total']


class OrderSerializer(serializers.ModelSerializer):
    items            = OrderItemSerializer(many=True, read_only=True)
    customer_name    = serializers.CharField(source='customer.company_name', read_only=True)
    payment_status   = serializers.SerializerMethodField()

    class Meta:
        model  = Order
        fields = '__all__'

    def get_payment_status(self, obj):
        paid = obj.payments.filter(status='confirmed') \
                           .aggregate(s=__import__('django.db.models', fromlist=['Sum']).Sum('amount'))['s'] or 0
        if paid == 0:
            return 'unpaid'
        if paid >= obj.total_amount:
            return 'paid'
        return 'partial'


class OrderWriteSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True)

    class Meta:
        model  = Order
        fields = ['customer', 'status', 'currency', 'notes', 'items']

    def create(self, validated_data):
        items_data = validated_data.pop('items')
        order = Order.objects.create(**validated_data)
        for item in items_data:
            OrderItem.objects.create(order=order, **item)
        order.recalculate_total()
        return order

    def update(self, instance, validated_data):
        items_data = validated_data.pop('items', None)
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        instance.save()
        if items_data is not None:
            instance.items.all().delete()
            for item in items_data:
                OrderItem.objects.create(order=instance, **item)
            instance.recalculate_total()
        return instance


# ── Shipment ─────────────────────────────────────────────────────────────────

class ShipmentSerializer(serializers.ModelSerializer):
    order_ref = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model  = Shipment
        fields = '__all__'


# ── Payment ──────────────────────────────────────────────────────────────────

class PaymentSerializer(serializers.ModelSerializer):
    order_ref = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model  = Payment
        fields = '__all__'