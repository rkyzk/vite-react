import api from "../../api/axiosDefaults";
import customAxios from "../../api/customAxios";
import { sendRefreshJwt } from "../utils/utils";
import { validateAddress, updateAddressList, trimAddressFields, checkForDuplicateAddress } from "../utils/addressUtils";

/** 商品データを取得 */
export const fetchProducts = (queryString) => async (dispatch, getState) => {
  dispatch({
    type: "CLEAR_PRODUCTS",
  });
  dispatch({
    type: "IS_FETCHING",
  });
  try {
    const { data } = await api.get(`/public/products${queryString}`);
    console.log("fetching prod");
    dispatch({
      type: "FETCH_PRODUCTS",
      payload: data.content,
      lastPage: data.lastPage,
      pageNumber: data.pageNumber,
      pageSize: data.pageSize,
      totalElements: data.totalElements,
      totalPages: data.totalPages,
    });
  } catch (error) {
    if (error.status === 404) {
      dispatch({
        type: "IS_ERROR",
        payload: {
          errorMessage:
            error?.response?.data?.message || "No matching products found.",
          page: "products",
        },
      });
    } else {
      dispatch({
        type: "IS_ERROR",
        payload: {
          errorMessage:
            error?.response?.data?.message ||
            "There was an error.  Unable to fetch products data.",
          page: "products",
        },
      });
    }
    return;
  }
  dispatch({
    type: "IS_SUCCESS",
  });
  localStorage.setItem("products", JSON.stringify(getState().products));
};

/** カテゴリーを取得 */
export const fetchCategories = () => async (dispatch) => {
  try {
    const { data } = await api.get(`/public/categories`);
    dispatch({
      type: "FETCH_CATEGORIES",
      payload: data.content,
      pageNumber: data.pageNumber,
      pageSize: data.pageSize,
      totalElements: data.totalElements,
      totalPages: data.totalPages,
      lastPage: data.lastPage,
    });
    dispatch({ type: "IS_SUCCESS" });
  } catch (error) {
    console.log(error?.response?.data);
    dispatch({
      type: "IS_ERROR",
      payload:
        error?.response?.data?.message ||
        "There was an error. Failed to fetch category data.",
      page: "Filter",
    });
  }
};

/* お勧め商品を取得（未使用） */
export const fetchFeaturedProducts = () => async (dispatch, getState) => {
  try {
    dispatch({
      type: "IS_FETCHING",
    });
    const { data } = await api.get(`/public/products/featured`);
    dispatch({
      type: "FETCH_FEATURED_PRODUCTS",
      payload: data,
    });
    dispatch({
      type: "IS_SUCCESS",
    });
    localStorage.setItem("products", JSON.stringify(getState().products));
  } catch (error) {
    dispatch({
      type: "IS_ERROR",
      payload:
        error?.response?.data?.message ||
        "There was an error. Failed to fetch featured products.",
    });
  }
};

/** get product detail */
export const fetchProductDetail = (id) => async (dispatch, getState) => {
  try {
    dispatch({
      type: "IS_FETCHING",
    });
    let { productDetails } = getState().products;
    let newProdDetails = productDetails ? { ...productDetails } : {};
    if (
      Object.keys(newProdDetails).length === 0 ||
      !Object.hasOwn(productDetails, id)
    ) {
      const { data } = await api.get(`/public/product/detail/${id}`);
      newProdDetails[id] = data;
      dispatch({
        type: "STORE_PRODUCT_DETAIL",
        payload: newProdDetails,
      });
    }
    dispatch({
      type: "IS_SUCCESS",
    });
    localStorage.setItem("products", JSON.stringify(getState().products));
  } catch (error) {
    dispatch({
      type: "IS_ERROR",
      payload:
        error?.response?.data?.message ||
        "There was an error. Failed to fetch products details.",
    });
  }
};

/** カートの商品の数量を更新 (qty: 追加する個数) */
export const updateCartAddQty = (id, qty, toast) => (dispatch, getState) => {
  const { products } = getState().products;
  const { cart } = getState().carts;
  let productData = products.find((item) => item.id === id);
  let item = cart.find((item) => item.id === id);
  let newQty = item ? item.purchaseQty + qty : qty;
  const isQuantityInStock = newQty <= productData.quantity;
  if (isQuantityInStock) {
    dispatch({
      type: "UPDATE_CART",
      payload: {
        ...productData,
        purchaseQty: newQty,
        quantity: productData.quantity - qty,
      },
    });
    toast.success("Item has been added to your cart.");
    localStorage.setItem("cartItems", JSON.stringify(getState().carts.cart));
  }
};

