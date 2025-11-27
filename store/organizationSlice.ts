import { createSlice, PayloadAction } from '@reduxjs/toolkit';

const initialState = {
  orgList: [] as any[],
  checkpointList: [] as any[],
  shiftsList: [] as any[],
  loading: false,
  error: null as string | null,
};

const orgSlice = createSlice({
  name: 'org',
  initialState,
  reducers: {
    setOrg: (state, action: PayloadAction<any[]>) => {
      state.orgList = action.payload;
      state.loading = false;
      state.error = null;
    },
    setCheckpoint: (state, action: PayloadAction<any[]>) => {
      state.checkpointList = action.payload;
      state.loading = false;
      state.error = null;
    },
    setShift: (state, action: PayloadAction<any[]>) => {
      state.shiftsList = action.payload;
      state.loading = false;
      state.error = null;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
      state.loading = false;
    },
  },
});

export const { setOrg, setLoading, setError, setCheckpoint, setShift } = orgSlice.actions;
export default orgSlice.reducer;

