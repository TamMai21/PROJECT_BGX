import axios from "axios";

const instance = axios.create({
    baseURL: process.env.REACT_APP_SCANNER_API_URL || "http://localhost:8386",
    withCredentials: true,
});

instance.interceptors.response.use(
    response => response.data,
    error => Promise.reject(error)
);

export default instance;
