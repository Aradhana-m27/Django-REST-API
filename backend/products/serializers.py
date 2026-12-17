from rest_framework import serializers
from rest_framework.reverse import reverse

from .models import Product
from .validators import validate_title_no_hello, unique_product_title


class ProductInlineSerializer(serializers.Serializer):
    """Small version of a product, used inside the owner block."""
    url = serializers.HyperlinkedIdentityField(
        view_name="product-detail", lookup_field="pk", read_only=True
    )
    title = serializers.CharField(read_only=True)


class UserPublicSerializer(serializers.Serializer):
    """The nested serializer: shows a few safe user fields."""
    username = serializers.CharField(read_only=True)
    id = serializers.IntegerField(read_only=True)
    other_products = serializers.SerializerMethodField(read_only=True)

    def get_other_products(self, obj):
        request = self.context.get("request")
        qs = obj.product_set.all()[:5]
        return ProductInlineSerializer(qs, many=True, context={"request": request}).data


class ProductSerializer(serializers.ModelSerializer):
    owner = UserPublicSerializer(source="user", read_only=True)
    url = serializers.HyperlinkedIdentityField(view_name="product-detail", lookup_field="pk")
    edit_url = serializers.SerializerMethodField(read_only=True)
    discount = serializers.SerializerMethodField(read_only=True)
    title = serializers.CharField(validators=[validate_title_no_hello, unique_product_title])

    class Meta:
        model = Product
        fields = [
            "owner", "url", "edit_url", "id",
            "title", "content", "price", "sale_price",
            "discount",
        ]

    def get_edit_url(self, obj):
        request = self.context.get("request")
        if request is None:
            return None
        return reverse("product-edit", kwargs={"pk": obj.pk}, request=request)

    def get_discount(self, obj):
        if not hasattr(obj, "id") or not isinstance(obj, Product):
            return None
        return obj.sale_price

    def validate_title(self, value):                  # Extra 4
        if len(value) < 3:
            raise serializers.ValidationError("Title must be at least 3 characters.")
        return value

    def create(self, validated_data):                 # Extra 3
        validated_data["title"] = validated_data["title"].strip()
        return super().create(validated_data)

    def update(self, instance, validated_data):       # Extra 3
        if "title" in validated_data:
            validated_data["title"] = validated_data["title"].strip()
        return super().update(instance, validated_data)

    