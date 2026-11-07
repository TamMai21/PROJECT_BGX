import axios from "axios";
import { Platform } from 'react-native';
import Toast from 'react-native-toast-message';
import { API_URL } from '@env';
import { expireAuthSession } from '../utils/authSession';
import { API_V2_MEDIA_TYPE, toApiResponse } from '../dto/apiResponse';

const resolveBaseURL = () => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return 'http://localhost:1000';
    }
  }
  return API_URL || 'http://192.168.1.133:1000';
};

const instance = axios.create({
  baseURL: resolveBaseURL(),
  timeout: 8000,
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
    } else if (status === 403) {
      Toast.show({ type: 'error', text1: 'Bạn không có quyền truy cập' });
    }
    return payload;
  },
);

export default instance;
