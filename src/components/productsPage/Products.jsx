import ProductCard from "./ProductCard";
import { useSelector, useDispatch } from "react-redux";
import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { FaExclamationTriangle } from "react-icons/fa";
import { fetchProducts } from "../../store/actions";
import useProductFilter from "../../hooks/useProductFilter";
import Filter from "./Filter";
import PaginationSection from "../shared/PaginationSection";
import styles from "../../styles/Products.module.css";
import Spinner from "../shared/Spinner";

const Products = () => {
  const { isLoading, errorMessage, page } = useSelector(
    (state) => state.errors,
  );
  const { products, pagination } = useSelector((state) => state.products);
  const [searchParams] = useSearchParams();
  const dispatch = useDispatch();
  useProductFilter();

  useEffect(() => {
    dispatch(fetchProducts());
  },[]);

  return (
    <>
      <Filter categoryId={`${searchParams.get("category")}`} />
      <div className="px-2 py-5 flex justify-center sm:px-8 lg:px-14">
        {isLoading ? (
          <Spinner />
        ) : errorMessage && page === "products" ? (
          <>
            <FaExclamationTriangle className="text-slate-600 text-3xl mr-2" />
            <p className="text-lg text-slate-600">{errorMessage}</p>
          </>
        ) : (
          <div
            className={`${styles.imgGap} grid gap-y-10 sm:gap-x-4 sm:grid-cols-2 lg:grid-cols-3
              2xl:grid-cols-4`}
          >
            {products &&
              products.map((product, i) => (
                <ProductCard key={i} {...product} />
              ))}
          </div>
        )}
      </div>
      <PaginationSection totalPages={Number(pagination?.totalPages)} />
    </>
  );
};

export default Products;
