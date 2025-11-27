import axios, { AxiosInstance, AxiosError } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AUTH_STORAGE_KEY } from '../config/apiConfig';

const BASE_URL = 'http://147.93.27.224:8001';
// const BASE_URL = 'http://localhost:8000';

const httpClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

let logoutCallback: (() => void) | null = null;
let cachedToken: string | null = null; 

export const registerLogoutCallback = (callback: () => void) => {
  logoutCallback = callback;
};

export const setCachedToken = (token: string | null) => {
  cachedToken = token;
  if (token) {
    const scheme = typeof token === 'string' && token.includes('.') ? 'Bearer' : 'Token';
    const authValue = `${scheme} ${token}`;
    httpClient.defaults.headers.common.Authorization = authValue;
    console.log('[httpClient] setCachedToken: set Authorization to', authValue.substring(0, 50) + '...');
  } else {
    delete httpClient.defaults.headers.common.Authorization;
    console.log('[httpClient] setCachedToken: cleared Authorization header');
  }
};

httpClient.interceptors.request.use(
  (config: any) => {
    try {
      if (!config.headers.Authorization && !config.headers.authorization && cachedToken) {
        const scheme = typeof cachedToken === 'string' && cachedToken.includes('.') ? 'Bearer' : 'Token';
        config.headers.Authorization = `${scheme} ${cachedToken}`;
      }

      console.log('[httpClient] Request', config.method?.toUpperCase(), config.url, 'Auth:', config.headers?.Authorization?.substring(0, 50) + '...');
    } catch (error) {
      console.error('Error in request interceptor:', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

httpClient.interceptors.response.use(
  (response: any) => response,
  async (error: AxiosError<any>) => {
    if (error.response?.status === 401) {
      console.warn('[httpClient] Received 401 Unauthorized for', error.config?.url);
      try {
        await AsyncStorage.removeItem(AUTH_STORAGE_KEY);

        await AsyncStorage.multiRemove([
          'accessToken',
          'refreshToken',
          'userId',
          'role',
          'isSuperAdmin',
          'locationId',
          'user',
        ]);

        if (logoutCallback) {
          logoutCallback();
        }
      } catch (storageError) {
        console.error('Error clearing storage after 401:', storageError);
      }
    }

    return Promise.reject(error);
  }
);

export default httpClient;
