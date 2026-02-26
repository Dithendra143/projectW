// HomeScreen.js
import React, { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Row, Col } from 'react-bootstrap'
import Product from '../Components/Product'
import Loader from '../Components/Loader'
import Message from '../Components/Message'
import { listProducts } from '../Actions/ProductActions'

function HomeScreen() {
  const dispatch = useDispatch()

  // Get product list from Redux state
  const productList = useSelector((state) => state.productList)
  const { loading, error, products } = productList

  // Fetch products on component mount
  useEffect(() => {
    dispatch(listProducts())
  }, [dispatch])

  return (
    <div>
      <h1>Latest Products</h1>

      {loading ? (
        <Loader />
      ) : error ? (
        <Message variant="danger">{error}</Message>
      ) : products && products.length > 0 ? (
        <Row>
          {products.map((product, index) => {
            // Log missing _id for debugging
            if (!product._id) console.warn('Missing _id for product:', product)

            // Use _id if available, fallback to index
            const key = product._id || index

            return (
              <Col key={key} sm={12} md={6} lg={4} xl={3}>
                <Product product={product} />
              </Col>
            )
          })}
        </Row>
      ) : (
        <Message variant="info">No products available</Message>
      )}
    </div>
  )
}

export default HomeScreen
