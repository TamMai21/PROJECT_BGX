import axios from "axios";
import { toast } from "react-toastify";

const instance = axios.create({
    baseURL: process.env.REACT_APP_MAIN_API_URL || "http://localhost:1014",
    withCredentials: true,
});

instance.interceptors.response.use(
    response => response.data,
    error => {
        const status = error?.response?.status || 500;
        if (status === 401 && !["/", "/login", "/user/forgotPassword"].includes(window.location.pathname)) toast.error("Vui lòng đăng nhập trước.");
        if (status === 403) toast.error("Bạn không có quyền truy cập");
        return Promise.reject(error);
    }
);
export default instance;
