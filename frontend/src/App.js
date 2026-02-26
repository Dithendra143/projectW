import { Container } from 'react-bootstrap';
import Header from './Components/Header';
import Footer from './Components/Footer';
import HomeScreen from './Screens/HomeScreen';
import ProductScreen from './Screens/ProductScreen';
import CartScreen from './Screens/CartScreen';
import PaymentScreen from './Screens/PaymentScreen'; // Add this if using Razorpay
import { Routes, Route } from 'react-router-dom';
import DispensingPage from './Screens/DispensingPage';

function App() {
  return (
    <>
      <Header />
      <main className="py-3">
        <Container>
          <Routes>
            <Route path="/" element={<HomeScreen />} />
            <Route path="/product/:id" element={<ProductScreen />} />
            <Route path="/cart" element={<CartScreen />} />          {/* Cart without product */}
            <Route path="/cart/:id" element={<CartScreen />} />      {/* Cart with added product */}
            <Route path="/payment" element={<PaymentScreen />} />    {/* Payment screen */}
            <Route path="/dispense/:orderId" element={<DispensingPage />} />
          </Routes>
        </Container>
      </main>
      <Footer />
    </>
  );
}

export default App;
