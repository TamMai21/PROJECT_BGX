import axios from "axios";
import { toast } from "react-toastify";
import { API_V2_MEDIA_TYPE, toApiResponse } from "../dto/apiResponse";

const instance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  withCredentials: true,
  headers: { Accept: API_V2_MEDIA_TYPE },
});

let isRedirecting = false;

instance.interceptors.response.use(
  (response) => toApiResponse(response.data, response.status),
  (error) => {
    if (!error.response) return Promise.reject(error);
    const status = error.response.status || 500;
    const payload = toApiResponse(error.response.data, status);

    const publicPaths = ['/', '/login', '/admin/login', '/user/forgotPassword', '/employee/forgot-password'];
    const currentPath = window.location.pathname;

    if (status === 401 && !publicPaths.includes(currentPath)) {
      if (!toast.isActive('auth-expired')) {
        toast.error('Phiên đăng nhập đã hết hạn. Đang chuyển hướng về trang đăng nhập...', {
          toastId: 'auth-expired',
          autoClose: 2500,
        });
      }

      if (!isRedirecting) {
        isRedirecting = true;
        sessionStorage.removeItem('account');
        localStorage.removeItem('jwt');

        setTimeout(() => {
          isRedirecting = false;
          const fullPath = window.location.pathname + window.location.search;
          window.location.href = `/admin/login?redirect=${encodeURIComponent(fullPath)}`;
        }, 1200);
      }
    } else if (status === 403) {
      toast.error('Bạn không có quyền truy cập.');
    }
    return payload;
  },
);

export default instance;
