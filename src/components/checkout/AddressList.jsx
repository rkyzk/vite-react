import { useSelector, useDispatch } from "react-redux";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AddressForm from "./AddressForm";
import { changeSelectedAddr, saveNewAddresses, deleteDuplicateAddressError } from "../../store/actions";
import styles from "../../styles/AddressList.module.css";
import Box from "@mui/material/Box";
import { toast } from "react-hot-toast";

const AddressList = () => {
  const { sAddressList, bAddressList, selectedSAddrId, selectedBAddrId,
    sDuplicateAddrErrs, bDuplicateAddrErrs } = useSelector((state) => state.auth);
  const [billAddrCheck, setBillAddrCheck] = useState(true);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const handleSelectAddress = (e, isSAddr) => {
    dispatch(deleteDuplicateAddressError(isSAddr));
    dispatch(changeSelectedAddr(isSAddr, Number(e.target.value)));
  };

  const handleSaveAddressData = async() => {
    let result = true;
    if (selectedSAddrId === 0 || selectedBAddrId === -1) {
      console.log("addres list 24");
      result = await dispatch(saveNewAddresses(toast));
    }
    console.log(result);
    if (result) navigate("/checkout"); 
  }

  return (
    <div className="w-full px-2 md:px-0">
      <div className="mt-2 shipping-address">
        <h2
          style={{
            fontSize: "1.1rem",
            fontWeight: "800",
            fontFamily: "serif",
          }}
        >
          Shipping Address
        </h2>
        {(!sAddressList || sAddressList.length == 0) && <AddressForm isSAddr />}
        {sAddressList?.map((address) => {
          return (
            <Box
              sx={{ display: "flex" }}
              key={address.addressId}
              className="bg-white border border-neutral-600 w-[350px] mt-1 flex gap-x-2 p-2"
            >
              <label htmlFor={`selected-addr` + address.addressId}>
                <input
                  type="radio"
                  id={`selected-addr` + address.addressId}
                  name={`selected-addr` + address.addressId}
                  value={address.addressId}
                  checked={address.addressId === selectedSAddrId}
                  onChange={(e) => handleSelectAddress(e, true)}
                  className="mx-1 mt-2"
                />
              </label>
              <AddressForm address={address} isSAddr />
            </Box>
          );
        })}
        {sAddressList?.length > 0 && (
          <div className="mt-1 ml-2">
            <label htmlFor="selected-addr0">
              <input
                type="radio"
                id="selected-addr0"
                name="selected-addr0"
                value="0"
                checked={selectedSAddrId === 0}
                onChange={(e) => handleSelectAddress(e, true)}
                className="m-1"
              />
              <span>Ship to another address</span>
            </label>
            {sAddressList && selectedSAddrId === 0 && <AddressForm isSAddr />}
          </div>
        )}
        {sDuplicateAddrErrs &&
        (<span className="text-sm font-semibold text-red-600 mt-0">
              The given address is already registered.
            </span>)}
      </div>
      <div className="mt-4 billing-address flex-col">
        <h2
          style={{
            fontSize: "1.1rem",
            fontWeight: "800",
            fontFamily: "serif",
          }}
        >
          Billing Address
        </h2>
        <div className="-mt-1">
          <label htmlFor="selected-b-addr0">
            <input
              type="radio"
              id="selected-b-addr0"
              name="selected-b-addr0"
              value="0"
              checked={selectedBAddrId === 0}
              onChange={(e) => handleSelectAddress(e, false)}
            />
          </label>
          <span className="mx-1">Same as shipping address</span>
        </div>
        {bAddressList?.map((address) => {
          return (
            <Box
              sx={{ display: "flex" }}
              key={address.addressId}
              className="bg-white border border-neutral-600 w-[350px] mt-1 flex gap-x-2 p-2"
            >
              <label htmlFor={`selected-b-addr` + address?.addressId}>
                <input
                  type="radio"
                  id={`selected-b-addr` + address.addressId}
                  name={`selected-b-addr` + address.addressId}
                  value={address.addressId}
                  checked={address.addressId === selectedBAddrId}
                  onChange={(e) => handleSelectAddress(e, false)}
                  className="mx-1 mt-2"
                />
              </label>
              <AddressForm address={address} />
            </Box>
          );
        })}
        <label htmlFor="selected-b-addr-1" className="mt-1">
          <input
            type="radio"
            id="selected-b-addr-1"
            name="selected-b-addr-1"
            value="-1"
            checked={selectedBAddrId === -1}
            onChange={(e) => handleSelectAddress(e, false)}
          />
          <span className="mx-1">Send the bill to another address</span>
        </label>
        {bDuplicateAddrErrs && (
          <div>
            <span className="text-sm font-semibold text-red-600 mt-0">
              The given address is already registered.
            </span>
          </div>
        )}
        {selectedBAddrId === -1 && <AddressForm />}
      </div>
      <div className="mt-1">
        <button
          className={`${styles.Btns} mt-1 py-1 px-2 text-white hover:opacity-60`}
          onClick={() => handleSaveAddressData()}
        >
          Enter Payment Information
        </button>
      </div>
    </div>
  );
};

export default AddressList;
