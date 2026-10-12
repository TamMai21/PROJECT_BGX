import axios from "axios";
import Toast from 'react-native-toast-message';
import { VNPAY_URL } from '@env';
import { expireAuthSession } from '../utils/authSession';
import { API_V2_MEDIA_TYPE, toApiResponse } from '../dto/apiResponse';

const instance = axios.create({
  baseURL: VNPAY_URL,
  timeout: 10000,
  withCredentials: true,
  headers: { Accept: API_V2_MEDIA_TYPE },
});

instance.interceptors.response.use(
  response => toApiResponse(response.data, response.status),
  async error => {
    if (!error.response) return Promise.reject(error);
    const status = error.response.status || 500;
    const payload = toApiResponse(error.response.data, status);
    if (status === 401) {
      const shouldNotify = await expireAuthSession();
      if (shouldNotify) Toast.show({ type: 'error', text1: 'Vui lòng đăng nhập trước.' });
    }
    return payload;
  },
);
export default instance;
