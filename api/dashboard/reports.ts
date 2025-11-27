import httpClient from '../httpClient';
import { AxiosError } from 'axios';

interface CheckinReport {
  id: number;
  user_id: number;
  checkpoint_id: number;
  check_in_time: string;
  check_out_time?: string;
  status: 'present' | 'absent' | 'late' | 'on_time';
  location_name?: string;
  user_name?: string;
  checkpoint_name?: string;
  delay?: number;
}

interface AttendanceReport {
  id: number;
  user_id: number;
  user_name: string;
  date: string;
  status: 'present' | 'absent' | 'late';
  check_in_time?: string;
  check_out_time?: string;
  duration?: number;
  location_name?: string;
}

interface MonthlyAttendanceSummary {
  employee_id: number;
  employee_name: string;
  present: number;
  absent: number;
  late: number;
  total_days: number;
  attendance_rate: number;
}

interface IncidentReport {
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

const handleApiError = (error: AxiosError<any>) => {
  if (error.response?.data?.message) {
    throw new Error(error.response.data.message);
  }
  if (error.response?.data?.detail) {
    throw new Error(error.response.data.detail);
  }
  throw error;
};

const fetchAllPages = async (initialUrl: string): Promise<any[]> => {
  const results: any[] = [];
  let url: string | null = initialUrl;
  try {
    while (url) {
      const resp: { data: any } = await httpClient.get<any>(url);
      const data: any = resp.data;
      if (Array.isArray(data)) {
        results.push(...data);
        break;
      }
      if (data && Array.isArray(data.results)) {
        results.push(...data.results);
        url = data.next || null;
      } else {
        break;
      }
    }
  } catch (err) {
    throw err;
  }
  return results;
};

export const getCheckinReport = async (filters: Record<string, any> = {}): Promise<CheckinReport[]> => {
  try {
    const { filter = 'today', startDate, endDate, userId, locationId, shiftId, status } = filters;

    let url = `/dashboard/dashboard-checkin-report/?filter=${filter}`;
    if (filter === 'custom' && startDate && endDate) {
      url += `&start_date=${startDate}&end_date=${endDate}`;
    }
    if (userId) {
      url += `&user_id=${userId}`;
    }
    if (locationId) {
      url += `&location_id=${locationId}`;
    }
    if (shiftId) {
      url += `&shift_id=${shiftId}`;
    }
    if (status && status !== 'all') {
      url += `&status=${status}`;
    }

    const resp: { data: any } = await httpClient.get<any>(url);
    const data: any = resp.data;
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.results)) {
      return await fetchAllPages(url);
    }
    return [];
  } catch (err: any) {
    handleApiError(err);
    return [];
  }
};

export const exportCheckinReport = async (filters: Record<string, any> = {}): Promise<Blob> => {
  try {
    const { filter = 'today', startDate, endDate, userId, locationId, shiftId } = filters;

    let url = `/dashboard/dashboard-checkin-report-excel/?filter=${filter}`;
    if (filter === 'custom' && startDate && endDate) {
      url += `&start_date=${startDate}&end_date=${endDate}`;
    }
    if (userId) {
      url += `&user_id=${userId}`;
    }
    if (locationId) {
      url += `&location_id=${locationId}`;
    }
    if (shiftId) {
      url += `&shift_id=${shiftId}`;
    }

    const response = await httpClient.get(url, { responseType: 'blob' });
    return response.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

export const getAttendanceReport = async (filters: Record<string, any> = {}): Promise<AttendanceReport[]> => {
  try {
    const { dateFilter = 'today', locationId, status, guardId, shiftId, startDate, endDate } = filters;

    let url = `/dashboard/api/attendance/?date_filter=${dateFilter}`;
    if (dateFilter === 'custom' && startDate && endDate) {
      url += `&start_date=${startDate}&end_date=${endDate}`;
    }
    if (locationId) {
      url += `&location=${locationId}`;
    }
    if (status && status !== 'all') {
      url += `&status=${status}`;
    }
    if (guardId) {
      url += `&guard=${guardId}`;
    }
    if (shiftId) {
      url += `&shift=${shiftId}`;
    }
    if (filters.defaulters) {
      url += `&defaulters=${filters.defaulters}`;
    }

    const resp: { data: any } = await httpClient.get<any>(url);
    const data: any = resp.data;
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.results)) {
      return await fetchAllPages(url);
    }
    return [];
  } catch (err: any) {
    handleApiError(err);
    return [];
  }
};

