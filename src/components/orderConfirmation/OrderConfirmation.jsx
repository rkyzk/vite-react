import { useSelector, useDispatch } from "react-redux";
import AddressCard from "../checkout/AddressCard";
import OrderedItemsTable from "./OrderedItemsTable";
import styles from "../../styles/OrderConfirmation.module.css";

// window.history.replaceState({}, '', '/order-complete')

const OrderConfirmation = () => {

  const { order } = useSelector((state) => state.order);

  return (
    <>
      {Object.keys(order).length > 0 && (
        <div className={`${styles.Box} px-2 py-1 mx-auto md:w-9/12`}>
          <h2
            style={{
              fontSize: "1.2rem",
              fontWeight: "800",
              fontFamily: "serif",
            }}
          >
            Thank you for your order! Your order will be processed.
          </h2>
          <legend
            className="mt-3"
            style={{
              fontSize: "1.1rem",
              fontWeight: "800",
              fontFamily: "serif",
            }}
          >
            Order Details
          </legend>
          <div className="xs:flex-col sm:flex sm:gap-x-28">
            <div className="pb-1">
              <span
                style={{
                  fontSize: "1rem",
                  fontWeight: "800",
                  fontFamily: "serif",
                }}
              >
                Shipping address:
              </span>
              <AddressCard address={order.shippingAddress} />
            </div>
            <div>
              <span
                style={{
                  fontSize: "1rem",
                  fontWeight: "800",
                  fontFamily: "serif",
                }}
              >
                Billing Address:
              </span>
              {order.billingAddress ? (
                <AddressCard address={order.billingAddress} />
              ) : (
                <p>Same as shipping address</p>
              )}
            </div>
          </div>
          <div className="mt-3">
            <span
              style={{
                fontSize: "1rem",
                fontWeight: "800",
                fontFamily: "serif",
              }}
            >
              Ordered Items:
            </span>
            <OrderedItemsTable cart={order.cart} />
          </div>
        </div>
      )}
    </>
  );
};

export default OrderConfirmation;
