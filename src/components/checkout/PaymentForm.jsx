import { useState, useEffect, useCallback, useMemo } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import Spinner from "../shared/Spinner";
import Cart from "../shared/Cart";
import {
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { setModalContentAndOpen, setModalProceed } from "../../store/actions";
import styles from "../../styles/PaymentForm.module.css";
import { FRONTEND_URL } from "../../constants/constants.js";
import { useSelector } from "react-redux";
import AddressCard from "./AddressCard.jsx";
import { sendOrder, closeModal } from "../../store/actions";
import toast from "react-hot-toast";

/**
 * Displays stripe's payment element
 * (pre-built secure form)
 * Handles form submission when user clicks 'proceed'
 * @param clientSecret, totalPrice
 */
const PaymentForm = ({ clientSecret }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [errorMessage, setErrorMessage] = useState(null);
  const { tempSAddress, tempBAddress, selectedSAddrId, selectedBAddrId, sAddressList, bAddressList } = useSelector((state) => state.auth);
  const { cart } = useSelector((state) => state.carts);
  const { proceed } = useSelector((state) => state.modal);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const isLoading = !stripe || !elements;
  const totalPrice = cart?.reduce(
    (acc, curr) => acc + curr?.price * curr?.purchaseQty,
    0,
  );
  const paymentElementOptions = {
    layout: "tabs",
  };

  const sAddress = useMemo(() => {
    if (tempSAddress) return tempSAddress;
    return sAddressList?.find(address => address.addressId === selectedSAddrId);
  },[sAddressList]);

  const bAddress = useMemo(() => {
    if (tempBAddress) return tempBAddress;
    return bAddressList?.find(address => address.addressId === selectedBAddrId);
  },[sAddressList]);

  const openConfirmationModal = () => {
    dispatch(setModalContentAndOpen("paymentConfirm", `Proceed to pay ¥${totalPrice}?`, "Edit Order"));
  }

  const handleSubmit = async () => {
    if (!stripe || !elements) {
      return;
    }
    const { error: submitError } = elements.submit();
    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      clientSecret,
      redirect: 'if_required',
      confirmParams: {
        return_url: `${FRONTEND_URL}/order-confirm`,
      },
    })
    if (!error) {
      let sendData = {
        pgName: "Stripe",
        pgPaymentId: paymentIntent,
        pgStatus: paymentIntent?.status,
        pgResponseMessage: "Payment successful",
      };
      dispatch(sendOrder(sendData, toast));
      dispatch(closeModal());
      navigate("/order-confirm");
    } else {
      setErrorMessage(error.message);
      setModalProceed(false);
    }
  };

  useEffect(() => {
    if (proceed) handleSubmit();
    setModalProceed(false);
  }, [proceed]);

  return (
    <>
      {isLoading ? (
        <Spinner />
      ) : (
        <form
          onSubmit={handleSubmit}
          className="flex-col md:flex md:flex-row md:mx-auto justify-between max-w-185"
          id="payment-form"
        >
          <div className={`${styles.CardForm} pb-3 md:pl-2`}>
            <h2
              style={{
                fontSize: "1.1rem",
                fontWeight: "800",
                fontFamily: "serif",
              }}
            >
              Card Information
            </h2>
            <div onClick={() => setErrorMessage(null)}>
              <PaymentElement
                options={paymentElementOptions}
                className={`${styles.PaymentForm}`}
              />
            </div>
          </div>
          <div className={`${styles.CartItemsBox} md:pr-2`}>
            <h2
              style={{
                fontSize: "1.1rem",
                fontWeight: "800",
                fontFamily: "serif",
              }}
            >
              Items in your cart
            </h2>
            <Cart />
            <h2
              style={{
                fontSize: "1.1rem",
                fontWeight: "800",
                fontFamily: "serif",
                height: "16px",
              }}
            >
              {selectedBAddrId === 0 ? <>Shipping and Billing Address</> : <>Shipping Address</> }
            </h2>
            <AddressCard address={tempSAddress ? tempSAddress : sAddress} />
            {selectedBAddrId !== 0 &&
            <div className="mt-2">
              <h2
                style={{
                  fontSize: "1.1rem",
                  fontWeight: "800",
                  fontFamily: "serif",
                  height: "16px",
                }}
              >
                Billing Address:
              </h2>
              <AddressCard address={tempBAddress ? tempBAddress : bAddress} />
            </div>}
            <div className="flex-col text-right mt-3">
              <button
                className={`text-white py-1 px-2 ${styles.Button}`}
                disabled={!stripe || isLoading}
                type="button"
                onClick={() => openConfirmationModal()}
              >
                {isLoading ? <Spinner /> : `Proceed to purchase`}
              </button>
              {errorMessage && (
                <div className="text-red-500 mt-2">{errorMessage}</div>
              )}
            </div>
          </div>
        </form>
      )}
    </>
  );
};

export default PaymentForm;
