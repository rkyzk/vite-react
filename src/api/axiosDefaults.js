import axios from "axios";

/** set the base URL for axios requests */
const api = axios.create({
  baseURL: "http://localhost:8080/api",
  // baseURL: "https://wild-blossom-garden.org/api",
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

export default api;
