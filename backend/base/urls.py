from django.urls import path
from . import views

urlpatterns = [
    path('products/', views.getProducts),
    path('product/<str:pk>/', views.getProduct),
    path('create-order/', views.create_order),
    path('verify-payment/', views.verify_payment),
    path('orders/<str:pk>/pay/', views.pay_order),
    path('orders/<int:pk>/status/', views.order_status),
]