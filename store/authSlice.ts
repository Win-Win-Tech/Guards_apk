import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { getSessionItem } from '../utils/session';

// Load from AsyncStorage if available
const getInitialState = async () => {
  const accessToken = await getSessionItem('accessToken');
  const refreshToken = await getSessionItem('refreshToken');
  const userId = await getSessionItem('userId');
  const role = await getSessionItem('role');
  const isSuperAdmin = await getSessionItem('isSuperAdmin');
  const locationId = await getSessionItem('locationId');
  const userStr = await getSessionItem('user');

  return {
    accessToken: accessToken || null,
    refreshToken: refreshToken || null,
    userId: userId || null,
    role: role || null,
    locationId: locationId || null,
    isSuperAdmin: isSuperAdmin === 'true',
    isAuthenticated: !!accessToken,
    user: userStr ? JSON.parse(userStr) : null,
  };
};

// For synchronous initialization, we'll use a default state
// and update it in a useEffect
const initialState = {
  accessToken: null as string | null,
  refreshToken: null as string | null,
  userId: null as string | null,
  role: null as string | null,
  locationId: null as string | null,
  isSuperAdmin: false,
  isAuthenticated: false,
  user: null as any,
};

interface LoginPayload {
  access: string;
  refresh: string;
  user_id: string | number;
  role: string;
  location_id?: string | number;
  is_superuser?: boolean;
  user?: any;
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginSuccess: (state, action: PayloadAction<LoginPayload>) => {
      const { access, refresh, user_id, role, location_id, is_superuser, user } = action.payload;
      state.accessToken = access;
      state.refreshToken = refresh;
      state.userId = String(user_id);
      state.role = role;
      state.locationId = location_id ? String(location_id) : null;
      state.isAuthenticated = true;
      state.isSuperAdmin = is_superuser || false;
      state.user = user || null;
    },
    logout: (state) => {
      state.accessToken = null;
      state.refreshToken = null;
      state.userId = null;
      state.role = null;
      state.locationId = null;
      state.isSuperAdmin = false;
      state.isAuthenticated = false;
      state.user = null;
    },
    initializeAuth: (state, action: PayloadAction<typeof initialState>) => {
      return { ...action.payload };
    },
  },
});

export const { loginSuccess, logout, initializeAuth } = authSlice.actions;
export default authSlice.reducer;

