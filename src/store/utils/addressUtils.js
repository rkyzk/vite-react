import api from "../../api/axiosDefaults";

/**
 * Validate address by size.
 * If the size doesn't match below, set errors.
 * fullname: 2-30
 * streetAddress2: 2-50
 * streetAddress3: 0-50
 * @param {*} address 
 * @param {*} dispatch 
 * @param {*} getState 
 * @return true: valid, false: invalid
 */
export const validateAddress = async (address, dispatch, getState) => {
  if (address.fullname.length < 2 ||
    address.fullname.length > 30 ||
    address.streetAddress2.length < 2 ||
    address.streetAddress2.length > 50 ||
    address.streetAddress3.length > 50
  ) {
    const newErrors = {
      fullname: address.fullname.length < 2 || address.fullname.length > 30,
      streetAddress2: address.streetAddress2.length < 2 || address.streetAddress2.length > 50,
      streetAddress3: address.streetAddress3.length > 50,
    }
    if (address.shippingAddress) {
      dispatch({ type: "STORE_SADDRESS_ERRORS", payload: newErrors, });
    } else {
      dispatch({ type: "STORE_BADDRESS_ERRORS", payload: newErrors, });
    }
    localStorage.setItem("auth", JSON.stringify(getState().auth));
    return false; 
  }
  return true;
}

export const checkForDuplicateAddress = async (address, dispatch, getState) => {
  const { sAddressList, bAddressList, selectedSAddrId, selectedBAddrId } = getState().auth;
  const addressList = address.shippingAddress ? [...sAddressList] : [...bAddressList];
  let input = {...address};
  delete input["addressId"];
  delete input["saveAddr"];
  delete input["defaultAddressFlg"];
  let addrData = {};
  addressList.map(addr => {
    addrData = {...addr};
    delete addrData["addressId"];
    delete addrData["defaultAddressFlg"];
    delete addrData["user"];
    delete addrData["updateDate"];
    if (JSON.stringify(addrData) === JSON.stringify(input)) {
      console.log("same address");
      if (address.shippingAddress) {
        dispatch({ type: "SET_SADDR_DUPLICATE_ERROR", payload: true, });
        dispatch({ type: "SET_SELECTED_SADDRESS", payload: addr.addressId });
        localStorage.setItem("auth", JSON.stringify(getState().auth));
      } else {
        dispatch({ type: "SET_BADDR_DUPLICATE_ERROR", payload: true, });
        dispatch({ type: "SET_SELECTED_BADDRESS", payload:  addr.addressId });
        localStorage.setItem("auth", JSON.stringify(getState().auth));
      }
      console.log("returning false");
      return false;
    }
  })
  return true;
}

export const trimAddressFields = (address) => {
  address = {
    ...address,
    fullname: address.fullname.replace(/^\s+|\s+$/g, ''),
    streetAddress2: address.streetAddress2.replace(/^\s+|\s+$/g, ''),
    streetAddress3: address.streetAddress3.replace(/^\s+|\s+$/g, ''),
  }
  return address;
}

export const updateAddressList = async (oldList, newAddress) => {
  console.log("78");
  let newList = [];
  if (oldList[0].defaultAddressFlg && !newAddress.defaultAddressFlg) {
    // If the fist address in old list is the default address,
    // and the new address is not default address, and 
    newList = [
      ...oldList.slice(0, 1),
      newAddress,
      ...oldList.slice(1)
    ];
  } else {
    newList = [...oldList];
    if (oldList[0].defaultAddressFlg) {
      // If the fist address in the old list is the default address,
      // set the default address flag to false.
      newList[0].defaultAddressFlg = false;
    }
    // Unshift address
    newList.unshift(newAddress);
    console.log(newList);
  }
  if (newList.length > 3) {
    // if there are more than 3 addresses in the list, remove the oldest (last) one.
    newList.pop();
    console.log(newList);
  }
  return newList;
}
