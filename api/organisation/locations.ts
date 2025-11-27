import httpClient from '../httpClient';
import { AxiosError } from 'axios';

export interface Location {
  id: number;
  name: string;
  address: string;
  city: string;
  state: string;
  zip_code: string;
  country: string;
  is_active: boolean;
  created_at: string;
}

export interface CreateLocationPayload {
  name: string;
  address: string;
  city: string;
  state: string;
  zip_code: string;
  country: string;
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

// Get all locations
export const getLocations = async (params: Record<string, any> = {}): Promise<Location[]> => {
  try {
    const { data } = await httpClient.get<{ data: Location[] }>('/scheduler/locations/', { params });
    // eslint-disable-next-line no-console
    console.log('[locations.ts] getLocations raw response:', data);
    // Handle both { data: [...] } and direct array responses
    const result = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
    // eslint-disable-next-line no-console
    console.log('[locations.ts] getLocations parsed result:', result);
    return result;
  } catch (err: any) {
    console.error('[locations.ts] getLocations error:', err);
    handleApiError(err);
    return [];
  }
};

// Get location by ID
export const getLocationById = async (id: number): Promise<Location> => {
  try {
    const { data } = await httpClient.get<{ data: Location }>(`/scheduler/locations/${id}/`);
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Create location
export const createLocation = async (payload: CreateLocationPayload): Promise<Location> => {
  try {
    const { data } = await httpClient.post<{ data: Location }>('/scheduler/locations/', payload);
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Update location
export const updateLocation = async (id: number, payload: Partial<CreateLocationPayload>): Promise<Location> => {
  try {
    const { data } = await httpClient.put<{ data: Location }>(`/scheduler/locations/${id}/`, payload);
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Delete location
export const deleteLocation = async (id: number): Promise<{ success: boolean }> => {
  try {
    const res = await httpClient.delete(`/scheduler/locations/${id}/`);
    return { success: res.status === 204 };
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Toggle location active status
export const toggleLocationActive = async (id: number, isActive: boolean): Promise<Location> => {
  try {
    const { data } = await httpClient.patch<{ data: Location }>(`/scheduler/locations/${id}/toggle-active/`, { is_active: isActive });
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};