/**
 * カート内の特定商品の数量を更新
 * qty: 総数（追加する個数でなく）
 */
export const updateCart = (id, qty, toast) => (dispatch, getState) => {
  const { cart } = getState().carts;
  let cartItemData = cart?.find((item) => item.id === id);
  let isQuantityInStock;
  let oldPurchaseQty = cartItemData.purchaseQty;
  let qtyAdded = qty - oldPurchaseQty;
  if (cartItemData) {
    isQuantityInStock = qtyAdded <= cartItemData.quantity;
  } else {
    // normally impossible
  }
  if (isQuantityInStock) {
    dispatch({
      type: "UPDATE_CART",
      payload: {
        ...cartItemData,
        purchaseQty: qty,
        quantity: cartItemData.quantity - qtyAdded,
      },
    });
    toast.success("Product quantity in the card has been updated.");
    localStorage.setItem("cartItems", JSON.stringify(getState().carts.cart));
  }
};

/** カートから商品を削除 */
export const removeItemFromCart = (prodId) => (dispatch, getState) => {
  dispatch({
    type: "REMOVE_FROM_CART",
    payload: prodId,
  });
  localStorage.setItem("cartItems", JSON.stringify(getState().carts.cart));
};

/**
 * 注文する
 * 住所データを含まない。
 * （登録済みの住所が使われる）
 */
export const sendOrder = (data, toast) => async (dispatch, getState) => {
  const { cart } = getState().carts;
  const totalPrice = cart.reduce(
    (acc, curr) => acc + curr?.price * curr?.purchaseQty,
    0,
  );
  const items = cart.map((item) => {
    return { product: { ...item }, quantity: item.purchaseQty };
  });
  // get shipping and billing addresses
  let { selectedSAddrId, selectedBAddrId } = getState().auth;
  const sendData = {
    shippingAddressId: selectedSAddrId,
    billingAddressId: selectedBAddrId,
    cartDTO: {
      cartItems: items,
      totalPrice: totalPrice,
    },
    pgName: data.pgName,
    pgPaymentId: data.pgPaymentId,
    pgStatus: data.pgStatus,
    pgResponseMessage: data.pgResponseMessage,
  };
  while (true) {
    try {
      const response = await api.post(`/order`, sendData);
      if (response.data) {
        dispatch({ type: "STORE_ORDER_SUMMARY", payload: response.data });
        dispatch({ type: "CLEAR_CART" });
        dispatch({ type: "CLEAR_TEMP_BILLING_ADDRESS" });
        dispatch({ type: "CLEAR_TEMP_SHIPPING_ADDRESS" });
        dispatch({ type: "SET_ADDR_CHECKED_FALSE" });
        dispatch({ type: "CLEAR_SELECTED_ADDRESS" });
        dispatch({ type: "REMOVE_CLIENT_SECRET" });
      }
      localStorage.setItem("cart", null);
      localStorage.setItem("auth", JSON.stringify(getState().auth));
    } catch (error) {
      // If JWT has expired, set commandIdx = 1 so a request will be sent
      // to regenerate JWT.
      if (error.status === 420) {
        // If JWT has expired (status code = 420), request to refresh JWT,
        let result = await sendRefreshJwt(
          toast,
          "/order-confirm",
          dispatch,
          getState,
        );
        if (result) {
          continue; // if JWT was refreshed, send order again.
        } else {
          break; // If refresh token has expired, exit the loop.
        }
      } else {
        dispatch({
          type: "IS_ERROR",
          payload: {
            errorMessage: "There was an error. Please try again.",
            page: "order-confirmation",
          },
        });
        break;
      }
    }
  }
};

