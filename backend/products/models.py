from django.conf import settings
from django.db import models
from django.db.models import Q


class ProductQuerySet(models.QuerySet):
    def is_public(self):
        return self.filter(public=True)

    def search(self, query, user=None):
        lookup = Q(title__icontains=query) | Q(content__icontains=query)
        qs = self.is_public().filter(lookup)
        if user is not None:
            user_qs = self.filter(user=user).filter(lookup)
            qs = (qs | user_qs).distinct()
        return qs


class ProductManager(models.Manager):
    def get_queryset(self, *args, **kwargs):
        return ProductQuerySet(self.model, using=self._db)

    def search(self, query, user=None):
        return self.get_queryset().search(query, user=user)


class Product(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL
    )
    title = models.CharField(max_length=120)
    content = models.TextField(blank=True, null=True)
    price = models.DecimalField(max_digits=15, decimal_places=2, default=99.99)
    public = models.BooleanField(default=True)   # <- new

    objects = ProductManager()                    # <- new

    @property
    def sale_price(self):
        return "%.2f" % (float(self.price) * 0.8)
    @property
    def user_username(self):
        return self.user.username if self.user else None
    def is_public(self):
        return self.public