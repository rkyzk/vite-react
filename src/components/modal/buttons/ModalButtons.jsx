import { setModalProceed } from "../../../store/actions";
import styles from "../../../styles/ButtonStyle.module.css";
import { useDispatch, useSelector } from "react-redux";

const ModalButtons = ({handleCloseModalWhenCanceled }) => {

  const dispatch = useDispatch();
  const { cancelButtonText } = useSelector((state) => state.modal);

  return (
    <div className="flex justify-center gap-x-2">
      <button
        type="button"
        className={`${styles.Button} text-white`}
        onClick={() => dispatch(setModalProceed(true))}
      >
        Proceed
      </button>
      <button
        type="button"
        className={`${styles.Button} text-white`}
        onClick={handleCloseModalWhenCanceled}
      >
        {cancelButtonText}
      </button>
    </div>
  );
};

export default ModalButtons