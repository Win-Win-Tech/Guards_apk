import httpClient from '../httpClient';
import { AxiosError } from 'axios';

export interface Checkpoint {
  id: number | string;
  name?: string;
  label?: string;
  type?: string;
  data?: string;
  latitude?: number;
  longitude?: number;
  location_id?: number | string;
  location?: string;
  is_active?: boolean;
  is_deleted?: boolean;
  created_at?: string;
  created_on?: string;
  modified_on?: string;
  deleted_on?: string | null;
  created_by?: string | null;
  modified_by?: string | null;
  deleted_by?: string | null;
}

export interface CreateCheckpointPayload {
  name: string;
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

// Get all checkpoints
// Get all checkpoints
export const getCheckpoints = async (params: Record<string, any> = {}): Promise<Checkpoint[]> => {
  try {
    let url = '/organisation/checkpoints/';
    if (params.location_id) {
      url = `/scheduler/checkpoints/by-location/${params.location_id}/`;
    }
    const { data } = await httpClient.get<{ data: Checkpoint[] } | Checkpoint[]>(url, { params });
    console.log('Raw checkpoint API response:', data);

    // Handle both response formats: { data: [...] } or [...]
    if (Array.isArray(data)) {
      console.log('Checkpoints are directly in data array:', data);
      return data;
    } else if (data && Array.isArray(data.data)) {
      console.log('Checkpoints are in data.data:', data.data);
      return data.data;
    }

    console.log('No checkpoints found in response');
    return [];
  } catch (err: any) {
    console.error('Error in getCheckpoints:', err);
    handleApiError(err);
    return [];
  }
};

// Get checkpoints by location
export const getCheckpointsByLocation = async (locationId: number): Promise<Checkpoint[]> => {
  try {
    const { data } = await httpClient.get<{ data: Checkpoint[] }>(`/organisation/checkpoints/?location_id=${locationId}`);
    return Array.isArray(data?.data) ? data.data : [];
  } catch (err: any) {
    handleApiError(err);
    return [];
  }
};

// Get checkpoint by ID
export const getCheckpointById = async (id: number): Promise<Checkpoint> => {
  try {
    const { data } = await httpClient.get<{ data: Checkpoint }>(`/organisation/checkpoints/${id}/`);
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Create checkpoint
export const createCheckpoint = async (payload: CreateCheckpointPayload): Promise<Checkpoint> => {
  try {
    const { data } = await httpClient.post<{ data: Checkpoint }>('/organisation/checkpoints/', payload);
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Update checkpoint
export const updateCheckpoint = async (id: number, payload: Partial<CreateCheckpointPayload>): Promise<Checkpoint> => {
  try {
    const { data } = await httpClient.put<{ data: Checkpoint }>(`/organisation/checkpoints/${id}/`, payload);
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Delete checkpoint
export const deleteCheckpoint = async (id: number): Promise<{ success: boolean }> => {
  try {
    const res = await httpClient.delete(`/organisation/checkpoints/${id}/`);
    return { success: res.status === 204 };
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Toggle checkpoint active status
export const toggleCheckpointActive = async (id: number, isActive: boolean): Promise<Checkpoint> => {
  try {
    const { data } = await httpClient.patch<{ data: Checkpoint }>(`/organisation/checkpoints/${id}/toggle-active/`, { is_active: isActive });
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};
