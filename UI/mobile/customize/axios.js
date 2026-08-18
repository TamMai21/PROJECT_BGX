import axios from "axios";
import Toast from 'react-native-toast-message';
import {
  Alert
} from 'react-native';
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from '@env';
import { expireAuthSession } from '../utils/authSession';

const instance = axios.create({
  baseURL: API_URL || 'http://192.168.0.252:1014',
  timeout: 8000, // 8 giây timeout - tránh chờ mãi khi server không kết nối được
});


instance.defaults.withCredentials = true;

// 👉 Lấy token đúng lúc gửi request
instance.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('jwt');
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  // try {
  //   const url = new URL(config.baseURL || API_URL);
  //   const origin = `${url.protocol}//${url.hostname}:8081`;
  //   config.headers['Origin'] = origin;
  //   // console.log('config.headers: ', config.headers);
  // } catch (e) {
  //   // fallback cho dev
  //   config.headers['Origin'] = 'http://localhost:8081';
  // }
  return config;

}, (error) => {
  return Promise.reject(error);
});

instance.interceptors.response.use((response) => {
  // status 2xx
  return response.data;
}, async function (err) {
  const status = err && err.response && err.response.status || 500;
  switch (status) {
    case 401: {
      const shouldNotify = await expireAuthSession();
      if (!shouldNotify) return Promise.reject(err);
      Toast.show({
        type: 'error',
        text1: 'Vui lòng đăng nhập trước.',
      });
      return Promise.reject(err);
    }
    case 403: {
      Toast.show({
        type: 'error',
        text1: 'Bạn không có quyền truy cập',
      });
      console.log('unexpected error 403');
      return Promise.reject(err);
    }
    case 400: {
      console.log('unexpected error 400');
      return Promise.reject(err);
    }
    case 404: {
      console.log('unexpected error 404');
      return Promise.reject(err);
    }
    case 409: {
      console.log('unexpected error 409');
      return Promise.reject(err);
    }
    case 422: {
      console.log('unexpected error 422');
      return Promise.reject(err);
    }
    default: {
      console.log('unexpected error default', err);
      return Promise.reject(err);
    }
  }
});

export default instance;
