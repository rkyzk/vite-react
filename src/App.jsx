import "bootstrap/dist/css/bootstrap.min.css";
import "./App.css";
import Products from "./components/productsPage/Products";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "./components/home/Home";
import Navbar from "./components/shared/Navbar";
import Footer from "./components/shared/Footer";
// import About from "./components/About";
import Cart from "./components/shared/Cart";
import CheckoutAddressForm from "./components/checkout/CheckoutAddressForm";
import PaymentInformationPage from "./components/checkout/PaymentInformationPage";
import OrderHistory from "./components/orderHistory/OrderHistory";
import OrderConfirmation from "./components/orderConfirmation/OrderConfirmation";
import { Toaster } from "react-hot-toast";
import ProductDetail from "./components/productDetail/ProductDetail";
import Modal from "@mui/material/Modal";
import AuthModal from "./components/auth/AuthModal";
import { closeModal } from "./store/actions";
import { useSelector } from "react-redux";
import ContactPage from "./components/contact/ContactPage";
import ProductImage from "./components/productDetail/ProductImage";
import MenuColumn from "./components/shared/MenuColumn";
import PrivateRoute from "./components/PrivateRote";

function App() {
  const { open } = useSelector((state) => state.modal);

  return (
    <>
      <Router>
        <div className="bg-neutral-100 min-h-screen pt-17 md:pt-20">
          <div style={{ minHeight: "70vh" }}>
            <Navbar />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/products" element={<Products />} />
              {/* <Route path="/about" element={<About />} /> */}
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/cart" element={<Cart cartPage />} />
              <Route path="/product/:id" element={<ProductDetail />} />
              {/* <Route path="/" element={<PrivateRoute />}> */}
              <Route path="/address-forms" element={<CheckoutAddressForm />} />
              <Route path="/checkout" element={<PaymentInformationPage />} />
              <Route path="/order-confirm" element={<OrderConfirmation />} />
              <Route path="/order-history" element={<OrderHistory />} />
              {/* </Route> */}
            </Routes>
          </div>
          <Footer />
        </div>
        <Modal open={open} onClose={closeModal}>
          <AuthModal />
        </Modal>
      </Router>
      <Toaster position="top-center" duration="4000" />
    </>
  );
}

export default App;
