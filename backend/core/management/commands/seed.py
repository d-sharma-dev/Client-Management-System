from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from core.models import Customer, Product, Order, OrderItem, Payment
from decimal import Decimal

User = get_user_model()

class Command(BaseCommand):
    help = 'Seed database with demo data'

    def handle(self, *args, **kwargs):
        # Users
        admin, _ = User.objects.get_or_create(email='admin@shyam.com',
            defaults={'name': 'Admin User', 'role': 'admin', 'is_staff': True, 'is_superuser': True})
        admin.set_password('admin123'); admin.save()

        staff, _ = User.objects.get_or_create(email='staff@shyam.com',
            defaults={'name': 'Staff User', 'role': 'staff'})
        staff.set_password('staff123'); staff.save()

        # Customers
        customers_data = [
            {'company_name': 'Global Textiles GmbH',   'contact_name': 'Hans Mueller',   'email': 'hans@globaltex.de',   'country': 'Germany',       'currency': 'EUR'},
            {'company_name': 'Silk Route Trading LLC',  'contact_name': 'Aisha Al-Farsi', 'email': 'aisha@silkroute.ae', 'country': 'UAE',           'currency': 'AED'},
            {'company_name': 'Pacific Imports Co.',     'contact_name': 'Kenji Tanaka',   'email': 'kenji@pacifimp.jp',  'country': 'Japan',         'currency': 'USD'},
            {'company_name': 'Maison Dubois',           'contact_name': 'Claire Dubois',  'email': 'claire@dubois.fr',   'country': 'France',        'currency': 'EUR'},
            {'company_name': 'Empire Wholesale Inc.',   'contact_name': 'Robert Chang',   'email': 'rob@empirewhl.com',  'country': 'United States', 'currency': 'USD'},
        ]
        customers = []
        for d in customers_data:
            c, _ = Customer.objects.get_or_create(email=d['email'], defaults=d)
            customers.append(c)

        # Products  (unit must be: kg / g / pcs / box)
        products_data = [
            {'name': 'Banarasi Silk Saree',  'sku': 'BSS-001', 'unit_price': Decimal('85.00'),  'stock': 200, 'unit': 'pcs'},
            {'name': 'Cotton Kurta Fabric',  'sku': 'CKF-002', 'unit_price': Decimal('12.50'),  'stock': 500, 'unit': 'kg'},
            {'name': 'Embroidered Dupatta',  'sku': 'ED-003',  'unit_price': Decimal('28.00'),  'stock': 300, 'unit': 'pcs'},
            {'name': 'Woolen Shawl',         'sku': 'WS-004',  'unit_price': Decimal('45.00'),  'stock': 150, 'unit': 'pcs'},
            {'name': 'Printed Lehenga Set',  'sku': 'PLS-005', 'unit_price': Decimal('120.00'), 'stock': 80,  'unit': 'pcs'},
        ]
        products = []
        for d in products_data:
            p, _ = Product.objects.get_or_create(sku=d['sku'], defaults=d)
            products.append(p)

        # Orders
        order_configs = [
            (customers[0], [(products[0], 10), (products[2], 20)], 'Shipped'),
            (customers[1], [(products[1], 100), (products[3],  5)], 'Processing'),
            (customers[2], [(products[4],  8)],                     'Pending'),
            (customers[3], [(products[0], 15), (products[1], 50)], 'Delivered'),
            (customers[4], [(products[3], 12), (products[2], 30)], 'Processing'),
        ]

        for customer, items, order_status in order_configs:
            if Order.objects.filter(customer=customer, status=order_status).exists():
                continue
            order = Order.objects.create(customer=customer, status=order_status, currency='USD')
            for product, qty in items:
                OrderItem.objects.create(order=order, product=product, quantity=qty, unit_price=product.unit_price)
            order.recalculate_total()

            if order_status == 'Delivered':
                Payment.objects.create(order=order, amount=order.total_amount,
                    method='TT', type='Full', status='confirmed')
            elif order_status == 'Shipped':
                Payment.objects.create(order=order, amount=order.total_amount / 2,
                    method='TT', type='Partial', status='confirmed')

        self.stdout.write(self.style.SUCCESS('✅ Seed data loaded successfully'))