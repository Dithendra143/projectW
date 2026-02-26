import axios from 'axios'
import {
  CART_ADD_ITEM,
  CART_REMOVE_ITEM,
  CART_CLEAR_ITEMS,
  CART_SAVE_PAYMENT_METHOD,
} from '../Constants/CartConstants'

// =======================
// ADD ITEM TO CART
// =======================
export const addToCart = (id, qty) => async (dispatch, getState) => {
  const { data } = await axios.get(`/api/product/${id}`)

  dispatch({
    type: CART_ADD_ITEM,
    payload: {
      product: data._id,
      name: data.name,
      image: data.image,
      price: data.price,
      countInStock: data.countInStock,
      qty,
    },
  })

  // Save cart only
  localStorage.setItem(
    'cartItems',
    JSON.stringify(getState().cart.cartItems)
  )
}

// =======================
// REMOVE ITEM FROM CART
// =======================
export const removeFromCart = (id) => (dispatch, getState) => {
  dispatch({
    type: CART_REMOVE_ITEM,
    payload: id,
  })

  localStorage.setItem(
    'cartItems',
    JSON.stringify(getState().cart.cartItems)
  )
}

// =======================
// SAVE PAYMENT METHOD
// (No localStorage)
// =======================
export const savePaymentMethod = (method) => (dispatch) => {
  dispatch({
    type: CART_SAVE_PAYMENT_METHOD,
    payload: method,
  })
}

// =======================
// CLEAR CART (After Payment Success)
// =======================
export const clearCart = () => (dispatch) => {
  dispatch({
    type: CART_CLEAR_ITEMS,
  })

  localStorage.removeItem('cartItems')
}
