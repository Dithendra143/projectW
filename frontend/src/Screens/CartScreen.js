import React, { useEffect, useState } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Row, Col, ListGroup, Image, Form, Button, Card } from 'react-bootstrap';
import axios from 'axios';
import Message from '../Components/Message';
import { addToCart, removeFromCart, clearCart } from '../Actions/CartActions';

function CartScreen() {
  const { id: productId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const qty = location.search ? Number(new URLSearchParams(location.search).get('qty')) : 1;

  const dispatch = useDispatch();

  const cart = useSelector((state) => state.cart || { cartItems: [] });
  const { cartItems } = cart;

  const [dispenseStatus, setDispenseStatus] = useState('');
  const [isDispensing, setIsDispensing] = useState(false);

  useEffect(() => {
    if (productId) {
      dispatch(addToCart(productId, qty));
    }
  }, [dispatch, productId, qty]);

  const removeFromCartHandler = (id) => {
    dispatch(removeFromCart(id));
  };

  const payHandler = async () => {
    if (cartItems.length === 0) return;

    const orderData = {
      items: cartItems.map((item) => ({
        product: item.product,
        qty: item.qty,
      })),
      totalPrice: cartItems.reduce((acc, item) => acc + Number(item.price) * item.qty, 0),
      paymentMethod: 'Razorpay',
    };

    try {
      const { data } = await axios.post('http://localhost:8000/api/create-order/', orderData);

      const options = {
        key: data.razorpayKey,
        amount: orderData.totalPrice * 100, // in paise
        currency: 'INR',
        name: 'Vending Machine',
        description: 'Purchase',
        order_id: data.razorpayOrderId,
        handler: async function (response) {
          try {
            // Verify payment
            await axios.post('http://localhost:8000/api/verify-payment/', {
              razorpay_order_id: data.razorpayOrderId,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });

            setDispenseStatus('Payment Verified ✅ Dispensing...');
            setIsDispensing(true);

            // Start polling backend for dispense status
            const interval = setInterval(async () => {
              try {
                const { data: statusData } = await axios.get(
                  `http://localhost:8000/api/orders/${data.orderId}/status/`
                );

                if (statusData.status === 'DISPENSED') {
                  setDispenseStatus('Product Dispensed ✅');
                  clearInterval(interval);
                  setIsDispensing(false);
                  dispatch(clearCart());
                }

                if (statusData.status === 'FAILED') {
                  setDispenseStatus('Dispense Failed ❌');
                  clearInterval(interval);
                  setIsDispensing(false);
                }
              } catch (err) {
                console.error('Status check failed', err);
              }
            }, 2000);
          } catch (err) {
            console.error('Payment verification failed', err);
            setDispenseStatus('Payment succeeded, but verification failed ❌');
          }
        },
        prefill: { name: 'Customer', email: 'customer@example.com', contact: '9999999999' },
        theme: { color: '#3399cc' },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      console.error('Order creation failed', err);
      setDispenseStatus('Payment failed ❌');
    }
  };

  // Redirect to home after dispense/payment complete
  useEffect(() => {
    if (
      dispenseStatus === 'Product Dispensed ✅' ||
      dispenseStatus === 'Dispense Failed ❌' ||
      dispenseStatus === 'Payment succeeded, but verification failed ❌' ||
      dispenseStatus === 'Payment failed ❌'
    ) {
      const timer = setTimeout(() => {
        navigate('/');
      }, 4000); // redirect after 4 seconds
      return () => clearTimeout(timer);
    }
  }, [dispenseStatus, navigate]);

  return (
    <Row>
      <Col md={8}>
        <h1>Shopping Cart</h1>
        {cartItems.length === 0 ? (
          <Message variant="info">Your cart is empty</Message>
        ) : (
          <ListGroup variant="flush">
            {cartItems.map((item) => (
              <ListGroup.Item key={item.product}>
                <Row className="align-items-center">
                  <Col md={2}>
                    <Image src={item.image} alt={item.name} fluid rounded />
                  </Col>
                  <Col md={4}>{item.name}</Col>
                  <Col md={2}>₹{Number(item.price).toFixed(2)}</Col>
                  <Col md={2}>
                    <Form.Control
                      as="select"
                      value={item.qty}
                      onChange={(e) =>
                        dispatch(addToCart(item.product, Number(e.target.value)))
                      }
                    >
                      {[...Array(item.countInStock).keys()].map((x) => (
                        <option key={x + 1} value={x + 1}>
                          {x + 1}
                        </option>
                      ))}
                    </Form.Control>
                  </Col>
                  <Col md={2}>
                    <Button
                      type="button"
                      variant="danger"
                      onClick={() => removeFromCartHandler(item.product)}
                    >
                      Remove
                    </Button>
                  </Col>
                </Row>
              </ListGroup.Item>
            ))}
          </ListGroup>
        )}
      </Col>

      <Col md={4}>
        <Card>
          <ListGroup variant="flush">
            <ListGroup.Item>
              <h2>
                Total ({cartItems.reduce((acc, item) => acc + item.qty, 0)}) items
              </h2>
              <h3>
                ₹
                {cartItems
                  .reduce((acc, item) => acc + Number(item.price) * item.qty, 0)
                  .toFixed(2)}
              </h3>
            </ListGroup.Item>

            {dispenseStatus && (
              <ListGroup.Item>
                <Message variant="info">{dispenseStatus}</Message>
              </ListGroup.Item>
            )}

            <ListGroup.Item>
              <Button
                type="button"
                className="btn-block"
                disabled={cartItems.length === 0 || isDispensing}
                onClick={payHandler}
              >
                Pay & Dispense
              </Button>
            </ListGroup.Item>
          </ListGroup>
        </Card>
      </Col>

      {/* Full-page overlay loader */}
      {isDispensing && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            color: '#fff',
            fontSize: '1.5rem',
            flexDirection: 'column',
          }}
        >
          <div className="spinner-border text-light" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <div style={{ marginTop: '1rem' }}>{dispenseStatus}</div>
        </div>
      )}
    </Row>
  );
}

export default CartScreen;