export const exportAttendanceReport = async (filters: Record<string, any> = {}): Promise<Blob> => {
  try {
    const { dateFilter = 'today', locationId, status, guardId, shiftId, startDate, endDate } = filters;

    let url = `/dashboard/api/attendance/export/?date_filter=${dateFilter}`;
    if (dateFilter === 'custom' && startDate && endDate) {
      url += `&start_date=${startDate}&end_date=${endDate}`;
    }
    if (locationId) {
      url += `&location=${locationId}`;
    }
    if (status && status !== 'all') {
      url += `&status=${status}`;
    }
    if (guardId) {
      url += `&guard=${guardId}`;
    }
    if (shiftId) {
      url += `&shift=${shiftId}`;
    }
    if (filters.defaulters) {
      url += `&defaulters=${filters.defaulters}`;
    }

    const response = await httpClient.get(url, { responseType: 'blob' });
    return response.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

export const getMonthlyAttendanceSummary = async (filters: Record<string, any> = {}): Promise<MonthlyAttendanceSummary[]> => {
  try {
    const { locationId, userId, month, startDate, endDate } = filters;

    let url = '/dashboard/attendance-summary/summary/';
    const params = new URLSearchParams();

    if (locationId) params.append('location_id', locationId.toString());
    if (userId) params.append('user_id', userId.toString());
    if (month) params.append('month', month);
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);

    if (params.toString()) {
      url += `?${params.toString()}`;
    }

    const resp = await httpClient.get(url);
    const data = resp.data;
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.results)) {
      return await fetchAllPages(url);
    }
    return Array.isArray(data) ? data : [];
  } catch (err: any) {
    handleApiError(err);
    return [];
  }
};

export const exportMonthlyAttendanceSummary = async (filters: Record<string, any> = {}): Promise<Blob> => {
  try {
    const { locationId, userId, month, startDate, endDate } = filters;

    let url = '/dashboard/attendance-excel/export_excel/';
    const params = new URLSearchParams();

    if (locationId) params.append('location_id', locationId.toString());
    if (userId) params.append('user_id', userId.toString());
    if (month) params.append('month', month);
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);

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

export const getMonthlyLocationSummary = async (locationId: string | number, year: number, month: number): Promise<any> => {
  try {
    const url = `/scheduler/assignments/monthly-location-summary/${locationId}/${year}/${month}/`;
    const { data } = await httpClient.get(url);
    return data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

export const exportMonthlyLocationSummary = async (locationId: string | number, year: number, month: number): Promise<Blob> => {
  try {
    const url = `/scheduler/assignments/monthly-location-summary-excel/${locationId}/${year}/${month}/`;
    const response = await httpClient.get(url, { responseType: 'blob' });
    return response.data;
  } catch (err: any) {
    handleApiError(err);
    throw err;
  }
};

export const getIncidentReport = async (filters: Record<string, any> = {}): Promise<IncidentReport[]> => {
  try {
    let url = '/incidents/';
    const params = new URLSearchParams();

    if (filters.status) params.append('status', filters.status);
    if (filters.priority) params.append('priority', filters.priority);
    if (filters.locationId) params.append('location_id', filters.locationId.toString());
    if (filters.assignedTo) params.append('assigned_to', filters.assignedTo.toString());

    if (params.toString()) {
      url += `?${params.toString()}`;
    }

    const { data } = await httpClient.get<IncidentReport[]>(url);
    return Array.isArray(data) ? data : [];
  } catch (err: any) {
    handleApiError(err);
    return [];
  }
};
