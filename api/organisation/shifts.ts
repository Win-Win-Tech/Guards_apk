import httpClient from '../httpClient';
import { AxiosError } from 'axios';

export interface Shift {
  id: number;
  name: string;
  start_time: string;
  end_time: string;
  location_id: number;
  is_active: boolean;
  created_at: string;
}

export interface CreateShiftPayload {
  name: string;
  start_time: string;
  end_time: string;
  location_id: number;
}

const handleApiError = (error: AxiosError<any>) => {
  if (error.response?.data?.message) {
    throw new Error(error.response.data.message);
  }
  if (error.response?.data?.detail) {
    throw new Error(error.response.data.detail);
  }
  throw error;
};

// Get all shifts
// Get all shifts
export const getShifts = async (params: Record<string, any> = {}): Promise<Shift[]> => {
  try {
    let url = '/scheduler/shifts/';
    if (params.location_id) {
      url = `/scheduler/shifts/by-location/${params.location_id}/`;
    }
    const { data } = await httpClient.get<{ data: Shift[] }>(url, { params });
    // eslint-disable-next-line no-console
    console.log('[shifts.ts] getShifts raw response:', data);
    // Handle both { data: [...] } and direct array responses
    const result = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
    // eslint-disable-next-line no-console
    console.log('[shifts.ts] getShifts parsed result:', result);
    return result;
  } catch (err: any) {
    console.error('[shifts.ts] getShifts error:', err);
    handleApiError(err);
    return [];
  }
};

// Get shift by ID
export const getShiftById = async (id: number): Promise<Shift> => {
  try {
    const { data } = await httpClient.get<{ data: Shift }>(`/scheduler/shifts/${id}/`);
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Create shift
export const createShift = async (payload: CreateShiftPayload): Promise<Shift> => {
  try {
    const { data } = await httpClient.post<{ data: Shift }>('/scheduler/shifts/', payload);
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Update shift
export const updateShift = async (id: number, payload: Partial<CreateShiftPayload>): Promise<Shift> => {
  try {
    const { data } = await httpClient.put<{ data: Shift }>(`/scheduler/shifts/${id}/`, payload);
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Delete shift
export const deleteShift = async (id: number): Promise<{ success: boolean }> => {
  try {
    const res = await httpClient.delete(`/scheduler/shifts/${id}/`);
    return { success: res.status === 204 };
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Toggle shift active status
export const toggleShiftActive = async (id: number, isActive: boolean): Promise<Shift> => {
  try {
    const { data } = await httpClient.patch<{ data: Shift }>(`/scheduler/shifts/${id}/toggle-active/`, { is_active: isActive });
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};
