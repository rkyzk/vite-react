const initialState = {
  open: false,
  checkout: false,
  loginOnly: false,
  destPath: "",
  type: null,
  content: null,
  proceed: false,
  cancelButtonText: "Cancel",
  error: false,
};

const modalReducer = (state = initialState, action) => {
  switch (action.type) {
    case "OPEN_MODAL":
      return {
        ...state,
        open: true,
      };
    case "CHECKOUT":
      return {
        ...state,
        checkout: true,
      };
    case "LOGIN_ONLY":
      return {
        ...state,
        loginOnly: true,
      };
    case "SET_FALSE":
      return {
        ...state,
        open: false,
        checkout: false,
        loginOnly: false,
        type: null,
        content: null,
        cancelBtnText: null,
      };
    case "SET_PATH":
      return {
        ...state,
        destPath: action.payload,
      };
    case "SET_MODAL":
      return {
        ...state,
        loginOnly: action.payload.loginOnly,
        destPath: action.payload.destPath,
        error: action.payload.error,
      };
    case "SET_CONTENT":
      return {
        ...state,
        type: action.payload.type,
        content: action.payload.content,
        cancelBtnText: action.payload.cancelBtnText,
      };
    case "SET_PROCEED":
      return {
        ...state,
        open: false,
        type: null,
        content: null,
        cancelBtnText: null,
        proceed: action.payload,
      };
    default:
      return state;
  }
};

export default modalReducer;
