import { closeModal, setModal } from "../../store/actions";
import { useDispatch, useSelector } from "react-redux";
import { useEffect } from "react";
import ModalButtons from "./buttons/ModalButtons";

const CustomModal = () => {

  const { type, content } = useSelector((state) => state.modal);
  const dispatch = useDispatch();

  /** Close dialog if outside the dialog is clicked. */
  const handleCloseModal = (e) => {
    if (e.target.classList.contains("MuiModal-backdrop")) {
      dispatch(setModal(false, "",""));
      dispatch(closeModal());
      document.removeEventListener("mouseup", handleCloseModal);
    }
  };

  const handleCloseModalWhenCanceled = () => {
    document.removeEventListener("mouseup", handleCloseModal);
    dispatch(setModal(false, "",""));
    dispatch(closeModal());
  }

  useEffect(() => {
    // add event listener when mounted.
    document.addEventListener("mouseup", (e) => handleCloseModal(e));
  }, []);

  return (
    <div
      className={`max-w-112.5 px-5 py-4 border-b-black bg-gray-50
        flex-col mx-auto mt-5`}
    >
      <p className="font-serif text-lg">{content}</p>
      <ModalButtons handleCloseModalWhenCanceled={handleCloseModalWhenCanceled} />
    </div>
  );
};

export default CustomModal
