import { createStore, combineReducers, applyMiddleware, compose } from 'redux';
import {thunk} from 'redux-thunk'; // Correct import for thunk
import { composeWithDevTools } from 'redux-devtools-extension'; // Ensure correct import of composeWithDevTools

import { 
    productListReducer,
    productCreateReducer,
    productDeleteReducer,
    productTopRatedReducer,
    productReviewCreateReducer,
    productUpdateReducer,
    productDetailsReducer 
} from './Reducers/ProductReducer';

import { cartReducer } from './Reducers/CartReducer';



// Combine all reducers
const reducer = combineReducers({
    productList: productListReducer,
    productDetails: productDetailsReducer,
    productDelete: productDeleteReducer,
    productCreate: productCreateReducer,
    productUpdate: productUpdateReducer,
    productReviewCreate: productReviewCreateReducer,
    productTopRated: productTopRatedReducer,
    cart: cartReducer,   // 🔥🔥🔥 ADD THIS


});

const initialState = {
};


// Define middleware
const middleware = [thunk];

// Use compose as fallback if composeWithDevTools is not available
const composeEnhancers =
    typeof window !== 'undefined' && window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__ || compose;

const store = createStore(
    reducer,
    initialState,
    composeWithDevTools(applyMiddleware(...middleware))
);

export default store;