/** Send request to place order (including new address data) */
export const sendOrderWithNewAddresses =
  (data, toast) => async (dispatch, getState) => {
    const id = getState().auth.user.id;
    const cart = getState().carts.cart;
    const totalPrice = cart.reduce(
      (acc, curr) => acc + curr?.price * curr?.purchaseQty,
      0,
    );
    const items = cart.map((item) => {
      return { product: { ...item }, quantity: item.purchaseQty };
    });
    const { tempSAddress, tempBAddress, selectedSAddrId, selectedBAddrId } =
      getState().auth;
    const address = {
      addressId: 0,
      fullname: "",
      defaultAddressFlg: false,
      shippingAddress: true,
      streetAddress1: "",
      streetAddress2: "",
      streetAddress3: "",
      city: "",
      prefecture: "",
      postalCode: "",
      saveAddr: true,
    };
    let sAddress = null;
    if (selectedSAddrId === 0) {
      let user = tempSAddress.saveAddr ? { userId: id } : null;
      sAddress = { ...tempSAddress, addressId: selectedSAddrId, user: user };
    }
    let bAddress = null;
    if (selectedBAddrId === -1) {
      let user = tempBAddress.saveAddr ? { userId: id } : null;
      bAddress = { ...tempBAddress, addressId: selectedBAddrId, user: user };
    }
    const sendData = {
      shippingAddressDTO:
        selectedSAddrId === 0
          ? sAddress
          : { ...address, addressId: selectedSAddrId },
      billingAddressDTO:
        selectedBAddrId === -1
          ? bAddress
          : { ...address, addressId: selectedBAddrId },
      cartDTO: {
        cartItems: items,
        totalPrice: totalPrice,
      },
      pgName: data.pgName,
      pgPaymentId: data.pgPaymentId,
      pgStatus: data.pgStatus,
      pgResponseMessage: data.pgResponseMessage,
    };
    while (true) {
      try {
        const response = await api.post(`/order/newaddresses`, sendData);
        if (response.data) {
          dispatch({ type: "STORE_ORDER_SUMMARY", payload: response.data });
          dispatch({ type: "CLEAR_CART" });
          dispatch({ type: "CLEAR_TEMP_BILLING_ADDRESS" });
          dispatch({ type: "CLEAR_TEMP_SHIPPING_ADDRESS" });
          dispatch({ type: "SET_ADDR_CHECKED_FALSE" });
          dispatch({ type: "REMOVE_CLIENT_SECRET" });
        }
        localStorage.setItem("cart", null);
        localStorage.setItem("auth", JSON.stringify(getState().auth));
        return true;
      } catch (error) {
        if (error.status === 420) {
          // If JWT has expired (status code = 420), request to refresh JWT,
          let result = await sendRefreshJwt(
            toast,
            "/order-confirm",
            dispatch,
            getState,
          );
          if (result) {
            continue; // if JWT was refreshed, send order again.
          } else {
            break; // If refresh token has expired, exit the loop.
          }
        } else {
          dispatch({
            type: "IS_ERROR",
            payload: {
              errorMessage: "There was an error. Please try again.",
              page: "order-confirmation",
            },
          });
          break;
        }
      }
    }
  };

/** Send Login request */
export const sendLoginRequest =
  (sendData, toast, setLoader) => async (dispatch, getState) => {
    setLoader(true);
    try {
      const { data } = await api.post(`/auth/signin`, sendData);
      setLoader(false);
      dispatch({ type: "LOGIN_USER", payload: data });
      dispatch({ type: "CLEAR_ERROR_MESSAGE" });
      dispatch({ type: "SET_FALSE" });
      localStorage.setItem("auth", JSON.stringify(getState().auth));
      toast.success("You've been logged in.");
      return true;
    } catch (error) {
      setLoader(false);
      if (error.response?.data?.message === "Bad credentials") {
        dispatch({
          type: "IS_ERROR",
          payload: {
            errorMessage: "Username or password is wrong",
            page: "login",
          },
        });
      } else {
        console.log(error.response?.data?.message);
        dispatch({
          type: "IS_ERROR",
          payload: {
            errorMessage: "There was an error.  Please try again.",
            page: "login",
          },
        });
      }
      return false;
    }
  };

export const clearAuthData = (destPath, navigate) => async (dispatch) => {
  dispatch({ type: "LOGOUT_USER" });
  localStorage.setItem("auth", null);
  if (destPath === "/checkout") {
    navigate("/cart");
  } else {
    navigate("/");
  }
};

