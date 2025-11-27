
const DEFAULT_DEV_URL = 'http://147.93.27.224:8001';
const DEFAULT_PROD_URL = 'http://147.93.27.224:8001';

export const API_BASE_URL = (
  ((globalThis as any).process?.env?.EXPO_PUBLIC_API_BASE) ||
  DEFAULT_PROD_URL 
).replace(/\/$/, '');

export const AUTH_STORAGE_KEY = 'gtms_auth';

export default API_BASE_URL;
