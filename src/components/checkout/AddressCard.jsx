import styles from "../../styles/AddressCard.module.css";

const AddressCard = ({ address }) => {
  return (
    <>
      {address && (
        <div className={`${styles.Address}`}>
          <span>{address.fullname}</span>
          <span className="block">
            {address.postalCode?.substring(0, 3)}-
            {address.postalCode?.substring(3)}
          </span>
          <span className="block">
            {address.city}
            {address.district}
          </span>
          <span>{address.streetAddressLine1}</span>
          {address.streetAddressLine2 && (
            <>
              <br />
              {address.streetAddressLine2}
            </>
          )}
        </div>
      )}
    </>
  );
};

export default AddressCard;
