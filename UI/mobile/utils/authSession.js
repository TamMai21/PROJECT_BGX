import { DeviceEventEmitter } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const AUTH_EXPIRED_EVENT = 'auth:expired';

let isExpiring = false;

export const expireAuthSession = async () => {
  if (isExpiring) return false;
  isExpiring = true;

  try {
    await AsyncStorage.removeItem('jwt');
  } finally {
    DeviceEventEmitter.emit(AUTH_EXPIRED_EVENT);
    setTimeout(() => {
      isExpiring = false;
    }, 1000);
  }
  return true;
};
