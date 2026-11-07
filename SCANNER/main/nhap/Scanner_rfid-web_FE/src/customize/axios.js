import axios from "axios";
import { toast } from "react-toastify";

const instance = axios.create({
    baseURL: process.env.REACT_APP_MAIN_API_URL || 'https://smartpark.cellvany.id.vn'
})

instance.defaults.withCredentials = true

instance.interceptors.request.use((config) => {
    // Check if token parameter exists in current URL
    const urlParams = new URLSearchParams(window.location.search);
    const tokenFromUrl = urlParams.get('token');
    if (tokenFromUrl) {
        localStorage.setItem("jwt", tokenFromUrl);
    }

    const token = localStorage.getItem("jwt");
    if (token && token !== 'null' && token !== 'undefined') {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config
}, (error) => {
    return Promise.reject(error)
})

instance.interceptors.response.use((response) => {
    return response.data
}, function (err) {
    const status = err && err.response && err.response.status || 500
    switch (status) {
        case 401: {
            if (window.location.pathname !== '/' && window.location.pathname !== '/login' && window.location.pathname !== '/user/forgotPassword') {
                toast.error('Vui lòng đăng nhập trước.')
            }
            return err.response?.data || Promise.reject(err);
        }

        case 403: {
            toast.error('Bạn không có quyền truy cập')
            return Promise.reject(err);
        }

        case 400: {
            return Promise.reject(err);
        }

        case 404: {
            return Promise.reject(err);
        }

        case 409: {
            return Promise.reject(err);
        }

        case 422: {
            return Promise.reject(err);
        }

        default: {
            return Promise.reject(err);
        }
    }
})

export default instance