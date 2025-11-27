import AsyncStorage from '@react-native-async-storage/async-storage';
import { AUTH_STORAGE_KEY } from '../config/apiConfig';

export interface AuthData {
  token?: string | null;
  access?: string | null;
  refresh?: string;
  user_id?: string | number;
  userId?: string | number;
  role?: string;
  location_id?: string | number;
  location?: string;
  is_superuser?: boolean;
  isSuperAdmin?: boolean;
  user?: any;
  name?: string;
  email?: string;
  id?: string | number;
  phone_no?: string;
}

// Get auth data from AsyncStorage
export const getAuthData = async (): Promise<AuthData | null> => {
  try {
    const data = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
    if (data) {
      return JSON.parse(data);
    }
    return null;
  } catch (error) {
    console.error('Error getting auth data:', error);
    return null;
  }
};

// Set auth data to AsyncStorage
export const setAuthData = async (data: AuthData): Promise<void> => {
  try {
    await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Error setting auth data:', error);
    throw error;
  }
};

// Clear auth data from AsyncStorage
export const clearAuthData = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
    // Also clear individual session storage items for compatibility
    await AsyncStorage.multiRemove([
      'accessToken',
      'refreshToken',
      'userId',
      'role',
      'isSuperAdmin',
      'locationId',
      'user',
    ]);
  } catch (error) {
    console.error('Error clearing auth data:', error);
  }
};

// Helper to get individual session storage items (for compatibility with frontend)
export const getSessionItem = async (key: string): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem(key);
  } catch (error) {
    console.error(`Error getting session item ${key}:`, error);
    return null;
  }
};

// Helper to set individual session storage items (for compatibility with frontend)
export const setSessionItem = async (key: string, value: string): Promise<void> => {
  try {
    await AsyncStorage.setItem(key, value);
  } catch (error) {
    console.error(`Error setting session item ${key}:`, error);
  }
};

