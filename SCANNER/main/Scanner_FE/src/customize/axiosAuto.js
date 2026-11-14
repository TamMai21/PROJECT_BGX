import axios from "axios";

const instance = axios.create({
    baseURL: process.env.REACT_APP_AUTO_API_URL || process.env.REACT_APP_SCANNER_API_URL || "http://localhost:8386/scanner-api",
    withCredentials: true,
});

instance.interceptors.request.use((config) => {
    const token = localStorage.getItem("jwt") || localStorage.getItem("token");
    if (token && token !== "null" && token !== "undefined") {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

instance.interceptors.response.use(
    response => response.data,
    error => Promise.reject(error)
);

export default instance;
