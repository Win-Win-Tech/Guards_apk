import httpClient from '../httpClient';
import { AxiosError } from 'axios';

export interface Assignment {
  id: number;
  user_id: number;
  shift_id: number;
  checkpoint_id: number;
  date: string;
  start_time?: string;
  end_time?: string;
  is_active: boolean;
  created_at: string;
}

export interface CreateAssignmentPayload {
  user_id: number;
  shift_id: number;
  checkpoint_id: number;
  date: string;
  start_time?: string;
  end_time?: string;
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

// Get all assignments
// Get all assignments
export const getAssignments = async (params: Record<string, any> = {}): Promise<Assignment[]> => {
  try {
    let url = '/scheduler/assignments/';
    if (params.user_id) {
      url = `/scheduler/assignments/by-guard/${params.user_id}/`;
    }
    const { data } = await httpClient.get<{ data: Assignment[] } | Assignment[]>(url, { params });
    console.log('Raw assignments API response:', data);

    // Handle both response formats: { data: [...] } or [...]
    if (Array.isArray(data)) {
      console.log('Assignments are directly in data array:', data);
      return data;
    } else if (data && Array.isArray(data.data)) {
      console.log('Assignments are in data.data:', data.data);
      return data.data;
    }

    console.log('No assignments found in response');
    return [];
  } catch (err: any) {
    console.error('Error fetching assignments:', err);
    handleApiError(err);
    return [];
  }
};

// Get assignment by ID
export const getAssignmentById = async (id: number): Promise<Assignment> => {
  try {
    const { data } = await httpClient.get<{ data: Assignment }>(`/scheduler/assignments/${id}/`);
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Create assignment
export const createAssignment = async (payload: CreateAssignmentPayload): Promise<Assignment> => {
  try {
    const { data } = await httpClient.post<{ data: Assignment }>('/scheduler/assignments/', payload);
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Assign shifts (bulk/complex payload)
export const assignShifts = async (payload: any): Promise<any> => {
  try {
    const { data } = await httpClient.post('/scheduler/assignments/', payload);
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Create bulk assignments
export const createBulkAssignments = async (payload: CreateAssignmentPayload[]): Promise<Assignment[]> => {
  try {
    const { data } = await httpClient.post<{ data: Assignment[] }>('/scheduler/assignments/bulk/', { assignments: payload });
    return Array.isArray(data?.data) ? data.data : [];
  } catch (err: any) {
    handleApiError(err);
    return [];
  }
};

// Update assignment
export const updateAssignment = async (id: number, payload: Partial<CreateAssignmentPayload>): Promise<Assignment> => {
  try {
    const { data } = await httpClient.put<{ data: Assignment }>(`/scheduler/assignments/${id}/`, payload);
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Delete assignment
export const deleteAssignment = async (id: number): Promise<{ success: boolean }> => {
  try {
    const res = await httpClient.delete(`/scheduler/assignments/${id}/`);
    return { success: res.status === 204 };
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};


