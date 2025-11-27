import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Modal, TextInput, FlatList, Alert, ActivityIndicator, Platform } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import Dropdown, { DropdownOption } from '../../components/Dropdown';
import { getLocations } from '../../api/organisation/locations';
import { getUsers } from '../../api/auth/users';
import { getShifts } from '../../api/organisation/shifts';
import { useAuth } from '../../hooks/useAuth';
import * as reportApi from '../../api/dashboard/reports';

const COLORS = {
  primary: '#6366f1',
  primaryLight: '#eef2ff',
  primaryDark: '#4f46e5',
  
  background: '#f8fafc',
  surface: '#ffffff',
  surfaceElevated: '#fefefe',
  
  text: '#0f172a',
  textSecondary: '#64748b',
  textTertiary: '#94a3b8',
  
  success: '#10b981',
  successLight: '#d1fae5',
  successBg: '#ecfdf5',
  
  warning: '#f59e0b',
  warningLight: '#fef3c7',
  warningBg: '#fffbeb',
  
  error: '#ef4444',
  errorLight: '#fee2e2',
  errorBg: '#fef2f2',
  
  info: '#3b82f6',
  infoLight: '#dbeafe',
  infoBg: '#eff6ff',
  
  accent: '#ec4899',
  accentLight: '#fce7f3',
  
  border: '#e2e8f0',
  borderLight: '#f1f5f9',
  grey: '#475569',
  greyLight: '#cbd5e1',
};

const StatusChip = ({ status }: { status: string }) => {
  let bgColor = COLORS.successBg;
  let textColor = COLORS.success;
  let iconName = 'check-circle';
  
  const statusLower = status.toLowerCase();
  
  if (statusLower === 'present' || statusLower === 'on_time') {
    bgColor = COLORS.successBg;
    textColor = COLORS.success;
    iconName = 'check-circle';
  } else if (statusLower === 'absent') {
    bgColor = COLORS.errorBg;
    textColor = COLORS.error;
    iconName = 'cancel';
  } else if (statusLower === 'late') {
    bgColor = COLORS.warningBg;
    textColor = COLORS.warning;
    iconName = 'access-time';
  } else if (statusLower === 'checked_out') {
    bgColor = COLORS.infoBg;
    textColor = COLORS.info;
    iconName = 'logout';
  }
  
  return (
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 20,
      backgroundColor: bgColor,
      gap: 4,
    }}>
      <MaterialIcons name={iconName} size={14} color={textColor} />
      <Text style={{ 
        color: textColor, 
        fontWeight: '600', 
        fontSize: 12,
        textTransform: 'capitalize',
      }}>
        {status}
      </Text>
    </View>
  );
};

interface AttendanceReportProps {
  data?: any[];
  isLoading?: boolean;
}

