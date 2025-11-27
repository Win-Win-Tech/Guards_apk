import httpClient from '../httpClient';
import { AxiosError } from 'axios';

export interface Incident {
  id: number;
  title: string;
  description: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'critical';
  reported_by: number;
  assigned_to?: number;
  location_id?: number;
  created_at: string;
  updated_at: string;
}

export interface CreateIncidentPayload {
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  location_id?: number;
}

export interface UpdateIncidentPayload {
  title?: string;
  description?: string;
  status?: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority?: 'low' | 'medium' | 'high' | 'critical';
  assigned_to?: number;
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

export const getIncidents = async (filters: Record<string, any> = {}): Promise<Incident[]> => {
  try {
    let url = '/incident/';
    const params = new URLSearchParams();

    if (filters.status) params.append('status', filters.status);
    if (filters.priority) params.append('priority', filters.priority);
    if (filters.locationId) params.append('location_id', filters.locationId.toString());
    if (filters.assignedTo) params.append('assigned_to', filters.assignedTo.toString());

    if (params.toString()) {
      url += `?${params.toString()}`;
    }

    const { data } = await httpClient.get<{ data: Incident[] }>(url);
    return Array.isArray(data?.data) ? data.data : [];
  } catch (err: any) {
    handleApiError(err);
    return [];
  }
};

export const getIncidentById = async (id: number): Promise<Incident> => {
  try {
    const { data } = await httpClient.get<{ data: Incident }>(`/incident/${id}/`);
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

export const createIncident = async (payload: CreateIncidentPayload): Promise<Incident> => {
  try {
    const { data } = await httpClient.post<{ data: Incident }>('/incident/', payload);
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Update incident
export const updateIncident = async (id: number, payload: UpdateIncidentPayload): Promise<Incident> => {
  try {
    const { data } = await httpClient.put<{ data: Incident }>(`/incident/${id}/`, payload);
    return data.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Delete incident
export const deleteIncident = async (id: number): Promise<{ success: boolean }> => {
  try {
    const res = await httpClient.delete(`/incident/${id}/`);
    return { success: res.status === 204 };
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Get incidents assigned to current user (My Tickets)
export const getMyTickets = async (filters: Record<string, any> = {}): Promise<Incident[]> => {
  try {
    let url = '/incident/my-tickets/';
    const params = new URLSearchParams();

    if (filters.status) params.append('status', filters.status);
    if (filters.priority) params.append('priority', filters.priority);

    if (params.toString()) {
      url += `?${params.toString()}`;
    }

    const { data } = await httpClient.get<{ data: Incident[] }>(url);
    return Array.isArray(data?.data) ? data.data : [];
  } catch (err: any) {
    handleApiError(err);
    return [];
  }
};

// Get incident dashboard statistics
export const getIncidentStats = async (): Promise<any> => {
  try {
    const { data } = await httpClient.get('/incident/dashboard/');
    return data;
  } catch (err: any) {
    handleApiError(err);
    return null;
  }
};

// Get incidents from dashboard with filters (date, location, status)
export const getIncidentsDashboard = async (filters: Record<string, any> = {}): Promise<any[]> => {
  try {
    let url = '/incident/dashboard/filter/';
    const params = new URLSearchParams();

    // Date filter (today, yesterday, this_week, last_week, this_month, last_month, custom)
    if (filters.dateFilter) params.append('date_filter', filters.dateFilter);

    // Location filter
    if (filters.location && filters.location !== 'All') {
      params.append('location', filters.location.toString());
    }

    // Status filter
    if (filters.status && filters.status !== 'all') {
      params.append('status', filters.status);
    }

    // Custom date range
    if (filters.startDate) params.append('start_date', filters.startDate);
    if (filters.endDate) params.append('end_date', filters.endDate);

    if (params.toString()) {
      url += `?${params.toString()}`;
    }

    const { data } = await httpClient.get(url);
    // Handle different response formats
    if (Array.isArray(data)) {
      return data;
    } else if (data?.data && Array.isArray(data.data)) {
      return data.data;
    } else if (data?.incidents && Array.isArray(data.incidents)) {
      return data.incidents;
    }
    return [];
  } catch (err: any) {
    console.error('Error fetching dashboard incidents:', err);
    handleApiError(err);
    return [];
  }
};

// Get my assigned tickets from dashboard (assigned_to current user)
export const getMyAssignedTicketsDashboard = async (filters: Record<string, any> = {}, signal?: AbortSignal): Promise<any[]> => {
  try {
    let url = '/incident/dashboard/filter/';
    const params = new URLSearchParams();

    // Date filter (today, yesterday, this_week, last_week, this_month, last_month, custom)
    if (filters.dateFilter) params.append('date_filter', filters.dateFilter);

    // Assigned to current user (userId should be passed in filters)
    if (filters.userId) {
      params.append('assigned_to', filters.userId);
    }

    // Status filter
    if (filters.status && filters.status !== 'all') {
      params.append('status', filters.status);
    }

    // Custom date range
    if (filters.startDate) params.append('start_date', filters.startDate);
    if (filters.endDate) params.append('end_date', filters.endDate);

    if (params.toString()) {
      url += `?${params.toString()}`;
    }

    const { data } = await httpClient.get(url, { signal });
    // Handle different response formats
    if (Array.isArray(data)) {
      return data;
    } else if (data?.data && Array.isArray(data.data)) {
      return data.data;
    } else if (data?.incidents && Array.isArray(data.incidents)) {
      return data.incidents;
    }
    return [];
  } catch (err: any) {
    console.error('Error fetching assigned tickets:', err);
    handleApiError(err);
    return [];
  }
};

// Export incidents
export const exportIncidents = async (filters: Record<string, any> = {}): Promise<Blob> => {
  try {
    let url = '/incident/export/';
    const params = new URLSearchParams();

    if (filters.status) params.append('status', filters.status);
    if (filters.priority) params.append('priority', filters.priority);

    if (params.toString()) {
      url += `?${params.toString()}`;
    }

    const response = await httpClient.get(url, { responseType: 'blob' });
    return response.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Resolve incident
export const resolveIncident = async (ticketNumber: string | number, description: string): Promise<any> => {
  try {
    const { data } = await httpClient.post('/incident/resolve/', {
      ticket_number: ticketNumber,
      closure_description: description,
    });
    return data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

// Assign incident
export const assignIncident = async (ticketNumber: string | number, assignedTo: string | number): Promise<any> => {
  try {
    const { data } = await httpClient.post('/incident/assign/', {
      ticket_number: ticketNumber,
      assigned_to: assignedTo,
    });
    return data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};
