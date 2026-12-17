from rest_framework import serializers
from .models import Product

def validate_title_no_hello(value):
    if "hello" in value.lower():
        raise serializers.ValidationError("Hello is not allowed")
    return value

def unique_product_title(value):
    if Product.objects.filter(title__iexact=value).exists():
        raise serializers.ValidationError(f"{value} is already a product name.")
    return value