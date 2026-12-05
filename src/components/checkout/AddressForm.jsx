import { useSelector, useDispatch } from "react-redux";
import { getAddress } from "jposta";
import { useState, useEffect, useCallback } from "react";
import {
  sendUpdateAddressReq,
  deleteAddress,
  storeTempAddress,
  clearAddressErrors,
  clearFieldErrors,
  deleteDuplicateAddressError,
  changeSelectedAddr,
} from "../../store/actions";
import styles from "../../styles/AddressForm.module.css";
import toast from "react-hot-toast";
import AddressCard from "./AddressCard";

// if the address is not edited, don't send a request
// when you set default address, the old one remains default: true

const AddressForm = ({ address, isSAddr }) => {
  const initAddr = {
    addressId: 0,
    fullname: "",
    defaultAddressFlg: false,
    shippingAddress: isSAddr,
    streetAddress1: "",
    streetAddress2: "",
    streetAddress3: "",
    city: "",
    prefecture: "",
    postalCode: "",
    saveAddr: true,
  };
  const [tempAddress, setTempAddress] = useState(address || initAddr);
  const { sAddressList, bAddressList, sAddrErrs, bAddrErrs } = useSelector((state) => state.auth);
  const [editAddr, setEditAddr] = useState(false);
  const [zip, setZip] = useState("");
  const [errMsgZip, setErrMsgZip] = useState("");
  const dispatch = useDispatch();

  const clearAddr = () => {
    setTempAddress({
      ...tempAddress,
      prefecture: "",
      city: "",
      streetAddress1: "",
      streetAddress2: "",
      streetAddress3: "",
    });
  };

  /**
   * get addresses
   */
  const handleChangeZip = (e) => {
    setZip(e.target.value);
    if (e.target.value.length === 7) {
      fetchAddress(e.target.value)
    } else {
      clearAddr();
    }
  };

  const fetchAddress = async (zip) => {
    if (zip === "") setErrMsgZip("Enter zip code.");
    const res = await getAddress(zip);
    if (res === null) {
      setErrMsgZip("Enter valid zip code.");
      clearAddr();
      return;
    }
    setErrMsgZip("");
    setTempAddress({
      ...tempAddress,
      postalCode: zip,
      prefecture: res.pref,
      city: res.city,
      streetAddress1: res.area,
    });
  };

  // close the edit form if outside the form is clicked
  const closeEditForm = useCallback((e) => {
    if ((isSAddr && !e.target.classList.contains("s-addr")) ||
        (!isSAddr && !e.target.classList.contains("b-addr"))) {
      handleCancelEditAddress();
    }
  },[]);

  const showEditForm = () => {
    dispatch(changeSelectedAddr(isSAddr, tempAddress.addressId));
    setZip(tempAddress.postalCode);
    setEditAddr(true);
  };

  const handleCheckZip = () => {
    zip.length !== 7 && setErrMsgZip("Enter 7 digits.");
    return;
  };

  const handleChangeAddress = (e) => {
    if (e.target.name === "saveAddr" || e.target.name === "defaultAddressFlg") {
      setTempAddress({
        ...tempAddress,
        [e.target.name]: !tempAddress[e.target.name],
      });
    } else {
      if (["fullname", "streetAddress2", "streetAddress3"].includes(e.target.name)) {
        dispatch(clearFieldErrors(e.target.name, isSAddr));
      }
      setTempAddress({ ...tempAddress, [e.target.name]: e.target.value });
    }
  };

  const saveAddress = async () => {
    let result = await dispatch(sendUpdateAddressReq(tempAddress, toast));
    if (result) {
      setEditAddr(false);
    }
  };

  const handleDeleteAddress = () => {
    dispatch(deleteAddress(isSAddr, address.addressId, toast));
    setTempAddress({ ...initAddr, shippingAddress: isSAddr });
    setEditAddr(false);
    dispatch(clearAddressErrors(isSAddr));
  };

  const handleCancelEditAddress = () => {
    setTempAddress({ ...address });
    setEditAddr(false);
    setErrMsgZip("");
    dispatch(clearAddressErrors(isSAddr));
  };

  useEffect(() => {
    dispatch(storeTempAddress(tempAddress));
    //dispatch(deleteDuplicateAddressError(isSAddr));
    console.log("fired1");
    console.log(tempAddress.addressId + ", " + tempAddress.defaultAddressFlg);
  }, [tempAddress, editAddr, isSAddr ? sAddrErrs : bAddrErrs]);

  useEffect(() => {
    dispatch(clearAddressErrors(isSAddr));
  }, []);

  useEffect(() => {
    if (editAddr) {
      document.addEventListener("mouseup", closeEditForm);
    } else {
      document.removeEventListener("mouseup", closeEditForm);
    }
  }, [editAddr, closeEditForm]);

  useEffect(() => {
    if (!editAddr) {
      setTempAddress(address);
    }
  },[address, editAddr]);

  const saveButtons = (e) => {
    return (
      <div className={`gap-x-1 px-2 ${isSAddr ? "s-addr" : "b-addr"}`}>
        <button
          className={`${isSAddr ? "s-addr" : "b-addr"} mt-2 bg-stone-600
            text-white py-1 px-2 hover:opacity-60 saveBtn`}
          onClick={() => saveAddress()}
          style={{ borderRadius: "5px" }}
          type="button"
        >
          Save
        </button>
        <button
          className={`${isSAddr ? "s-addr" : "b-addr"} m-2 bg-stone-600 text-white py-1 px-2
                    hover:opacity-60`}
          onClick={() => handleCancelEditAddress()}
          style={{ borderRadius: "5px" }}
        >
          Cancel
        </button>
      </div>
    );
  };
  const editButtons = () => {
    return (
      <div className="mt-2 flex justify-start gap-x-2">
        <button
          className={`${styles.EditBtn} h-6.75 text-stone-900 px-1
             hover:bg-neutral-800 hover:text-white`}
          style={{ border: "#555 solid 1px", width: "42px" }}
          onClick={() => showEditForm(true)}
        >
          Edit
        </button>
        <button
          className={`${styles.EditBtn} h-6.75 text-stone-900 px-1
           hover:bg-neutral-800 hover:text-white`}
          style={{ border: "#555 solid 1px", width: "160px" }}
          onClick={() => handleDeleteAddress()}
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
            checked={tempAddress.defaultAddressFlg}
            onClick={handleChangeAddress}
            className={`${isSAddr ? "s-addr" : "b-addr"}`}
          />
        </label>
        <span className="mx-1">Set as default address</span>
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
              checked={tempAddress.saveAddr}
              onClick={handleChangeAddress}
              className={`${isSAddr ? "s-addr" : "b-addr"} mt-1 h-3.5`}
            />
            <span className="leading-5 mx-1">Save this address</span>
          </div>
        </label>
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
        <div className={`${isSAddr ? "s-addr" : "b-addr"} flex flex-col mt-1`}>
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
            value={tempAddress.fullname}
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
            Zip code (no hyphen):
          </label>
          <input
            id="postalCode"
            name="postalCode"
            type="text"
            className={`${isSAddr ? "s-addr" : "b-addr"} ${styles.Input}`}
            value={zip}
            maxLength="7"
            onChange={(e) => handleChangeZip(e)}
            onBlur={(e) => handleCheckZip(e)}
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
            value={tempAddress.prefecture}
          />
        </div>
        <div className={`${isSAddr ? "s-addr" : "b-addr"} flex flex-col mt-1`}>
          <label
            htmlFor="city"
            className={`${isSAddr ? "s-addr" : "b-addr"} ${styles.Label}`}
          >
            City, District:
          </label>
          <input
            id="city"
            name="city"
            type="text"
            className={`${isSAddr ? "s-addr" : "b-addr"} ${styles.Input}`}
            value={tempAddress.city}
          />
        </div>
        <div className={`${isSAddr ? "s-addr" : "b-addr"} flex flex-col`}>
          <label
            htmlFor="streetAddress1"
            className={`${isSAddr ? "s-addr" : "b-addr"} ${styles.Label}`}
          ></label>
          <input
            id="streetAddress1"
            name="streetAddress1"
            type="text"
            className={`${isSAddr ? "s-addr" : "b-addr"} ${styles.Input} mt-1`}
            value={tempAddress.streetAddress1}
          />
        </div>
        <div className={`${isSAddr ? "s-addr" : "b-addr"} flex flex-col mt-1`}>
          <label
            htmlFor="streetAddress2"
            className={`${isSAddr ? "s-addr" : "b-addr"} ${styles.Label}`}
          >
            Street address:
          </label>
          <input
            id="streetAddress2"
            name="streetAddress2"
            type="text"
            className={`${isSAddr ? "s-addr" : "b-addr"} ${styles.Input}`}
            value={tempAddress.streetAddress2}
            onChange={(e) => handleChangeAddress(e)}
          />
          {((isSAddr && sAddrErrs?.streetAddress2) ||
            (!isSAddr && bAddrErrs?.streetAddress2)) && (
            <span className="text-sm font-semibold text-red-600 mt-0">
              Street address 1 must be 2-50 characters.
            </span>
          )}
        </div>
        <div className={`${isSAddr ? "s-addr" : "b-addr"} flex flex-col`}>
          <label
            htmlFor="streetAddress3"
            className={`${isSAddr ? "s-addr" : "b-addr"} hidden`}
          ></label>
          <input
            id="streetAddress3"
            name="streetAddress3"
            type="text"
            className={`${isSAddr ? "s-addr" : "b-addr"} ${styles.Input} mt-1`}
            value={tempAddress.streetAddress3}
            onChange={(e) => handleChangeAddress(e)}
          />
          {((isSAddr && sAddrErrs?.streetAddress3) ||
            (!isSAddr && bAddrErrs?.streetAddress3)) && (
            <span className="text-sm font-semibold text-red-600 mt-0">
              Street address 2 must be below 50 characters.
            </span>
          )}
        </div>
        {!editAddr && saveThisAddrBtn()}
        {((isSAddr && sAddressList?.length > 0) ||
          (!isSAddr && bAddressList?.length > 0)) && <>{defaultRadioBtn()}</>}
        {editAddr && saveButtons()}
      </form>
    );
  };

  return (
    <>
      {address && !editAddr ? (
        <div className="flex-col py-1">
          <AddressCard address={address} />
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
