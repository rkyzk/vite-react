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
  const isQuantityInStock = newQty <= productData.stock;
  if (isQuantityInStock) {
    dispatch({
      type: "UPDATE_CART",
      payload: {
        ...productData,
        purchaseQty: newQty,
        stock: productData.stock - qty,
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
    isQuantityInStock = qtyAdded <= cartItemData.stock;
  } else {
    // normally impossible
  }
  if (isQuantityInStock) {
    dispatch({
      type: "UPDATE_CART",
      payload: {
        ...cartItemData,
        purchaseQty: qty,
        stock: cartItemData.quantity - qtyAdded,
      },
    });
    toast.success("Product quantity in the card has been updated.");
    localStorage.setItem("cartItems", JSON.stringify(getState().carts.cart));
  }
};

/** カートから商品を削除 update stock!!!! */
export const removeItemFromCart = (prodId) => (dispatch, getState) => {
  dispatch({
    type: "REMOVE_FROM_CART",
    payload: prodId,
  });
  localStorage.setItem("cartItems", JSON.stringify(getState().carts.cart));
};

/** Send request to place order */
export const sendOrder =
  (data, toast) => async (dispatch, getState) => {
    const cart = getState().carts.cart;
    const totalPrice = cart.reduce(
      (acc, curr) => acc + curr?.price * curr?.purchaseQty,
      0,
    );
    const items = cart.map((item) => {
      return { product: { ...item }, quantity: item.purchaseQty };
    });
    const { tempSAddress, tempBAddress, selectedSAddrId, selectedBAddrId,
      sAddressList, bAddressList
     } = getState().auth;

    // billing address
    let bAddr = null;
    if (tempBAddress) {
      // registered address is edited
      bAddr = {...tempBAddress};
    } else if (selectedBAddrId > 0) {
      // registered address is used
      bAddr = { addressId: selectedBAddrId, fullname: null, };
    }
    console.log("bAddr: ", bAddr);
    // If selectedBAddrId is 0, set bAddr stays null.
    const sendData = {
      shippingAddressDTO:
        tempSAddress !== null
          ? { ...tempSAddress }
          : { addressId: selectedSAddrId, fullname: null, },
      billingAddressDTO: bAddr,
      cartDTO: {
        cartItems: items,
        totalPrice: totalPrice,
      },
      pgName: data.pgName,
      pgPaymentId: data.pgPaymentId.id,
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
          dispatch({ type: "CLEAR_SADDRESS_ERRORS" });
          dispatch({ type: "CLEAR_BADDRESS_ERRORS" });
          dispatch({ type: "SET_ADDR_CHECKED_FALSE" });
          dispatch({ type: "REMOVE_CLIENT_SECRET" });
        }
        // save address data in Redux
        if (response.data.shippingAddress.saveAddr) {
          let sAddrList;
          if (sAddressList?.length > 0) {
            sAddrList = sAddressList.length < 5 ? [...sAddressList] : [...sAddressList].slice(0, 4);
            sAddrList = await updateAddressList(sAddrList, response.data.shippingAddress);
          } else {
            sAddrList = [response.data.shippingAddress];
          }
          dispatch({ type: "STORE_SADDRESSLIST", payload: sAddrList });
          dispatch({ type: "SET_SELECTED_SADDRESS", payload: response.data.shippingAddress.addressId });
        }  
        if (response.data.billingAddress?.saveAddr) {
          let bAddrList;
          if (bAddressList?.length > 0) {
            bAddrList = bAddressList.length < 5 ? [...bAddressList] : [...bAddressList].slice(0, 4);
            bAddrList = await updateAddressList(bAddrList, response.data.billingAddress);
          } else {
            bAddrList = [response.data.billingAddress];
          }
          dispatch({ type: "STORE_BADDRESSLIST", payload: bAddrList });
          dispatch({ type: "SET_SELECTED_BADDRESS", payload: response.data.billingAddress.addressId });
        }
        localStorage.setItem("carts", JSON.stringify(getState().carts));
        localStorage.setItem("auth", JSON.stringify(getState().auth));
        break;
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
    if (navigate) await navigate(`/`);
    await dispatch({ type: "LOGOUT_USER" });
    localStorage.setItem("auth", null);
    dispatch({
      type: "CLEAR_ERROR_MESSAGE",
    });  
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
export const getUserAddressList = () => async (dispatch, getState) => {
  try {
    const { data } = await api.get(`/user/addresses`);
    let sList = [];
    let bList = [];  
    data?.map((address) => {
      if (address.shippingAddr) {
        sList.push({...address, saveAddr: true});
      } else {
        bList.push({...address, saveAddr: true});
      }
    });
    if (sList.length > 0) {
      dispatch({ type: "STORE_SADDRESSLIST", payload: sList });
      dispatch({ type: "SET_SELECTED_SADDRESS", payload: sList[0].addressId });
    } else {
      dispatch({ type: "SET_SELECTED_SADDRESS", payload: 0 });
    }
    if (bList.length > 0) {
      dispatch({ type: "STORE_BADDRESSLIST", payload: bList });
      dispatch({ type: "SET_SELECTED_BADDRESS", payload: bList[0].addressId });
    } else {
      dispatch({ type: "SET_SELECTED_BADDRESS", payload: 0 });
    }
    localStorage.setItem("auth", JSON.stringify(getState().auth));
  } catch (error) {
    console.log(error.response?.data?.message);
  }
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
 * validate Address
 */
export const validateAddressData = (isSAddr, address) => async (dispatch, getState) => {
  let addrBoo;
  const type = isSAddr ? "STORE_TEMP_SHIPPING_ADDRESS" : "STORE_TEMP_BILLING_ADDRESS";
  const trimmedAddress = await trimAddressFields(address);
  dispatch({ type: type, payload: trimmedAddress }); 
  // if the same address has been registered, set error and select the address.
  addrBoo = await checkForDuplicateAddress(trimmedAddress, dispatch, getState);
  addrBoo = await validateAddress(trimmedAddress, dispatch, getState);
  return addrBoo;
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
  address.shippingAddr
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
      await api.put(`/addresses/delete/${id}`);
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
    let type = sAddr ? "SET_SELECTED_SADDRESS" : "SET_SELECTED_BADDRESS";
    let selectedAddrId = sAddr ? selectedSAddrId : selectedBAddrId;
    if (selectedAddrId === Number(id)) {
      let newSelectedAddrId = newList.length > 0 ? newList[0].addressId : 0;
      dispatch({ type: type, payload: newSelectedAddrId });
    }
    let storeAddrType = sAddr ? "STORE_SADDRESSLIST" : "STORE_BADDRESSLIST";
    dispatch({ type: storeAddrType, payload: newList });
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
      if (selectedAddrId === 0) {
        dispatch({ type: "SET_EDITED_S_ADDR_ID", payload: selectedAddrId });
      } else {
        dispatch({ type: "SET_EDITED_S_ADDR_ID", payload: null });
      }
    } else {
      dispatch({ type: "SET_SELECTED_BADDRESS", payload: selectedAddrId });
      dispatch({ type: "CLEAR_BADDRESS_ERRORS" });
      if (selectedAddrId === -1) {
        dispatch({ type: "SET_EDITED_B_ADDR_ID", payload: selectedAddrId });
      } else {
        dispatch({ type: "SET_EDITED_B_ADDR_ID", payload: null });
      }
    }
    localStorage.setItem("auth", JSON.stringify(getState().auth));
  };

export const setEditedAddrId =
  (isSAddr, editedAddrId) => async (dispatch, getState) => {
  if (isSAddr) {
    dispatch({ type: "SET_EDITED_S_ADDR_ID", payload: editedAddrId });
    dispatch({ type: "SET_SELECTED_SADDRESS", payload: editedAddrId });
    dispatch({ type: "CLEAR_SADDRESS_ERRORS" });
  } else {
    dispatch({ type: "SET_EDITED_B_ADDR_ID", payload: editedAddrId });
    dispatch({ type: "SET_SELECTED_BADDRESS", payload: editedAddrId });
    dispatch({ type: "CLEAR_BADDRESS_ERRORS" });
  }
  localStorage.setItem("auth", JSON.stringify(getState().auth));
}

export const cancelEditAddress =
  (isSAddr) => async (dispatch, getState) => {
  if (isSAddr) {
    dispatch({ type: "SET_EDITED_S_ADDR_ID", payload: null });
    dispatch({ type: "CLEAR_SADDRESS_ERRORS" });
  } else {
    dispatch({ type: "SET_EDITED_B_ADDR_ID", payload: null });
    dispatch({ type: "CLEAR_BADDRESS_ERRORS" });
  }
  localStorage.setItem("auth", JSON.stringify(getState().auth));
}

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

export const setModalContentAndOpen = (contentType, content, cancelBtnText) => (dispatch) => {
  dispatch({ type: "SET_CONTENT", payload: { type: contentType, content: content, cancelBtnText: cancelBtnText } });
  dispatch({ type: "OPEN_MODAL" });
}

export const setModalProceed = (proceed) => async (dispatch) => {
  dispatch({ type: "SET_PROCEED", payload: proceed, });
}

export const setNextEditedSAddrId = (addressId) => async (dispatch) => {
  dispatch({ type: "SET_NEXT_ED_SADDR_ID", payload: addressId, });
}

export const setNextEditedBAddrId = (addressId) => async (dispatch) => {
  dispatch({ type: "SET_NEXT_ED_BADDR_ID", payload: addressId, });
}

