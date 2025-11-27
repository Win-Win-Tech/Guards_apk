import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface DashboardState {
  checkins: any[];
  attendanceReport: any[];
  incidentReport: any[];
  loading: boolean;
  error: null | string;
}

const initialState: DashboardState = {
  checkins: [],
  attendanceReport: [],
  incidentReport: [],
  loading: false,
  error: null,
};

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    setCheckins: (state, action: PayloadAction<any[]>) => {
      state.checkins = action.payload;
      state.error = null;
    },
    setAttendanceReport: (state, action: PayloadAction<any[]>) => {
      state.attendanceReport = action.payload;
      state.error = null;
    },
    setIncidents: (state, action: PayloadAction<any[]>) => {
      state.incidentReport = action.payload;
      state.error = null;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
      state.loading = false;
    },
    clearDashboard: (state) => {
      state.checkins = [];
      state.attendanceReport = [];
      state.incidentReport = [];
      state.error = null;
    },
  },
});

export const {
  setCheckins,
  setAttendanceReport,
  setIncidents,
  setLoading,
  setError,
  clearDashboard,
} = dashboardSlice.actions;

// Thunks
import { AppDispatch, RootState } from './store';
import { getMyAssignedTicketsDashboard } from '../api/incidents';

export const getMyAssignedTickets = (filters: any, signal?: AbortSignal) => async (dispatch: AppDispatch, getState: () => RootState) => {
  try {
    dispatch(setLoading(true));
    const state = getState();
    const userId = state.auth.userId;

    const filtersWithUser = { ...filters, userId };
    const data = await getMyAssignedTicketsDashboard(filtersWithUser, signal);
    dispatch(setIncidents(data));
  } catch (error: any) {
    if (error.name !== 'AbortError' && error.name !== 'CanceledError') {
      dispatch(setError(error.message || 'Failed to fetch tickets'));
    }
  } finally {
    dispatch(setLoading(false));
  }
};

export default dashboardSlice.reducer;
