# views.py
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.utils import timezone
from .models import Product, Order, OrderItem
from .serializers import ProductSerializer
from .Servo import run_multiple_servo
import razorpay
import hmac
import hashlib
import threading

# ----------------------
# Razorpay Keys
# ----------------------
RAZORPAY_KEY_ID = "rzp_test_SI1TBNUwluWjat"
RAZORPAY_KEY_SECRET = "6q3dZmEmR4FfFJc9Mqn0Hp1u"

razorpay_client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))

# ----------------------
# Product APIs
# ----------------------
@api_view(['GET'])
def getProducts(request):
    products = Product.objects.all()
    serializer = ProductSerializer(products, many=True)
    return Response(serializer.data)

@api_view(['GET'])
def getProduct(request, pk):
    try:
        product = Product.objects.get(_id=pk)
        serializer = ProductSerializer(product, many=False)
        return Response(serializer.data)
    except Product.DoesNotExist:
        return Response({'detail': 'Product not found'}, status=404)

# ----------------------
# Create Order
# ----------------------
@api_view(['POST'])
def create_order(request):
    data = request.data
    cart_items = data.get('items', [])
    total_price = data.get('totalPrice', 0)

    if not cart_items:
        return Response({'detail': 'No cart items'}, status=400)

    order = Order.objects.create(
        paymentMethod='Razorpay',
        totalPrice=total_price,
        isPaid=False,
        status='PENDING'
    )

    for item in cart_items:
        product = Product.objects.get(_id=item['product'])
        if product.countInStock < item['qty']:
            return Response({'detail': f'Not enough stock for {product.name}'}, status=400)
        OrderItem.objects.create(
            order=order,
            product=product,
            name=product.name,
            qty=item['qty'],
            price=product.price,
            image=product.image.url if product.image else ''
        )

    razorpay_order = razorpay_client.order.create({
        "amount": int(float(total_price) * 100),
        "currency": "INR",
        "payment_capture": 1
    })

    order.razorpay_order_id = razorpay_order["id"]
    order.save()

    return Response({
        "orderId": order._id,
        "razorpayOrderId": razorpay_order["id"],
        "razorpayKey": RAZORPAY_KEY_ID
    })

# ----------------------
# Verify Payment & Dispense
# ----------------------
@api_view(['POST'])
def verify_payment(request):
    data = request.data
    razorpay_order_id = data.get("razorpay_order_id")
    razorpay_payment_id = data.get("razorpay_payment_id")
    razorpay_signature = data.get("razorpay_signature")

    if not all([razorpay_order_id, razorpay_payment_id, razorpay_signature]):
        return Response({'detail': 'Missing payment data'}, status=400)

    # Verify signature
    generated_signature = hmac.new(
        key=bytes(RAZORPAY_KEY_SECRET, 'utf-8'),
        msg=bytes(f"{razorpay_order_id}|{razorpay_payment_id}", 'utf-8'),
        digestmod=hashlib.sha256
    ).hexdigest()

    if generated_signature != razorpay_signature:
        return Response({'detail': 'Invalid payment signature'}, status=400)

    try:
        order = Order.objects.get(razorpay_order_id=razorpay_order_id)
        order.isPaid = True
        order.paidAt = timezone.now()
        order.status = 'DISPENSING'
        order.save()

        # Reduce stock immediately
        for item in order.orderitem_set.all():
            product = item.product
            product.countInStock -= item.qty
            product.save()

        # Dispense in a separate thread
        def dispense_thread(order_id):
            try:
                order_obj = Order.objects.get(_id=order_id)
                items = order_obj.orderitem_set.all()
                run_multiple_servo(items)
                order_obj.status = 'DISPENSED'
                order_obj.save()
            except Exception as e:
                print("Servo error:", e)
                order_obj = Order.objects.get(_id=order_id)
                order_obj.status = 'FAILED'
                order_obj.save()

        threading.Thread(target=dispense_thread, args=(order._id,)).start()
        return Response({'detail': 'Payment verified, dispensing product...', 'orderId': order._id})

    except Order.DoesNotExist:
        return Response({'detail': 'Order not found'}, status=404)

# ----------------------
# Optional: Pay Order Directly
# ----------------------
@api_view(['POST'])
def pay_order(request, pk):
    try:
        order = Order.objects.get(_id=pk)
        order.isPaid = True
        order.paidAt = timezone.now()
        order.save()
        return Response({"detail": "Order marked as paid"})
    except Order.DoesNotExist:
        return Response({"detail": "Order not found"}, status=404)

# ----------------------
# Check Order Status
# ---------------------
@api_view(['GET'])
def order_status(request, pk):
    try:
        order = Order.objects.get(_id=pk)
        # Return status and optional message
        return Response({
            'status': order.status,
            'message': {
                'PENDING': 'Waiting for payment',
                'DISPENSING': 'Dispensing your items...',
                'DISPENSED': 'Dispense successful!',
                'FAILED': 'Dispense failed!',
            }.get(order.status, '')
        })
    except Order.DoesNotExist:
        return Response({'status': 'NOT_FOUND', 'message': 'Order not found'}, status=404)