import { useSelector, useDispatch } from "react-redux";
import { getAddress } from "jposta";
import { useState, useEffect } from "react";
import {
  deleteAddress,
  storeTempAddress,
  clearAddressErrors,
  clearFieldErrors,
  changeSelectedAddr,
  setEditedAddrId,
  setModalContentAndOpen,
  setModalProceed,
  setNextEditedSAddrId,
  setNextEditedBAddrId,
  cancelEditAddress,
} from "../../store/actions";
import styles from "../../styles/AddressForm.module.css";
import toast from "react-hot-toast";
import AddressCard from "./AddressCard";

// if the address is not edited, don't send a request
// when you set default address, the old one remains default: true

const AddressForm = ({ address, isSAddr }) => {
  const initAddr = {
    addressId: null,
    fullname: "",
    defaultAddressFlg: false,
    shippingAddr: isSAddr,
    postalCode: "",
    prefecture: "",
    city: "",
    district: "",
    streetAddressLine1: "",
    streetAddressLine2: "", 
    saveAddr: true,
  };
  const [tempAddress, setTempAddress] = useState(address || initAddr);
  const { sAddressList, bAddressList, sAddrErrs, bAddrErrs, editedSAddrId, editedBAddrId,
    selectedSAddressId, selectedBAddressId, nextEditedSAddrId, nextEditedBAddrId } = useSelector((state) => state.auth);
  const [errMsgZip, setErrMsgZip] = useState("");
  const dispatch = useDispatch();
  const [editAddr, setEditAddr] = useState(false);
  const { proceed } = useSelector((state) => state.modal);

  const clearAddr = () => {
    setTempAddress({
      ...tempAddress,
      prefecture: "",
      city: "",
      district: "",
      streetAddressLine1: "",
      streetAddressLine2: "",
    });
  };

  const fetchAddress = async(postalCode) => {
    setErrMsgZip("");
    const res = await getAddress(postalCode);
    if (res === null) {
      setErrMsgZip("Enter a valid zip code.");
      clearAddr();
      return;
    }
    setTempAddress((tempAddress) => ({
      ...tempAddress,
      prefecture: res.pref,
      city: res.city,
      district: res.area,
    }));
  };

  const showEditForm = () => {
    if ((isSAddr && editedSAddrId) || (!isSAddr && editedBAddrId)) {
      dispatch(setNextEditedSAddrId(address.addressId)); 
      openDiscardEditAddressModal(); 
    } else {
      dispatch(setEditedAddrId(isSAddr, address.addressId));
      dispatch(storeTempAddress(tempAddress));
      setEditAddr(true);
    }
  }

  const handleSetEditedAddrId = () => {
    //dispatch(changeSelectedAddr(isSAddr, address.addressId));
    if ((isSAddr && nextEditedSAddrId === address.addressId) ||
        (!isSAddr && nextEditedBAddrId === address.addressId)) {
        dispatch(setEditedAddrId(isSAddr, address.addressId));
      if (isSAddr) {
        dispatch(setNextEditedSAddrId(null)); 
      } else {
        dispatch(setNextEditedBAddrId(null)); 
      }
      dispatch(storeTempAddress(tempAddress));
      setEditAddr(true);
    }
  };

  const openDiscardEditAddressModal = () => {
    dispatch(setModalContentAndOpen("discardEditAddress", "Edit you made to the other address will be discarded.", "Cancel"));
  }

  const handleCheckPostalCode = () => {
    tempAddress.postalCode.length !== 7 && setErrMsgZip("Enter 7 digits.");
  };

  const handleChangeAddress = (e) => {
    console.log(e.target.name, e.target.value);
    if (e.target.name === "saveAddr" || e.target.name === "defaultAddressFlg") {
      setTempAddress((tempAddress) => ({
        ...tempAddress,
        [e.target.name]: !tempAddress[e.target.name],
      }));
    } else {
      if (["fullname", "streetAddressLine1", "streetAddressLine2"].includes(e.target.name)) {
        dispatch(clearFieldErrors(e.target.name, isSAddr));
      }
      setTempAddress((tempAddress) => ({ ...tempAddress, [e.target.name]: e.target.value }));
    }
    if (e.target.name === "postalCode" && e.target.value.length === 7) {
      fetchAddress(e.target.value);
    }
  };

  const handleDeleteAddress = () => {
    dispatch(deleteAddress(isSAddr, address.addressId, toast));
    //dispatch(setEditedAddrId(isSAddr, null));
    //dispatch(clearAddressErrors(isSAddr));
  };

  useEffect(() => {
    console.log("address ID: ", address?.addressId);
    if (!address || address.addressId === null || (isSAddr && editedSAddrId === address.addressId) ||
        (!isSAddr && editedBAddrId === address?.addressId)) {
      setEditAddr(true);
      dispatch(storeTempAddress(tempAddress));
      console.log("edited addr ", address?.addressId);
    } else {
      setEditAddr(false);
      console.log("not edited ", address?.addressId);
    }
    //dispatch(deleteDuplicateAddressError(isSAddr));
  }, [tempAddress, editedSAddrId, editedBAddrId, selectedSAddressId, selectedBAddressId]);

  useEffect(() => {
    dispatch(clearAddressErrors(isSAddr));
  }, []);

  useEffect(() => {
    if (proceed) handleSetEditedAddrId();
    dispatch(setModalProceed(false));
  }, [proceed]);

  const editButtons = () => {
    return (
      <div className="mt-2 flex justify-start gap-x-2">
        <button
          className={`${styles.EditBtn} h-6.75 text-stone-900 px-1
             hover:bg-neutral-800 hover:text-white`}
          style={{ border: "#555 solid 1px", width: "42px" }}
          onClick={showEditForm}
          type="button"
        >
          Edit
        </button>
        <button
          className={`${styles.EditBtn} h-6.75 text-stone-900 px-1
           hover:bg-neutral-800 hover:text-white`}
          style={{ border: "#555 solid 1px", width: "160px" }}
          onClick={handleDeleteAddress}
          type="button"
        >
          Delete this address
        </button>
      </div>
    );
  };

  const defaultRadioBtn = () => {
    return (
      <div className={`${isSAddr ? "s-addr" : "b-addr"} flex`}>
        <label
          htmlFor="defaultAddressFlg"
          className={`${isSAddr ? "s-addr" : "b-addr"}`}
        >
          <input
            type="radio"
            id="defaultAddressFlg"
            name="defaultAddressFlg"
            checked={tempAddress?.defaultAddressFlg}
            onClick={handleChangeAddress}
            className={`${isSAddr ? "s-addr" : "b-addr"}`}
          />
        </label>
        <span className="mx-1">Set this address as default address</span>
      </div>
    );
  };

  const saveThisAddrBtn = () => {
    return (
      <div className="mt-1">
        <label htmlFor="save-addr">
          <div className="flex">
            <input
              type="radio"
              id="saveAddr"
              name="saveAddr"
              checked={tempAddress?.saveAddr}
              onClick={handleChangeAddress}
              className={`${isSAddr ? "s-addr" : "b-addr"} mt-1 h-3.5`}
            />
            {address?.addressId === null ?
             <span className="leading-5 mx-1">Save this address</span> :
             <span className="leading-5 mx-1">Update this address in my address book</span>
            }
          </div>
        </label>
      </div>
    );
  };

  const cancelEditButton = () => {
    return (
      <div className="mt-2 flex justify-start gap-x-2">
        <button
          className={`${styles.EditBtn} h-6.75 text-stone-900 px-1
             hover:bg-neutral-800 hover:text-white`}
          style={{ border: "#555 solid 1px" }}
          onClick={() => dispatch(cancelEditAddress(isSAddr))}
          type="button"
        >
          Cancel Edit
        </button>
      </div>
    );
  };

  const addressForm = () => {
    return (
      <form
        id={isSAddr ? "s-addr" : "b-addr"}
        onSubmit={(e) => e.preventDefault}
        className={`${isSAddr ? "s-addr" : "b-addr"}
        ${styles.Form}`}
      >
        {((isSAddr && sAddressList?.length >= 5 &&
         (editedSAddrId in [0, address.addressId] && address?.saveAddr)) ||
           (!isSAddr && bAddressList?.length >= 5 &&
          (editedBAddrId in [-1, address.addressId] && address?.saveAddr))) &&
          (
           <p className="leading-5" >We store only 5 addresses.
           Saving another address will delete the last address in the list.</p>
        )}
        <div className={`${isSAddr ? "s-addr" : "b-addr"} flex flex-col`}>
          <label
            htmlFor="fullname"
            className={`${isSAddr ? "s-addr" : "b-addr"} ${styles.Label}`}
          >
            Full name:
          </label>
          <input
            id="fullname"
            name="fullname"
            type="text"
            className={`${isSAddr ? "s-addr" : "b-addr"} ${styles.Input}`}
            value={tempAddress?.fullname}
            onChange={(e) => handleChangeAddress(e, isSAddr)}
          />
          {((isSAddr && sAddrErrs?.fullname) ||
            (!isSAddr && bAddrErrs?.fullname)) && (
            <span className="text-sm font-semibold text-red-600 mt-0">
              Fullname must be 2-30 characters.
            </span>
          )}
        </div>
        <div className={`${isSAddr ? "s-addr" : "b-addr"} flex flex-col mt-1`}>
          <label
            htmlFor="postalCode"
            className={`${isSAddr ? "s-addr" : "b-addr"} ${styles.Label}`}
          >
            Postal code (no hyphen):
          </label>
          <input
            id="postalCode"
            name="postalCode"
            type="text"
            className={`${isSAddr ? "s-addr" : "b-addr"} ${styles.Input}`}
            value={tempAddress?.postalCode ?? ""}
            onChange={(e) => handleChangeAddress(e, isSAddr)}
            maxLength="7"
            onBlur={() => handleCheckPostalCode()}
          />
          {errMsgZip.length > 0 && (
            <span className="text-sm font-semibold text-red-600 mt-0">
              {errMsgZip}
            </span>
          )}
        </div>
        <div
          className={`${isSAddr ? "s-addr" : "b-addr"}
            flex flex-col mt-1`}
        >
          <label
            htmlFor="prefecture"
            className={`${isSAddr ? "s-addr" : "b-addr"} ${styles.Label}`}
          >
            Prefecture:
          </label>
          <input
            id="prefecture"
            name="prefecture"
            type="text"
            className={`${isSAddr ? "s-addr" : "b-addr"} ${styles.Input}`}
            value={tempAddress?.prefecture}
          />
        </div>
        <div className={`${isSAddr ? "s-addr" : "b-addr"} flex flex-col mt-1`}>
          <label
            htmlFor="city"
            className={`${isSAddr ? "s-addr" : "b-addr"} ${styles.Label}`}
          >
            City:
          </label>
          <input
            id="city"
            name="city"
            type="text"
            className={`${isSAddr ? "s-addr" : "b-addr"} ${styles.Input}`}
            value={tempAddress?.city}
          />
        </div>
        <div className={`${isSAddr ? "s-addr" : "b-addr"} flex flex-col`}>
          <label
            htmlFor="district"
            className={`${isSAddr ? "s-addr" : "b-addr"} ${styles.Label}`}
          ></label>
          <input
            id="district"
            name="district"
            type="text"
            className={`${isSAddr ? "s-addr" : "b-addr"} ${styles.Input} mt-1`}
            value={tempAddress?.district}
          />
        </div>
        <div className={`${isSAddr ? "s-addr" : "b-addr"} flex flex-col mt-1`}>
          <label
            htmlFor="streetAddressLine1"
            className={`${isSAddr ? "s-addr" : "b-addr"} ${styles.Label}`}
          >
            Street address:
          </label>
          <input
            id="streetAddressLine1"
            name="streetAddressLine1"
            type="text"
            className={`${isSAddr ? "s-addr" : "b-addr"} ${styles.Input}`}
            value={tempAddress?.streetAddressLine1}
            onChange={(e) => handleChangeAddress(e)}
          />
          {((isSAddr && sAddrErrs?.streetAddressLine1) ||
            (!isSAddr && bAddrErrs?.streetAddressLine1)) && (
            <span className="text-sm font-semibold text-red-600 mt-0">
              Street address line 1 must be 2-50 characters.
            </span>
          )}
        </div>
        <div className={`${isSAddr ? "s-addr" : "b-addr"} flex flex-col`}>
          <label
            htmlFor="streetAddressLine2"
            className={`${isSAddr ? "s-addr" : "b-addr"} hidden`}
          ></label>
          <input
            id="streetAddressLine2"
            name="streetAddressLine2"
            type="text"
            className={`${isSAddr ? "s-addr" : "b-addr"} ${styles.Input} mt-1`}
            value={tempAddress?.streetAddressLine2}
            onChange={(e) => handleChangeAddress(e)}
          />
          {((isSAddr && sAddrErrs?.streetAddressLine2) ||
            (!isSAddr && bAddrErrs?.streetAddressLine2)) && (
            <span className="text-sm font-semibold text-red-600 mt-0">
              Street address line 2 must be below 50 characters.
            </span>
          )}
        </div>
        {saveThisAddrBtn()}
        {defaultRadioBtn()}  
        {cancelEditButton()}
      </form>
    );
  };

  return (
    <>
      {address && !editAddr && address.addressId != null ? (
        <div className="flex-col py-1">
          <AddressCard address={address} className="w-75" />
          {editButtons()}
        </div>
      ) : (
        <div
          className={`${isSAddr && editAddr && "s-addr"}
          ${!isSAddr && editAddr && "b-addr"}`}
        >
          {addressForm()}
        </div>
      )}
    </>
  );
};

export default AddressForm;