/** Send logout request */
export const sendLogoutRequest =
  (navigate, toast) => async (dispatch, getState) => {
    const { user } = getState().auth;
    await api.post(`/auth/signout/${user.id}`);
    dispatch({ type: "LOGOUT_USER" });
    localStorage.setItem("auth", null);
    toast.success("You've been logged out.");
    dispatch({
      type: "CLEAR_ERROR_MESSAGE",
    });
    if (navigate) navigate(`/`);
  };

/** Send register request */
export const sendRegisterRequest =
  (sendData, toast, setLoader) => async (dispatch) => {
    setLoader(true);
    dispatch({
      type: "CLEAR_ERROR_MESSAGE",
    });
    let correctedSendData = {
      username: sendData.regUsername,
      email: sendData.regEmail,
      password: sendData.regPassword,
    };
    try {
      const { data } = await api.post("/auth/signup", correctedSendData);
      toast.success("Your account has been created.  Please log in.");
      return true;
    } catch (error) {
      let errorMessage = "";
      errorMessage =
        error?.response?.data?.message?.replaceAll('"', "") ||
        "There was an error.  Please try again.";
      dispatch({
        type: "IS_ERROR",
        payload: {
          errorMessage: errorMessage,
          page: "register",
        },
      });
      return false;
    }
  };

/** Get addresses of logged in user and store them in Redux. */
export const getUserAddress = () => async (dispatch, getState) => {
  try {
    const { data } = await api.get(`/user/addresses`);
    let sList = [];
    let bList = [];
    let selectedSId = 0;
    let selectedBId = 0;
    data?.map((address) => {
      if (address.shippingAddress) {
        // set the last updated address as selected address.
        if (selectedSId === 0) selectedSId = address.addressId;
        // if default address exists, set it as selected address.
        if (address.defaultAddressFlg) selectedSId = address.addressId;
        sList.push(address);
      } else {
        if (selectedBId === 0) selectedBId = address.addressId;
        if (address.defaultAddressFlg) selectedBId = address.addressId;
        bList.push(address);
      }
    });
    sList && dispatch({ type: "STORE_SADDRESSLIST", payload: sList });
    bList && dispatch({ type: "STORE_BADDRESSLIST", payload: bList });
    dispatch({
      type: "SET_SELECTED_SADDRESS",
      payload: selectedSId,
    });
    dispatch({
      type: "SET_SELECTED_BADDRESS",
      payload: selectedBId,
    });
    dispatch({ type: "INITIALIZE_BADDRESS_EQUALS_SADDRESS" });
    localStorage.setItem("auth", JSON.stringify(getState().auth));
  } catch (error) {
    console.log(error.response?.data?.message);
  }
};

/** Send request to updated address */
export const sendUpdateAddressReq = (address, toast) => async (dispatch, getState) => {
  let result = await validateAddress(address);
  if (!result) return false;
  let id = address.addressId;
  let data;
  try {
    // need to take care of JWT 
    const response = await api.put(`/addresses/${id}`, address);
    data = response.data;
  } catch (error) {
    console.log(error?.response?.data?.message);
    toast.error("There was an error.  Please try again.");
    return false;
  }
  // update selected address
  address.shippingAddress
    ? dispatch({ type: "SET_SELECTED_SADDRESS", payload: address.addressId })
    : dispatch({ type: "SET_SELECTED_BADDRESS", payload: address.addressId });
  // update tempAddress
  address.shippingAddress
    ? dispatch({ type: "STORE_TEMP_SHIPPING_ADDRESS", payload: data })
    : dispatch({ type: "STORE_TEMP_BILLING_ADDRESS", payload: data });
  // update address list
  let oldList = address.shippingAddress
    ? getState().auth.sAddressList
    : getState().auth.bAddressList;
  let storeListType = address.shippingAddress
      ? "STORE_SADDRESSLIST"
      : "STORE_BADDRESSLIST";
  if (oldList.length > 0) {
    let newList = [];
    newList = await updateAddressList(oldList, data);
    dispatch({ type: storeListType, payload: newList });
  } else {
    // if old list is empty
    dispatch({ type: storeListType, payload: [data] });
  }
  localStorage.setItem("auth", JSON.stringify(getState().auth));
  return true;
};

