from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models


class UserManager(BaseUserManager):
    def create_user(self, email, name, password=None, role='staff'):
        if not email:
            raise ValueError('Email is required')
        email = self.normalize_email(email)
        user = self.model(email=email, name=name, role=role)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, name, password):
        return self.create_user(email, name, password, role='admin')


class User(AbstractBaseUser, PermissionsMixin):
    ROLE_CHOICES = [('admin', 'Admin'), ('staff', 'Staff')]

    email      = models.EmailField(unique=True)
    name       = models.CharField(max_length=100)
    role       = models.CharField(max_length=10, choices=ROLE_CHOICES, default='staff')
    avatar     = models.CharField(max_length=5, blank=True)
    is_active  = models.BooleanField(default=True)
    is_staff   = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    objects = UserManager()

    USERNAME_FIELD  = 'email'
    REQUIRED_FIELDS = ['name']

    @property
    def avatar_initials(self):
        return self.avatar

    def save(self, *args, **kwargs):
        if not self.avatar and self.name:
            parts = self.name.strip().split()
            self.avatar = ''.join(p[0].upper() for p in parts[:2])
        if self.role == 'admin':
            self.is_staff = True
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.name} ({self.role})'


class Customer(models.Model):
    CURRENCY_CHOICES = [
        ('USD', 'US Dollar'), ('EUR', 'Euro'), ('GBP', 'British Pound'),
        ('AED', 'UAE Dirham'), ('SAR', 'Saudi Riyal'),
    ]

    company_name     = models.CharField(max_length=200)
    contact_name     = models.CharField(max_length=100)
    email            = models.EmailField()
    phone            = models.CharField(max_length=30, blank=True)
    country          = models.CharField(max_length=100)
    currency         = models.CharField(max_length=3, choices=CURRENCY_CHOICES, default='USD')
    shipping_address = models.TextField(blank=True, default='')
    added_by         = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='customers_added')
    created_at       = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.company_name


class Product(models.Model):
    UNIT_CHOICES = [('kg', 'kg'), ('g', 'grams'), ('pcs', 'pieces'), ('box', 'box')]

    sku         = models.CharField(max_length=50, unique=True)
    name        = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    hs_code     = models.CharField(max_length=20, blank=True, default='')
    unit_price  = models.DecimalField(max_digits=10, decimal_places=2)
    currency    = models.CharField(max_length=3, default='USD')
    stock       = models.PositiveIntegerField(default=0)
    unit        = models.CharField(max_length=10, choices=UNIT_CHOICES, default='kg')
    added_by    = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='products_added')
    created_at  = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.sku} — {self.name}'


class Order(models.Model):
    STATUS_CHOICES = [
        ('Pending',    'Pending'),
        ('Processing', 'Processing'),
        ('Shipped',    'Shipped'),
        ('Delivered',  'Delivered'),
        ('Cancelled',  'Cancelled'),
    ]
    INCOTERM_CHOICES = [
        ('FOB', 'FOB'), ('CIF', 'CIF'), ('CFR', 'CFR'),
        ('EXW', 'EXW'), ('DDP', 'DDP'),
    ]

    customer     = models.ForeignKey(Customer, on_delete=models.PROTECT, related_name='orders')
    status       = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Pending')
    incoterm     = models.CharField(max_length=5, choices=INCOTERM_CHOICES, default='FOB')
    currency     = models.CharField(max_length=3, default='USD')
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    notes        = models.TextField(blank=True, default='')
    added_by     = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='orders_added')
    created_at   = models.DateTimeField(auto_now_add=True)

    def recalculate_total(self):
        total = sum(item.line_total for item in self.items.all())
        self.total_amount = total
        self.save(update_fields=['total_amount'])

    def __str__(self):
        return f'Order #{self.id} — {self.customer.company_name}'


class OrderItem(models.Model):
    order      = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    product    = models.ForeignKey(Product, on_delete=models.PROTECT)
    quantity   = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)

    @property
    def line_total(self):
        return self.quantity * self.unit_price

    def __str__(self):
        return f'{self.product.name} x {self.quantity}'


class Shipment(models.Model):
    METHOD_CHOICES = [('Air', 'Air'), ('Sea', 'Sea')]
    STATUS_CHOICES = [
        ('Pending', 'Pending'), ('Shipped', 'Shipped'), ('Delivered', 'Delivered'),
    ]

    order            = models.OneToOneField(Order, on_delete=models.PROTECT, related_name='shipment')
    method           = models.CharField(max_length=5, choices=METHOD_CHOICES)
    origin_port      = models.CharField(max_length=200)
    destination_port = models.CharField(max_length=200)
    eta              = models.DateField()
    status           = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Pending')
    tracking_ref     = models.CharField(max_length=100, blank=True)
    added_by         = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='shipments_added')
    created_at       = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'Shipment for Order #{self.order.id}'


class Payment(models.Model):
    METHOD_CHOICES = [('TT', 'Telegraphic Transfer'), ('LC', 'Letter of Credit')]
    TYPE_CHOICES   = [('Full', 'Full'), ('Partial', 'Partial')]
    STATUS_CHOICES = [
        ('pending',   'Pending'),
        ('confirmed', 'Confirmed'),
        ('failed',    'Failed'),
    ]

    order      = models.ForeignKey(Order, on_delete=models.PROTECT, related_name='payments')
    amount     = models.DecimalField(max_digits=12, decimal_places=2)
    method     = models.CharField(max_length=5, choices=METHOD_CHOICES)
    type       = models.CharField(max_length=10, choices=TYPE_CHOICES)
    status     = models.CharField(max_length=10, choices=STATUS_CHOICES, default='pending')
    notes      = models.TextField(blank=True)
    added_by   = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='payments_added')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'Payment #{self.id} for Order #{self.order.id}'