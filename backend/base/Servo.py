# Servo.py
import time
import threading

# ==============================
# Safe Import for Raspberry Pi
# ==============================
try:
    import RPi.GPIO as GPIO
    PI_AVAILABLE = True
except ImportError:
    PI_AVAILABLE = False

# ==============================
# Configuration
# ==============================
SERVO_FREQUENCY = 50        # Standard servo frequency
SERVO_ROTATE_DUTY = 7.5     # Dispense position
SERVO_HOME_DUTY = 2.5       # Home position
ROTATE_TIME = 1.2           # Time to rotate forward
RETURN_TIME = 1.0           # Time to return
DROP_TIMEOUT = 5            # Seconds to wait for drop detection
MAX_RETRY = 2               # Retry if drop not detected

lock = threading.Lock()

# ==============================
# GPIO Setup (Only on Pi)
# ==============================
if PI_AVAILABLE:
    GPIO.setmode(GPIO.BCM)
    GPIO.setwarnings(False)

# ==============================
# Drop Sensor Detection
# ==============================
def wait_for_drop(sensor_pin):
    """
    Waits for drop sensor trigger.
    Returns True if product detected, False if timeout.
    """
    if not PI_AVAILABLE:
        print("[SIMULATION] Drop detected")
        return True

    GPIO.setup(sensor_pin, GPIO.IN)
    start = time.time()
    while time.time() - start < DROP_TIMEOUT:
        if GPIO.input(sensor_pin) == 0:  # IR beam broken
            print("Product detected by sensor")
            return True
        time.sleep(0.1)
    print("Drop sensor timeout")
    return False

# ==============================
# Servo Control
# ==============================
def run_servo(pin, sensor_pin=None):
    """
    Rotates servo once. Returns True if drop detected.
    """
    with lock:
        for attempt in range(MAX_RETRY):
            print(f"Attempt {attempt+1} for servo on GPIO {pin}")
            
            if not PI_AVAILABLE:
                print(f"[SIMULATION] Rotating servo on GPIO {pin}")
                time.sleep(2)
            else:
                GPIO.setup(pin, GPIO.OUT)
                pwm = GPIO.PWM(pin, SERVO_FREQUENCY)
                pwm.start(0)
                pwm.ChangeDutyCycle(SERVO_ROTATE_DUTY)
                time.sleep(ROTATE_TIME)
                pwm.ChangeDutyCycle(SERVO_HOME_DUTY)
                time.sleep(RETURN_TIME)
                pwm.stop()

            if sensor_pin is None or wait_for_drop(sensor_pin):
                return True

        print("Servo failed after retries")
        return False

# ==============================
# Run Multiple Items
# ==============================
def run_multiple_servo(items):
    """
    items: queryset of OrderItem
    Each item has qty and product.servo_pin
    """
    for item in items:
        print(f"Dispensing {item.name} x{item.qty}")
        for i in range(item.qty):
            print(f"Dispensing item {i+1}/{item.qty}")
            success = run_servo(pin=item.product.servo_pin, sensor_pin=getattr(item.product, 'sensor_pin', None))
            if success:
                print(f"{item.name} item {i+1} dispensed successfully")
            else:
                print(f"{item.name} item {i+1} FAILED to dispense")

# ==============================
# Threaded Dispense Helper
# ==============================
def dispense_order_thread(order_model, order_id, total_qty):
    """
    Call this function in a thread after payment.
    Updates order status in DB.
    """
    from .models import Order  # import here to avoid circular imports
    order = Order.objects.get(_id=order_id)

    success = run_multiple_servo(total_qty)

    if success:
        order.status = 'DISPENSED'
    else:
        order.status = 'FAILED'

    order.save()
    print(f"Order {order_id} status updated to {order.status}")