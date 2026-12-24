import axios from "axios";
import { Platform } from 'react-native';
import Toast from 'react-native-toast-message';
import { API_URL } from '@env';
import { expireAuthSession } from '../utils/authSession';
import { API_V2_MEDIA_TYPE, toApiResponse } from '../dto/apiResponse';

const resolveBaseURL = () => {
  if (API_URL) {
    return API_URL;
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return 'http://localhost:1000';
    }
  }
  return 'http://192.168.1.133:1000';
};

const TOKEN_STORAGE_KEY = 'bgx_mobile_access_token';
let memoryAccessToken = null;

const getStoredToken = () => {
  if (memoryAccessToken) return memoryAccessToken;
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    memoryAccessToken = window.localStorage.getItem(TOKEN_STORAGE_KEY);
  }
  return memoryAccessToken;
};

const setStoredToken = (token) => {
  memoryAccessToken = token || null;
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    if (token) window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
};

const instance = axios.create({
  baseURL: resolveBaseURL(),
  timeout: 8000,
  withCredentials: true,
  headers: { Accept: API_V2_MEDIA_TYPE },
});

instance.interceptors.request.use((config) => {
  config.headers = config.headers || {};
  if (Platform.OS === 'web' && String(config.url || '').includes('/api/login')) {
    config.headers.Accept = 'application/json';
  }
  const token = getStoredToken();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

instance.interceptors.response.use(
  response => {
    let raw = response?.data;
    const token =
      raw?.data?.access_token ||
      raw?.data?.accessToken ||
      raw?.DT?.access_token ||
      raw?.access_token;
    if (token) setStoredToken(token);
    if (String(response?.config?.url || '').includes('/logout')) {
      setStoredToken(null);
    }
    if (
      Platform.OS === 'web' &&
      String(response?.config?.url || '').includes('/api/login') &&
      raw?.DT &&
      !raw?.data?.user
    ) {
      const legacyUser = raw.DT.userData || raw.DT;
      raw = {
        ...raw,
        data: {
          user: {
            ...legacyUser,
            userCode: legacyUser?.userCode || raw.DT?.userCode,
            role: legacyUser?.role || raw.DT?.groupWithRoles?.name || 'Client',
          },
          access_token: token,
        },
      };
    }
    return toApiResponse(raw, response.status);
  },
  async error => {
    if (!error.response) return Promise.reject(error);
    const status = error.response.status || 500;
    const payload = toApiResponse(error.response.data, status);
    if (status === 401) {
      setStoredToken(null);
      const shouldNotify = await expireAuthSession();
      if (shouldNotify) Toast.show({ type: 'error', text1: 'Vui lòng đăng nhập trước.' });
    } else if (status === 403) {
      Toast.show({ type: 'error', text1: 'Bạn không có quyền truy cập' });
    }
    return payload;
  },
);

export default instance;
