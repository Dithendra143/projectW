import React from "react";
import { Navbar, Nav, Container } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";

function Header() {
  const cartItems = useSelector((state) => state.cart?.cartItems || []);

  return (
    <header>
      <Navbar bg="dark" variant="dark" expand="lg">
        <Container>
          {/* Brand */}
          <Navbar.Brand as={Link} to="/">
            ProShop
          </Navbar.Brand>

          {/* Cart Icon */}
          <Nav className="ms-auto">
            <Nav.Link as={Link} to="/cart">
              <i className="fas fa-shopping-cart"></i>
              {cartItems.length > 0 && (
                <span> ({cartItems.reduce((acc, item) => acc + item.qty, 0)})</span>
              )}
            </Nav.Link>
          </Nav>
        </Container>
      </Navbar>
    </header>
  );
}

export default Header;