/** Get order history of the user */
export const fetchOrderHistory =
  (query, toast) => async (dispatch, getState) => {
    dispatch({
      type: "IS_ERROR",
      payload: {
        errorMessage: null,
        page: null,
      },
    });
    dispatch({ type: "IS_FETCHING" });
    //let path = query ? "/order-history" + query : "/order-history";
    while (true) {
      try {
        const { data } = await api.get(`/order-history${query}`);
        dispatch({
          type: "STORE_ORDER_HISTORY",
          payload: data.content,
          lastPage: data.lastPage,
          pageNumber: data.pageNumber,
          pageSize: data.pageSize,
          totalElements: data.totalElements,
          totalPages: data.totalPages,
        });
        localStorage.setItem("order", JSON.stringify(getState().order));
        break;
      } catch (error) {
        if (error.status === 401) {
          dispatch({
            type: "IS_ERROR",
            payload: {
              errorMessage:
                error?.response?.data?.message || "No order history found.",
              page: "order-history",
            },
          });
          break;
        } else if (error.status === 420) {
          let result = await sendRefreshJwt(
            toast,
            "/order-history",
            dispatch,
            getState,
          );
          if (result) {
            continue;
          } else {
            break;
          }
        } else {
          dispatch({
            type: "IS_ERROR",
            payload: {
              errorMessage:
                error?.response?.data?.message ||
                "There was an error. Failed to fetch order history.",
              page: "order-history",
            },
          });
          break;
        }
      }
    }
    dispatch({
      type: "IS_SUCCESS",
    });
  };

/** 
 * send request to save new addresses
 */
export const saveNewAddresses = (toast) => async (dispatch, getState) => {
  const {
    sAddressList,
    bAddressList,
    tempSAddress,
    tempBAddress,
    selectedSAddrId,
    selectedBAddrId,
    user,
  } = getState().auth;
  let sAddrBoo = true;
  let bAddrBoo = true;
  let addressList = [];
  if (selectedSAddrId === 0) {
    let trimmedAddress = await trimAddressFields(tempSAddress);
    // if the same address has been registered, set error.
    sAddrBoo = await checkForDuplicateAddress(trimmedAddress, dispatch, getState);
    if (sAddrBoo) {
      if (validateAddress(trimmedAddress, dispatch, getState)) {
        if (trimmedAddress.saveAddr) {
          // if "save this address" is checked, add user information
          let address = { ...trimmedAddress, user: { userId: user.id }, };
          addressList.push(address);
        } else {
          addressList.push(trimmedAddress);
        }
      } else {
        sAddrBoo = false;
      }
    }
  }
  if (selectedBAddrId === -1) {
    let trimmedAddress = await trimAddressFields(tempBAddress);
    // if the same address has been registered, set error.
    bAddrBoo = await checkForDuplicateAddress(trimmedAddress, dispatch, getState);
    if (bAddrBoo) {
      if (validateAddress(trimmedAddress, dispatch, getState)) {
        if (trimmedAddress.saveAddr) {
          // if "save this address" is checked, add user information
          let address = { ...trimmedAddress, user: { userId: user.id }, };
          addressList.push(address);
        } else {
          addressList.push(trimmedAddress);
        }
      }
    }
  }
  if (!sAddrBoo || !bAddrBoo) {
    return false;
  }
  let respAddrList;
  try {
    respAddrList = await api.post(`/addresses`, addressList);
  } catch (error) {
    console.log(error.response?.data?.message);
    toast.error("There was an error. Please try again.");
    return false;
  }
  // correct below
  let sAddressArray = [...sAddressList];
  let bAddressArray = [...bAddressList];
  for (let address of respAddrList.data) {
    if (address.shippingAddress) {
      if (sAddressList.length > 0) {
        sAddressArray = await updateAddressList(sAddressArray, address);
        console.log(sAddressArray);
      } else {
        sAddressArray = [address];
      }
      dispatch({ type: "SET_SELECTED_SADDRESS", payload: address.addressId });
      dispatch({ type: "STORE_SADDRESSLIST", payload: sAddressArray });
    } else {
      if (bAddressList.length > 0) {
        bAddressArray = await updateAddressList(bAddressArray, address);
      } else {
        bAddressArray = [address];
      }
      dispatch({ type: "SET_SELECTED_BADDRESS", payload: address.addressId });
      dispatch({ type: "STORE_BADDRESSLIST", payload: bAddressArray });
    }
  }
  dispatch({ type: "CLEAR_TEMP_SHIPPING_ADDRESS" });
  dispatch({ type: "CLEAR_TEMP_BILLING_ADDRESS" });
  localStorage.setItem("auth", JSON.stringify(getState().auth));
  return true;
}

