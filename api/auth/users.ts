import httpClient from '../httpClient';
import { AxiosError } from 'axios';

interface LoginResponse {
  access: string;
  refresh?: string;
  user: {
    id: number;
    email: string;
    phone: string;
    name: string;
    role: string;
    is_superadmin: boolean;
    location_id?: number;
  };
}

interface User {
  id: number;
  email: string;
  phone: string;
  name: string;
  role: string;
  is_superadmin: boolean;
  location_id?: number;
  location?: {
    id: number;
    name: string;
  };
  is_active?: boolean;
  organization_id?: number;
}

interface CreateUserPayload {
  email: string;
  phone: string;
  name: string;
  password: string;
  role: string;
  organization_id?: number;
  location_id?: number;
}

interface EditUserPayload {
  email?: string;
  phone?: string;
  name?: string;
  password?: string;
  role?: string;
  organization_id?: number;
  location_id?: number;
}

const handleApiError = (error: AxiosError<any>) => {
  if (error.response?.data?.message) {
    return { error: error.response.data.message };
  }
  if (error.response?.data?.detail) {
    return { error: error.response.data.detail };
  }
  if (error.message) {
    return { error: error.message };
  }
  return { error: 'An error occurred' };
};

export const loginUser = async (formData: { email: string; password: string }) => {
  try {
    const { data } = await httpClient.post<{ data: LoginResponse }>('/auth/login/', formData);
    return data.data;
  } catch (err: any) {
    throw handleApiError(err);
  }
};

export const getUsers = async (params: Record<string, any> = {}) => {
  try {
    const { data } = await httpClient.get<{ data: User[] }>('/auth/users/list', { params });
    return data.data;
  } catch (err: any) {
    throw handleApiError(err);
  }
};

export const createUser = async (formData: CreateUserPayload) => {
  try {
    const { data } = await httpClient.post<{ data: User }>('/auth/users/', formData);
    return data.data;
  } catch (err: any) {
    throw handleApiError(err);
  }
};

export const getUserById = async (id: number | string) => {
  try {
    const { data } = await httpClient.get<{ data: User }>(`/auth/users/${id}/detail/`);
    return data.data;
  } catch (err: any) {
    throw handleApiError(err);
  }
};

export const editUser = async (id: number, formData: EditUserPayload) => {
  try {
    const { data } = await httpClient.put<{ data: User }>(`/auth/users/${id}/`, formData);
    return data.data;
  } catch (err: any) {
    throw handleApiError(err);
  }
};

export const deleteUser = async (id: number) => {
  try {
    const res = await httpClient.delete(`/auth/users/${id}/delete/`);
    if (res.status === 204) return { success: true };
    return { success: false, message: 'Failed to delete user' };
  } catch (err: any) {
    throw handleApiError(err);
  }
};

export const toggleUserActive = async (id: number, isActive: boolean) => {
  try {
    const { data } = await httpClient.patch<{ data: User }>(`/auth/users/${id}/toggle-active/`, { is_active: isActive });
    return data.data;
  } catch (err: any) {
    throw handleApiError(err);
  }
};

export const getUsersBasedOnUserRole = async (role: string) => {
  try {
    const { data } = await httpClient.get<{ data: User[] }>(`/auth/users/list?user-role=${role}`);
    return data.data;
  } catch (err: any) {
    throw handleApiError(err);
  }
};

export const getUsersForAssignment = async (selectedLocationId?: number) => {
  try {
    const params = new URLSearchParams();
    params.append('roles', 'so');
    params.append('roles', 'fo');

    if (selectedLocationId) {
      params.append('location_id', selectedLocationId.toString());
    }

    const { data } = await httpClient.get<User[]>(`/users/by-role/?${params.toString()}`);
    return data || [];
  } catch (err: any) {
    console.error('Error fetching users for assignment:', err);
    return [];
  }
};
