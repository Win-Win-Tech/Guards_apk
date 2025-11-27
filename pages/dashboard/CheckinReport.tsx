import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, TouchableOpacity, Modal, TextInput, FlatList, Alert, ActivityIndicator, Platform, StyleSheet } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import Dropdown, { DropdownOption } from '../../components/Dropdown';
import { getLocations } from '../../api/organisation/locations';
import { getShifts } from '../../api/organisation/shifts';
import { getUsers } from '../../api/auth/users';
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
  
  if (statusLower === 'on time') {
    bgColor = COLORS.successBg;
    textColor = COLORS.success;
    iconName = 'check-circle';
  } else if (statusLower === 'missed') {
    bgColor = COLORS.errorBg;
    textColor = COLORS.error;
    iconName = 'cancel';
  } else if (statusLower === 'delayed') {
    bgColor = COLORS.warningBg;
    textColor = COLORS.warning;
    iconName = 'access-time';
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
      }}>
        {status}
      </Text>
    </View>
  );
};

interface CheckinReportProps {
  data?: any[];
  isLoading?: boolean;
}

const CheckinReportComponent: React.FC<CheckinReportProps> = ({ data = [], isLoading = false }) => {
  const { role, locationId, isSuperAdmin, isAdmin } = useAuth();
  const canViewAllLocations = Boolean(isAdmin);

  const [reportData, setReportData] = useState<any[]>(data || []);
  const [reportLoading, setReportLoading] = useState(false);

  const [filterLocation, setFilterLocation] = useState<string | number>('');
  const [filterGuard, setFilterGuard] = useState('');
  const [filterShift, setFilterShift] = useState('');
  const [filterDateRange, setFilterDateRange] = useState('today');
  const [filterStatus, setFilterStatus] = useState('all');

  const [locations, setLocations] = useState<DropdownOption[]>([]);
  const [guards, setGuards] = useState<DropdownOption[]>([]);
  const [shifts, setShifts] = useState<DropdownOption[]>([]);
  const [loadingDropdowns, setLoadingDropdowns] = useState(false);

  useEffect(() => {
    const loadLocations = async () => {
      try {
        setLoadingDropdowns(true);
        const res = await getLocations();
        console.log('[CheckinReport] getLocations response:', res);
        if (res?.length) {
          const locationOptions = res.map((org: any) => ({
            label: org.name,
            value: org.id,
          }));
          console.log('[CheckinReport] locationOptions:', locationOptions);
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
        } else {
          console.warn('[CheckinReport] getLocations returned empty or falsy:', res);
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

        const params: any = {};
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
    const fetchReport = async () => {
      try {
        setReportLoading(true);

        const params: Record<string, any> = {};
        params.filter = filterDateRange || 'all';
        if (filterDateRange === 'custom') {
        }

        if (filterGuard) params.userId = filterGuard;

        if (filterLocation) params.locationId = filterLocation;
        else if (!canViewAllLocations && locationId) params.locationId = locationId;

        if (filterShift) params.shiftId = filterShift;

        if (filterStatus && filterStatus !== 'all') {
          const statusMap: Record<string, string> = {
            'On Time': 'on_time',
            'Delayed': 'late',
            'Missed': 'absent',
          };
          params.status = statusMap[filterStatus] || filterStatus;
        }

        const resp = await reportApi.getCheckinReport(params as any);
        if (Array.isArray(resp)) {
          const mappedData = resp.map((item: any) => {
            let status = item.status;
            if (status === 'on_time') status = 'On Time';
            else if (status === 'late') status = 'Delayed';
            else if (status === 'absent') status = 'Missed';

            return { ...item, status };
          });
          setReportData(mappedData);
        } else {
          setReportData([]);
        }
      } catch (err) {
        console.error('Error fetching checkin report:', err);
        setReportData([]);
      } finally {
        setReportLoading(false);
      }
    };

    fetchReport();
  }, [filterLocation, filterGuard, filterShift, filterDateRange, filterStatus, locationId, canViewAllLocations]);

  useEffect(() => {
    const loadShifts = async () => {
      try {
        setLoadingDropdowns(true);
        const locId = filterLocation || locationId;
        console.log('[CheckinReport] Loading shifts for locId:', locId);
        if (locId) {
          const params = { location_id: locId };
          console.log('[CheckinReport] getShifts params:', params);
          let res: any[] = [];
          try {
            res = await getShifts(params);
          } catch (e) {
            console.error('[CheckinReport] getShifts error:', e);
            res = [];
          }

          console.log('[CheckinReport] getShifts response:', res);
          if (res?.length) {
            const shiftOptions = res.map((shift: any) => ({
              label: shift.name || shift.shift_name || `${shift.start_time || ''} - ${shift.end_time || ''}`,
              value: shift.id,
            }));
            console.log('[CheckinReport] shiftOptions:', shiftOptions);
            setShifts(shiftOptions);
          } else {
            console.warn('[CheckinReport] getShifts returned empty or falsy:', res);
          }
        }
      } catch (error) {
        console.error('Error loading shifts:', error);
      } finally {
        setLoadingDropdowns(false);
      }
    };

    loadShifts();
  }, [filterLocation, locationId]);

  const filteredData = useCallback(() => {
    let result = reportData || [];

    if (filterLocation) {
      result = result.filter((item) => item.location_id === filterLocation);
    } else if (!canViewAllLocations && locationId) {
      result = result.filter((item) => item.location_id === locationId);
    }

    if (filterGuard) {
      result = result.filter((item) => String(item.guard_id) === String(filterGuard));
    }

    if (filterShift) {
      result = result.filter((item) => String(item.shift_id) === String(filterShift));
    }

    if (filterStatus !== 'all') {
      result = result.filter((item) => item.status === filterStatus);
    }

    if (filterDateRange !== 'today') {
      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const startOfWeek = new Date(startOfDay);
      startOfWeek.setDate(startOfDay.getDate() - startOfDay.getDay());
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      result = result.filter((item) => {
        if (!item.expected_time) return false;
        const itemDate = new Date(item.expected_time);

        switch (filterDateRange) {
          case 'today':
            return itemDate >= startOfDay;
          case 'this_week':
            return itemDate >= startOfWeek;
          case 'this_month':
            return itemDate >= startOfMonth;
          default:
            return true;
        }
      });
    }

    return result;
  }, [reportData, filterLocation, filterGuard, filterShift, filterStatus, filterDateRange, canViewAllLocations, locationId]);

  const uniqueGuards = new Set(filteredData().map((c: any) => c.guard_name)).size || 0;

  const getDelayColor = (delayMinutes: number | null | undefined) => {
    if (delayMinutes === null || delayMinutes === undefined) {
      return COLORS.textSecondary;
    }
    if (delayMinutes <= 15) {
      return COLORS.success;
    } else if (delayMinutes <= 30) {
      return COLORS.warning;
    } else {
      return COLORS.error;
    }
  };

  const renderCard = ({ item }: { item: any }) => {
    const scheduledTime = item.expected_time
      ? new Date(item.expected_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : 'N/A';
    const scannedTime = item.actual_checkin_time
      ? new Date(item.actual_checkin_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : '—';
    const shiftDate = item.expected_time
      ? new Date(item.expected_time).toLocaleDateString('en-GB')
      : 'N/A';

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <View style={styles.avatarCircle}>
              <MaterialIcons name="person" size={24} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{item.guard_name || 'Unknown Guard'}</Text>
              <View style={styles.locationRow}>
                <MaterialIcons name="location-on" size={14} color={COLORS.accent} />
                <Text style={styles.cardSubtitle}>{item.checkpoint_name || 'Unknown Checkpoint'}</Text>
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
            <Text style={styles.metaText}>{shiftDate}</Text>
          </View>
          <View style={styles.metaItem}>
            <View style={styles.metaIconContainer}>
              <MaterialIcons name="schedule" size={16} color={COLORS.accent} />
            </View>
            <Text style={styles.metaText}>{item.shift_name || 'N/A'}</Text>
          </View>
        </View>

        <View style={styles.timeGrid}>
          <View style={styles.timeItem}>
            <View style={[styles.timeIconBadge, { backgroundColor: COLORS.infoBg }]}>
              <MaterialIcons name="schedule" size={18} color={COLORS.info} />
            </View>
            <Text style={styles.timeLabel}>Scheduled</Text>
            <Text style={styles.timeValue}>{scheduledTime}</Text>
          </View>
          
          <View style={styles.timeDivider} />
          
          <View style={styles.timeItem}>
            <View style={[styles.timeIconBadge, { backgroundColor: COLORS.successBg }]}>
              <MaterialIcons name="check-circle" size={18} color={COLORS.success} />
            </View>
            <Text style={styles.timeLabel}>Scanned</Text>
            <Text style={styles.timeValue}>{scannedTime}</Text>
          </View>
          
          <View style={styles.timeDivider} />
          
          <View style={styles.timeItem}>
            <View style={[styles.timeIconBadge, { backgroundColor: COLORS.warningBg }]}>
              <MaterialIcons name="timer" size={18} color={getDelayColor(item.delay_minutes)} />
            </View>
            <Text style={styles.timeLabel}>Delay</Text>
            <Text style={[styles.timeValue, { color: getDelayColor(item.delay_minutes), fontWeight: '700' }]}>
              {item.delay_minutes !== null && item.delay_minutes !== undefined
                ? `${item.delay_minutes}m`
                : '—'}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const dateRangeOptions: DropdownOption[] = [
    { label: 'Today', value: 'today' },
    { label: 'This Week', value: 'this_week' },
    { label: 'This Month', value: 'this_month' },
    { label: 'Custom', value: 'custom' },
  ];

  const statusOptions: DropdownOption[] = [
    { label: 'All Status', value: 'all' },
    { label: 'On Time', value: 'On Time' },
    { label: 'Delayed', value: 'Delayed' },
    { label: 'Missed', value: 'Missed' },
  ];

  const renderHeader = () => (
    <View style={{ gap: 20, marginBottom: 20 }}>
      {/* Header Section */}
      <View style={styles.headerSection}>
        <View style={styles.headerContent}>
          <View style={styles.headerIconContainer}>
            <MaterialIcons name="verified-user" size={28} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.screenTitle}>Check-in Report</Text>
            <Text style={styles.screenSubtitle}>Monitor checkpoint scanning and compliance</Text>
          </View>
        </View>
      </View>

      {/* Filters Section */}
      <View style={styles.filtersContainer}>
        <View style={styles.filterHeader}>
          <View style={styles.filterHeaderIcon}>
            <MaterialIcons name="tune" size={20} color={COLORS.primary} />
          </View>
          <Text style={styles.filterTitle}>Filters</Text>
        </View>

        <View style={styles.filterInputsWrapper}>
          <View style={styles.filterRow}>
            {/* Location Dropdown */}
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

            {/* Date Range Dropdown */}
            <View style={styles.filterCol}>
              <Dropdown
                label="Time Period"
                value={filterDateRange}
                onValueChange={(value) => setFilterDateRange(String(value))}
                options={dateRangeOptions}
                icon="event"
              />
            </View>
          </View>

          <View style={styles.filterRow}>
            {/* Guard Dropdown */}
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

            {/* Shift Dropdown */}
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
            {/* Status Dropdown */}
            <View style={styles.filterCol}>
              <Dropdown
                label="Status"
                value={filterStatus}
                onValueChange={(value) => setFilterStatus(String(value))}
                options={statusOptions}
                icon="info"
              />
            </View>
            <View style={styles.filterCol} />
          </View>

          {/* Record Count */}
          <View style={styles.recordCount}>
            <View style={styles.recordCountIcon}>
              <MaterialIcons name="receipt-long" size={18} color={COLORS.primary} />
            </View>
            <Text style={styles.recordCountText}>
              Total Records: <Text style={styles.recordCountValue}>{filteredData().length}</Text>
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
          <Text style={styles.loadingText}>Loading check-in data...</Text>
        </View>
      )}

      <FlatList
        data={filteredData()}
        renderItem={renderCard}
        keyExtractor={(item, index) => index.toString()}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <MaterialIcons name="event-busy" size={64} color={COLORS.greyLight} />
            </View>
            <Text style={styles.emptyStateTitle}>No Records Found</Text>
            <Text style={styles.emptyStateText}>No check-in records match your current filters</Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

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

export const CheckinReport = CheckinReportComponent;
export default CheckinReport;