export const clearFieldErrors = (addressField, isSAddr) => async (dispatch, getState) => {
  const { sAddrErrs, bAddrErrs } = getState().auth;
  const newErrors = isSAddr ? { ...sAddrErrs, [addressField]: false } : { ...bAddrErrs, [addressField]: false };
  const actionType = isSAddr ? "STORE_SADDRESS_ERRORS" : "STORE_BADDRESS_ERRORS";
  dispatch({ type: actionType, payload: newErrors, });
  localStorage.setItem("auth", JSON.stringify(getState().auth));
}

/** Store addresses in Redux. */
export const storeTempAddress = (address) => async (dispatch, getState) => {
  address.shippingAddress
    ? dispatch({ type: "STORE_TEMP_SHIPPING_ADDRESS", payload: address })
    : dispatch({ type: "STORE_TEMP_BILLING_ADDRESS", payload: address });
  localStorage.setItem("auth", JSON.stringify(getState().auth));
};

/**
 * Delete address
 */
export const deleteAddress =
  (sAddr, id, toast) => async (dispatch, getState) => {
    try {
      await api.delete(`/addresses/${Number(id)}`);
    } catch (error) {
      console.log(error.response?.data?.message);
    }
    const { sAddressList, bAddressList, selectedSAddrId, selectedBAddrId } =
      getState().auth;
    let newList = sAddr ? [...sAddressList] : [...bAddressList];
    newList = newList.filter((address) => {
      return address.addressId !== Number(id);
    });
    // if selected address has been deleted,
    // set the next address in the list as selected address
    if (sAddr && selectedSAddrId === Number(id)) {
      let newSelectedAddrId = newList.length > 0 ? newList[0].addressId : 0;
      dispatch({ type: "SET_SELECTED_SADDRESS", payload: newSelectedAddrId });
    }
    if (!sAddr && selectedBAddrId === Number(id)) {
      let newSelectedAddrId = newList.length > 0 ? newList[0].addressId : 0;
      dispatch({ type: "SET_SELECTED_BADDRESS", payload: newSelectedAddrId });
    }
    let type = sAddr ? "STORE_SADDRESSLIST" : "STORE_BADDRESSLIST";
    dispatch({ type: type, payload: newList });
    toast.success("The address was deleted.");
    localStorage.setItem("auth", JSON.stringify(getState().auth));
  };

export const clearAddressErrors = (sAddr) => async (dispatch, getState) => {
  sAddr
    ? dispatch({ type: "CLEAR_SADDRESS_ERRORS" })
    : dispatch({ type: "CLEAR_BADDRESS_ERRORS" });
  localStorage.setItem("auth", JSON.stringify(getState().auth));
};

export const changeSelectedAddr =
  (isSAddr, selectedAddrId) => async (dispatch, getState) => {
    if (isSAddr) {
      dispatch({ type: "SET_SELECTED_SADDRESS", payload: selectedAddrId });
      dispatch({ type: "CLEAR_SADDRESS_ERRORS" });
    } else {
      dispatch({ type: "SET_SELECTED_BADDRESS", payload: selectedAddrId });
      dispatch({ type: "CLEAR_BADDRESS_ERRORS" });
    }
    localStorage.setItem("auth", JSON.stringify(getState().auth));
  };

export const clearAddressData = () => async (dispatch, getState) => {
  dispatch({ type: "CLEAR_BADDRESS_ERRORS" });
  dispatch({ type: "CLEAR_SADDRESS_ERRORS" });
  dispatch({ type: "SET_ADDR_CHECKED_FALSE" });
  dispatch({ type: "CLEAR_TEMP_SHIPPING_ADDRESS" });
  dispatch({ type: "CLEAR_TEMP_BILLING_ADDRESS" });
  localStorage.setItem("auth", JSON.stringify(getState().auth));
};