const AttendanceReportComponent: React.FC<AttendanceReportProps> = ({ data = [], isLoading = false }) => {
  const { role, locationId, isSuperAdmin, isAdmin } = useAuth();
  const canViewAllLocations = Boolean(isAdmin);

  const [reportData, setReportData] = useState<any[]>(data || []);
  const [reportLoading, setReportLoading] = useState(false);

  const [filterLocation, setFilterLocation] = useState<string | number>('');
  const [filterGuard, setFilterGuard] = useState('');
  const [filterShift, setFilterShift] = useState('');
  const [filterDateRange, setFilterDateRange] = useState('today');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showNotCheckedOut, setShowNotCheckedOut] = useState(false);

  const [locations, setLocations] = useState<DropdownOption[]>([]);
  const [guards, setGuards] = useState<DropdownOption[]>([]);
  const [shifts, setShifts] = useState<DropdownOption[]>([]);
  const [loadingDropdowns, setLoadingDropdowns] = useState(false);

  useEffect(() => {
    const loadLocations = async () => {
      try {
        setLoadingDropdowns(true);
        const res = await getLocations();
        if (res?.length) {
          const locationOptions = res.map((org: any) => ({
            label: org.name,
            value: org.id,
          }));

          if (canViewAllLocations) {
            setLocations(locationOptions);
          } else {
            const matched = locationOptions.find((l) => String(l.value) === String(locationId));
            if (matched) setLocations([matched]);
            else setLocations([{ label: 'My Location', value: locationId || '' }]);
          }

          if (!canViewAllLocations && locationId && !filterLocation) {
            setFilterLocation(locationId);
          }
        }
      } catch (error) {
        console.error('Error loading locations:', error);
      } finally {
        setLoadingDropdowns(false);
      }
    };

    loadLocations();
  }, [canViewAllLocations, locationId]);

  useEffect(() => {
    const loadGuards = async () => {
      try {
        setLoadingDropdowns(true);
        
        let locId: any = undefined;
        if (canViewAllLocations) {
          locId = filterLocation ? filterLocation : undefined;
        } else {
          locId = filterLocation || locationId;
        }

        const params: any = { role: 'guard' };
        if (locId) {
          params.location_id = locId;
        }

        const res = await getUsers(params);
        if (res?.length) {
          const guardOptions = res.map((user: any) => ({
            label: user.name,
            value: user.id,
          }));
          setGuards(guardOptions);
        } else {
          setGuards([]);
        }
      } catch (error) {
        console.error('Error loading guards:', error);
        setGuards([]);
      } finally {
        setLoadingDropdowns(false);
      }
    };

    loadGuards();
  }, [filterLocation, locationId]);

  useEffect(() => {
    const loadShifts = async () => {
      try {
        setLoadingDropdowns(true);
        const locId = filterLocation || locationId;
        const params: any = {};
        if (locId) {
          params.location_id = locId;
        }

        const res = await getShifts(params);
        if (res?.length) {
          const shiftOptions = res.map((shift: any) => ({
            label: shift.name || shift.shift_name || `${shift.start_time || ''} - ${shift.end_time || ''}`,
            value: shift.id,
          }));
          setShifts(shiftOptions);
        } else {
          setShifts([]);
        }
      } catch (error) {
        console.error('Error loading shifts:', error);
        setShifts([]);
      } finally {
        setLoadingDropdowns(false);
      }
    };

    loadShifts();
  }, [filterLocation, locationId]);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        setReportLoading(true);

        const params: Record<string, any> = {};
        params.dateFilter = filterDateRange || 'today';

        if (filterLocation) params.locationId = filterLocation;
        else if (!canViewAllLocations && locationId) params.locationId = locationId;

        if (filterGuard) params.guardId = filterGuard;
        if (filterShift) params.shiftId = filterShift;
        if (filterStatus && filterStatus !== 'all') params.status = filterStatus;
        if (showNotCheckedOut) params.defaulters = 'true';

        const resp = await reportApi.getAttendanceReport(params);
        if (Array.isArray(resp)) {
          setReportData(resp);
        } else {
          setReportData([]);
        }
      } catch (err) {
        console.error('Error fetching attendance report:', err);
        setReportData([]);
      } finally {
        setReportLoading(false);
      }
    };

    fetchReport();
  }, [filterLocation, filterGuard, filterShift, filterDateRange, filterStatus, showNotCheckedOut, locationId, canViewAllLocations]);

  const handleExport = async () => {
    try {
      const params: Record<string, any> = {};
      params.dateFilter = filterDateRange || 'today';
      if (filterLocation) params.locationId = filterLocation;
      else if (!canViewAllLocations && locationId) params.locationId = locationId;
      if (filterGuard) params.guardId = filterGuard;
      if (filterShift) params.shiftId = filterShift;
      if (filterStatus && filterStatus !== 'all') params.status = filterStatus;
      if (showNotCheckedOut) params.defaulters = 'true';

      await reportApi.exportAttendanceReport(params);
      Alert.alert('Success', 'Report exported successfully');
    } catch (err) {
      console.error('Export failed:', err);
      Alert.alert('Error', 'Failed to export report');
    }
  };

  const renderCard = ({ item }: { item: any }) => {
    const checkInTime = item.checkin_time
      ? new Date(item.checkin_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : '—';
    const checkOutTime = item.checkout_time
      ? new Date(item.checkout_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : '—';
    const dateStr = item.checkin_time
      ? new Date(item.checkin_time).toLocaleDateString('en-GB')
      : '—';

    let duration = '—';
    if (item.checkin_time && item.checkout_time) {
      const start = new Date(item.checkin_time).getTime();
      const end = new Date(item.checkout_time).getTime();
      const diffMs = end - start;
      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      duration = `${hours}h ${minutes}m`;
    }

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <View style={styles.avatarCircle}>
              <MaterialIcons name="person" size={24} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{item.guard_name || item.guard || 'Unknown Guard'}</Text>
              <View style={styles.locationRow}>
                <MaterialIcons name="location-on" size={14} color={COLORS.accent} />
                <Text style={styles.cardSubtitle}>{item.location_name || item.org_location || 'Unknown Location'}</Text>
              </View>
            </View>
          </View>
          <StatusChip status={item.status || 'Unknown'} />
        </View>

        <View style={styles.cardDivider} />

        <View style={styles.cardMetaRow}>
          <View style={styles.metaItem}>
            <View style={styles.metaIconContainer}>
              <MaterialIcons name="event" size={16} color={COLORS.info} />
            </View>
            <Text style={styles.metaText}>{dateStr}</Text>
          </View>
          <View style={styles.metaItem}>
            <View style={styles.metaIconContainer}>
              <MaterialIcons name="schedule" size={16} color={COLORS.accent} />
            </View>
            <Text style={styles.metaText}>{item.shift_name || item.shift || 'N/A'}</Text>
          </View>
        </View>

        <View style={styles.timeGrid}>
          <View style={styles.timeItem}>
            <View style={[styles.timeIconBadge, { backgroundColor: COLORS.successBg }]}>
              <MaterialIcons name="login" size={18} color={COLORS.success} />
            </View>
            <Text style={styles.timeLabel}>Check-in</Text>
            <Text style={styles.timeValue}>{checkInTime}</Text>
          </View>
          
          <View style={styles.timeDivider} />
          
          <View style={styles.timeItem}>
            <View style={[styles.timeIconBadge, { backgroundColor: COLORS.warningBg }]}>
              <MaterialIcons name="logout" size={18} color={COLORS.warning} />
            </View>
            <Text style={styles.timeLabel}>Check-out</Text>
            <Text style={styles.timeValue}>{checkOutTime}</Text>
          </View>
          
          <View style={styles.timeDivider} />
          
          <View style={styles.timeItem}>
            <View style={[styles.timeIconBadge, { backgroundColor: COLORS.primaryLight }]}>
              <MaterialIcons name="timer" size={18} color={COLORS.primary} />
            </View>
            <Text style={styles.timeLabel}>Duration</Text>
            <Text style={[styles.timeValue, { color: COLORS.primary, fontWeight: '700' }]}>{duration}</Text>
          </View>
        </View>
      </View>
    );
  };

  const dateRangeOptions: DropdownOption[] = [
    { label: 'Today', value: 'today' },
    { label: 'This Week', value: 'week' },
    { label: 'This Month', value: 'month' },
    { label: 'Custom', value: 'custom' },
  ];

  const statusOptions: DropdownOption[] = [
    { label: 'All Status', value: 'all' },
    { label: 'Present', value: 'present' },
    { label: 'Late', value: 'late' },
    { label: 'Absent', value: 'absent' },
    { label: 'Checked Out', value: 'checked_out' },
  ];

  const renderHeader = () => (
    <View style={{ gap: 20, marginBottom: 20 }}>
      <View style={styles.headerSection}>
        <View style={styles.headerContent}>
          <View style={styles.headerIconContainer}>
            <MaterialIcons name="assignment" size={28} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.screenTitle}>Attendance Report</Text>
            <Text style={styles.screenSubtitle}>Track guard check-in and check-out records</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.exportButton} onPress={handleExport}>
          <MaterialIcons name="file-download" size={20} color="#fff" />
          <Text style={styles.exportButtonText}>Export</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filtersContainer}>
        <View style={styles.filterHeader}>
          <View style={styles.filterHeaderIcon}>
            <MaterialIcons name="tune" size={20} color={COLORS.primary} />
          </View>
          <Text style={styles.filterTitle}>Filters</Text>
        </View>

        <View style={styles.filterInputsWrapper}>
          <View style={styles.filterRow}>
            <View style={styles.filterCol}>
              <Dropdown
                label="Location"
                value={filterLocation}
                onValueChange={setFilterLocation}
                options={canViewAllLocations ? [{ label: 'All Locations', value: '' }, ...locations] : locations}
                icon="location-on"
                disabled={false}
              />
            </View>
            <View style={styles.filterCol}>
              <Dropdown
                label="Time Period"
                value={filterDateRange}
                onValueChange={(value: string | number) => setFilterDateRange(String(value))}
                options={dateRangeOptions}
                icon="event"
              />
            </View>
          </View>

          <View style={styles.filterRow}>
            <View style={styles.filterCol}>
              {loadingDropdowns ? (
                <View style={styles.filterInput}>
                  <ActivityIndicator size="small" color={COLORS.primary} />
                </View>
              ) : (
                <Dropdown
                  label="Guard"
                  value={filterGuard}
                  onValueChange={(value) => setFilterGuard(String(value))}
                  options={[{ label: 'All Guards', value: '' }, ...guards]}
                  icon="person"
                />
              )}
            </View>
            <View style={styles.filterCol}>
              <Dropdown
                label="Shift"
                value={filterShift}
                onValueChange={(value) => setFilterShift(String(value))}
                options={[{ label: 'All Shifts', value: '' }, ...shifts]}
                icon="schedule"
              />
            </View>
          </View>

          <View style={styles.filterRow}>
            <View style={styles.filterCol}>
              <Dropdown
                label="Status"
                value={filterStatus}
                onValueChange={(value) => setFilterStatus(String(value))}
                options={statusOptions}
                icon="info"
              />
            </View>
            <View style={[styles.filterCol, { justifyContent: 'center' }]}>
              <TouchableOpacity
                style={styles.checkboxContainer}
                onPress={() => setShowNotCheckedOut(!showNotCheckedOut)}
                activeOpacity={0.7}
              >
                <View style={[styles.checkbox, showNotCheckedOut && styles.checkboxActive]}>
                  {showNotCheckedOut && (
                    <MaterialIcons name="check" size={16} color="#fff" />
                  )}
                </View>
                <Text style={styles.checkboxLabel}>Not Checked Out</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.recordCount}>
            <View style={styles.recordCountIcon}>
              <MaterialIcons name="receipt-long" size={18} color={COLORS.primary} />
            </View>
            <Text style={styles.recordCountText}>
              Total Records: <Text style={styles.recordCountValue}>{reportData.length}</Text>
            </Text>
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {(isLoading || reportLoading) && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading attendance data...</Text>
        </View>
      )}

      <FlatList
        data={reportData}
        renderItem={renderCard}
        keyExtractor={(item, index) => (item.id ? item.id.toString() : index.toString())}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <MaterialIcons name="event-busy" size={64} color={COLORS.greyLight} />
            </View>
            <Text style={styles.emptyStateTitle}>No Records Found</Text>
            <Text style={styles.emptyStateText}>No attendance records match your current filters</Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

