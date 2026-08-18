import axios from "axios";

const instance = axios.create({
    baseURL: process.env.REACT_APP_AUTO_API_URL || "http://localhost:8386",
    withCredentials: true,
});

instance.interceptors.request.use((config) => {
    const token = localStorage.getItem("jwt");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

instance.interceptors.response.use(
    (response) => response.data,
    (error) => Promise.reject(error)
);

export default instance;