export const clearClientSecret = () => async (dispatch, getState) => {
  dispatch({ type: "STORE_CLIENT_SECRET", payload: null });
  localStorage.setItem("auth", JSON.stringify(getState().auth));
};

/**
 * Request client secret and store it in Redux.
 */
export const createClientSecret = (toast) => async (dispatch, getState) => {
  const { cart } = getState().carts;
  const totalPrice = cart.reduce(
    (acc, curr) => acc + curr?.price * curr?.purchaseQty,
    0,
  );
  const sendData = {
    amount: Number(totalPrice),
    currency: "jpy",
  };
  while (true) {
    try {
      const { data } = await api.post(`/order/stripe-client-secret`, sendData);
      dispatch({ type: "STORE_CLIENT_SECRET", payload: data });
      localStorage.setItem("auth", JSON.stringify(getState().auth));
      break;
    } catch (error) {
      if (error.status === 420) {
        let result = await sendRefreshJwt(
          toast,
          "/checkout",
          dispatch,
          getState,
        );
        if (result) {
          continue;
        } else {
          break;
        }
      } else {
        dispatch({
          type: "IS_ERROR",
          payload: {
            errorMessage:
              error?.response?.data?.message ||
              "There was an error. Please access the page again later.",
            page: "checkout",
          },
        });
        break;
      }
    }
  }
};

/**
 * Insert reviews in DB
 */
export const postReview =
  (formData, orderId, toast) => async (dispatch, getState) => {
    const axiosForMultiPart = customAxios("multipart/form-data");
    while (true) {
      try {
        let { data } = await axiosForMultiPart.post(
          `/review/${orderId}`,
          formData,
        );
        // update review id for the order in redux
        // 'review submitted' will be displayed.)
        let { orderList } = getState().order;
        let newOrderList = orderList.map((order) => {
          // set the review id for the order
          if (order.orderId === orderId) {
            return { ...order, review: Number(data.message.split(": ")[1]) };
          } else {
            return order;
          }
        });
        dispatch({ type: "UPDATE_REVIEW_STATUS", payload: newOrderList });
        toast.success(
          `Your review for the order #${orderId} has been submitted.`,
        );
        return true;
      } catch (error) {
        if (error.status === 420) {
          let result = await sendRefreshJwt(
            toast,
            "/order-history",
            dispatch,
            getState,
          );
          if (result) {
            continue; // if JWT was refreshed, post the review again.
          } else {
            return false;
          }
        } else {
          toast.error("There was an error. Please try again.");
          return false;
        }
      }
    }
  };

/**
 * Get review entries.
 */
export const fetchReviews = () => async (dispatch, getState) => {
  try {
    let { data } = await api.get(`/public/reviews`);
    console.log(data);
    dispatch({
      type: "STORE_REVIEWS",
      payload: data,
    });
    localStorage.setItem("reviews", JSON.stringify(getState().reviews));
  } catch (error) {
    console.log(error);
  }
};

export const clearErrorMessage = () => async (dispatch) => {
  dispatch({ type: "CLEAR_ERROR_MESSAGE" });
};

export const setModalOpen = () => async (dispatch) => {
  dispatch({ type: "OPEN_MODAL" });
};

export const setModalLogin = () => async (dispatch) => {
  dispatch({ type: "LOGIN_ONLY" });
};

export const setModal = (loginOnly, path, error) => async (dispatch) => {
  dispatch({
    type: "SET_MODAL",
    payload: { loginOnly: loginOnly, destPath: path, error: error },
  });
};

export const closeModal = () => async (dispatch) => {
  dispatch({ type: "SET_FALSE" });
};

export const setCommandIdx = (idx) => async (dispatch) => {
  dispatch({ type: "SET_COMMAND_IDX", payload: idx });
};

export const deleteDuplicateAddressError = (isSAddr) => async (dispatch, getState) => {
  const { sDuplicateAddrErrs, bDuplicateAddrErrs } = getState().auth;
  if ( (isSAddr && sDuplicateAddrErrs) || (!isSAddr && bDuplicateAddrErrs) ) {
    let actionType = isSAddr ? "SET_SADDR_DUPLICATE_ERROR" : "SET_BADDR_DUPLICATE_ERROR";
    dispatch({ type: actionType, payload: false });
    localStorage.setItem("auth", JSON.stringify(getState().auth));
  }
}
