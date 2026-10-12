import { DeviceEventEmitter } from 'react-native';

export const AUTH_EXPIRED_EVENT = 'auth:expired';
let isExpiring = false;

export const expireAuthSession = async () => {
  if (isExpiring) return false;
  isExpiring = true;
  DeviceEventEmitter.emit(AUTH_EXPIRED_EVENT);
  setTimeout(() => { isExpiring = false; }, 1000);
  return true;
};
