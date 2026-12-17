from rest_framework import generics

from products.models import Product
from products.serializers import ProductSerializer


class SearchListView(generics.ListAPIView):
    queryset = Product.objects.all()
    serializer_class = ProductSerializer

    def get_queryset(self, *args, **kwargs):
        q = self.request.GET.get("q")
        if not q:
            return Product.objects.none()
        user = None
        if self.request.user.is_authenticated:
            user = self.request.user
        return Product.objects.search(q, user=user)