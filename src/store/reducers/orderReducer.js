const initialState = {
  order: {},
  orderList: null,
  pagination: {},
};
const orderReducer = (state = initialState, action) => {
  switch (action.type) {
    case "STORE_ORDER_SUMMARY":
      return {
        ...state,
        order: {
          cart: action.payload.cart,
          shippingAddress: action.payload.shippingAddress,
          billingAddress: action.payload.billingAddress,
        },
      };
    case "STORE_ORDER_HISTORY":
      return {
        ...state,
        orderList: action.payload,
        pagination: {
          ...state.pagination,
          totalElements: action.totalElements,
          totalPages: action.totalPages,
          lastPage: action.lastPage,
          pageNumber: action.pageNumber,
          pageSize: action.pageSize,
        },
      };
    case "UPDATE_REVIEW_STATUS":
      return {
        ...state,
        orderList: action.payload,
      };
    default:
      return state;
  }
};

export default orderReducer;