import { StyleSheet } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  loadingContainer: {
    padding: 32,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  headerSection: {
    gap: 16,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: -0.5,
  },
  screenSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
    fontWeight: '400',
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.primary,
        shadowOpacity: 0.3,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
      },
      android: {
        elevation: 4,
      },
    }),
  },
  exportButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  filtersContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.text,
        shadowOpacity: 0.06,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
      },
      android: {
        elevation: 2,
      },
    }),
  },
  filterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 10,
  },
  filterHeaderIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  filterInputsWrapper: {
    gap: 14,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 12,
  },
  filterCol: {
    flex: 1,
  },
  filterInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: COLORS.surface,
    gap: 10,
    minHeight: 52,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
  },
  checkboxActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  checkboxLabel: {
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '500',
  },
  recordCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: COLORS.primaryLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primary + '20',
  },
  recordCountIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  recordCountText: {
    fontSize: 14,
    color: COLORS.text,
    fontWeight: '500',
  },
  recordCountValue: {
    fontWeight: '700',
    color: COLORS.primary,
    fontSize: 16,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.text,
        shadowOpacity: 0.08,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
      },
      android: {
        elevation: 3,
      },
    }),
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.primary + '30',
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  cardDivider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginBottom: 16,
  },
  cardMetaRow: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaIconContainer: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  timeGrid: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  timeItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  timeIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  timeDivider: {
    width: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: 4,
  },
  timeLabel: {
    fontSize: 11,
    color: COLORS.textTertiary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  timeValue: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 80,
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.borderLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
  },
  emptyStateText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});

export const AttendanceReport = AttendanceReportComponent;
export default AttendanceReport;