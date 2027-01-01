/**
 * Validate address by size.
 * If the size doesn't match below, set errors.
 * fullname: 2-30
 * streetAddressLine1: 2-50
 * streetAddressLine2: 0-50
 * @param {*} address 
 * @param {*} dispatch 
 * @param {*} getState 
 * @return true: valid, false: invalid
 */
export const validateAddress = async (address, dispatch, getState) => {
  const fullnameErr = !address.fullname || address.fullname.length < 2 || address.fullname.length > 30;
  const streetAddressLine1Err = !address.streetAddressLine1 || address.streetAddressLine1.length < 2 ||
    address.streetAddressLine1.length > 50;
  const streetAddressLine2Err =  address.streetAddressLine2?.length > 50;
  if (fullnameErr || streetAddressLine1Err || streetAddressLine2Err) {
    const newErrors = {
      fullname: fullnameErr,
      streetAddressLine1: streetAddressLine1Err,
      streetAddressLine2: streetAddressLine2Err,
    }
    if (address.shippingAddr) {
      dispatch({ type: "STORE_SADDRESS_ERRORS", payload: newErrors, });
    } else {
      dispatch({ type: "STORE_BADDRESS_ERRORS", payload: newErrors, });
    }
    localStorage.setItem("auth", JSON.stringify(getState().auth));
    return false; 
  } else {
    return true;
  }
}

export const checkForDuplicateAddress = async (address, dispatch, getState) => {
  const { sAddressList, bAddressList } = getState().auth;
  if (address.shippingAddr && (!sAddressList || sAddressList.length === 0)) return;
  if (!address.shippingAddr && (!bAddressList || bAddressList.length === 0)) return;
  const addressList = address?.shippingAddr ? [...sAddressList] : [...bAddressList];
  let input = {...address};
  delete input["addressId"];
  delete input["saveAddrFlg"];
  delete input["defaultAddressFlg"];
  let addrData = {};
  addressList.map(addr => {
    addrData = {...addr};
    delete addrData["addressId"];
    delete addrData["defaultAddressFlg"];
    delete addrData["updateDate"];
    if (JSON.stringify(addrData) === JSON.stringify(input)) {
      let duplErrType = address.shippingAddr ? "SET_SADDR_DUPLICATE_ERROR" : "SET_BADDR_DUPLICATE_ERROR";
      let selectedAddrType = address.shippingAddr ? "SET_SELECTED_SADDRESS" : "SET_SELECTED_BADDRESS";
      dispatch({ type: duplErrType, payload: true, });
      dispatch({ type: selectedAddrType, payload: addr.addressId });
      localStorage.setItem("auth", JSON.stringify(getState().auth));
      return false;
    }
  });
  return true;
}

export const trimAddressFields = (address) => {
  address = {
    ...address,
    fullname: address?.fullname?.replace(/^\s+|\s+$/g, ''),
    streetAddressLine1: address?.streetAddressLine1?.replace(/^\s+|\s+$/g, ''),
    streetAddressLine2: address?.streetAddressLine2?.replace(/^\s+|\s+$/g, ''),
  }
  return address;
}

export const updateAddressList = async (oldList, newAddress) => {
  let newList = await oldList.filter((address) => address.addressId !== newAddress.addressId);
  console.log("update address list");
  if (newList[0].defaultAddressFlg && !newAddress.defaultAddressFlg) {
    // If the fist address in old list is the default address,
    // and the new address is not default address
    newList = [
      ...newList.slice(0, 1),
      newAddress,
      ...newList.slice(1)
    ];
  } else {
    if (newList[0].defaultAddressFlg) {
      // If the fist address in the old list is the default address,
      // set the default address flag to false.
      newList = [ { ...newList[0], defaultAddressFlg: false, },
                ...newList.slice(1), newAddress];
    } else {
      // Unshift address
      newList.unshift(newAddress);
    }
  }
  if (newList.length > 5) {
    // if there are more than 5 addresses in the list, remove the oldest (last) one.
    newList.pop();
  }
  return newList;
}
