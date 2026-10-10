import { useSelector } from "react-redux";
import AddressList from "./AddressList";
import styles from "../../styles/Checkout.module.css";
import menuStyles from "../../styles/MenuColumn.module.css";
import MenuColumn from "../shared/MenuColumn";
import { FaExclamationTriangle } from "react-icons/fa";

export const CheckoutAddressForm = () => {
  const cart = useSelector((state) => state.carts.cart);

  return (
    <div className={`${styles.Container} w-full flex`}>
      <div className={`${menuStyles.MenuCol} hidden lg:block`}>
        <MenuColumn />
      </div>
      {cart.length > 0 ? (
        <div className={`${styles.Box}`}>
          <AddressList />
        </div>
      ) : (
        <></>
      )}
    </div>
  );
};

export default CheckoutAddressForm;
