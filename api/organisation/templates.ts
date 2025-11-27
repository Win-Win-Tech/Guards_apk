import httpClient from '../httpClient';
import { AxiosError } from 'axios';

export interface CheckpointTemplate {
  id: number | string;
  name?: string;
  template_name?: string;
  checkpoints?: Array<{
    checkpoint?: {
      id: number | string;
      label?: string;
      name?: string;
    };
    checkpoint_id?: number | string;
    time?: string;
  }> | number[];
  shift?: number | string;
  location?: number | string;
  is_active?: boolean;
  created_at?: string;
  created_on?: string;
  modified_on?: string;
}

export interface CreateTemplatePayload {
  name: string;
  checkpoints: number[];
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

// Get all checkpoint templates
export const getCheckpointTemplates = async (params: Record<string, any> = {}): Promise<CheckpointTemplate[]> => {
  try {
    let url = '/organisation/checkpoint-templates/';

    // If a location UUID is provided (explicit) or location_id looks like a UUID, use the scheduler by-location endpoint
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const locationUuid = params.location_uuid || (params.location_id && typeof params.location_id === 'string' && uuidRegex.test(params.location_id) ? params.location_id : null);
    if (locationUuid) {
      url = `/scheduler/checkpoint-templates/by-location/${locationUuid}/`;
      const { data } = await httpClient.get<{ data: CheckpointTemplate[] } | CheckpointTemplate[]>(url);
      if (Array.isArray(data)) return data;
      if (data && Array.isArray((data as any).data)) return (data as any).data;
      return [];
    }

    // If both shift_id and location_id are provided, use the scheduler endpoint
    if (params.shift_id && params.location_id) {
      url = `/scheduler/checkpoint-templates/by-shift-location/${params.shift_id}/${params.location_id}/`;
      const { data } = await httpClient.get<{ data: CheckpointTemplate[] } | CheckpointTemplate[]>(url);
      console.log('Raw template API response:', data);

      // Handle both response formats: { data: [...] } or [...]
      if (Array.isArray(data)) {
        console.log('Templates are directly in data array:', data);
        return data;
      } else if (data && Array.isArray(data.data)) {
        console.log('Templates are in data.data:', data.data);
        return data.data;
      }

      console.log('No templates found in response');
      return [];
    }

    // Fallback to the original endpoint with params
    const { data } = await httpClient.get<{ data: CheckpointTemplate[] }>(url, { params });
    return Array.isArray(data?.data) ? data.data : [];
  } catch (err: any) {
    console.error('Error fetching checkpoint templates:', err);
    handleApiError(err);
    return [];
  }
};

// Get template by ID
export const getCheckpointTemplateById = async (id: number): Promise<CheckpointTemplate> => {
  try {
    const { data } = await httpClient.get<{ data: CheckpointTemplate }>(`/organisation/checkpoint-templates/${id}/`);
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Create template
export const createCheckpointTemplate = async (payload: CreateTemplatePayload): Promise<CheckpointTemplate> => {
  try {
    const { data } = await httpClient.post<{ data: CheckpointTemplate }>('/organisation/checkpoint-templates/', payload);
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Update template
export const updateCheckpointTemplate = async (id: number, payload: Partial<CreateTemplatePayload>): Promise<CheckpointTemplate> => {
  try {
    const { data } = await httpClient.put<{ data: CheckpointTemplate }>(`/organisation/checkpoint-templates/${id}/`, payload);
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Delete template
export const deleteCheckpointTemplate = async (id: number): Promise<{ success: boolean }> => {
  try {
    const res = await httpClient.delete(`/organisation/checkpoint-templates/${id}/`);
    return { success: res.status === 204 };
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Toggle template active status
export const toggleCheckpointTemplateActive = async (id: number, isActive: boolean): Promise<CheckpointTemplate> => {
  try {
    const { data } = await httpClient.patch<{ data: CheckpointTemplate }>(`/organisation/checkpoint-templates/${id}/toggle-active/`, { is_active: isActive });
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};
