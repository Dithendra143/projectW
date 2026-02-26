from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Product, Review,OrderItem,Order


# Serializer for reviews
class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ['_id', 'name', 'rating', 'comment', 'createdAt']


# Serializer for products
class ProductSerializer(serializers.ModelSerializer):
    reviews = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Product
        fields = '__all__'  # Includes all Product fields + reviews

    def get_reviews(self, obj):
        """
        Returns all reviews for this product.
        """
        reviews = obj.review_set.all()  # Django reverse relation
        serializer = ReviewSerializer(reviews, many=True)
        return serializer.data


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = '__all__'

class OrderSerializer(serializers.ModelSerializer):
    orderitem_set = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = '__all__'
