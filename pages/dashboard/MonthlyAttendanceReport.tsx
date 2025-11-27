// Monthly Attendance Report (Mobile)
// Redesigned with modern vibrant colors and card-based layout

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, FlatList, Alert, ActivityIndicator, StyleSheet, TextInput, Platform } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import Dropdown, { DropdownOption } from '../../components/Dropdown';
import { getLocations } from '../../api/organisation/locations';
import { getUsers } from '../../api/auth/users';
import { useAuth } from '../../hooks/useAuth';
import * as reportApi from '../../api/dashboard/reports';

// Modern, vibrant color palette
const COLORS = {
  // Primary - Modern purple-blue gradient feel
  primary: '#6366f1',
  primaryLight: '#eef2ff',
  primaryDark: '#4f46e5',
  
  // Backgrounds
  background: '#f8fafc',
  surface: '#ffffff',
  surfaceElevated: '#fefefe',
  
  // Text
  text: '#0f172a',
  textSecondary: '#64748b',
  textTertiary: '#94a3b8',
  
  // Status colors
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
  
  // Accents
  accent: '#ec4899',
  accentLight: '#fce7f3',
  
  // Neutral
  border: '#e2e8f0',
  borderLight: '#f1f5f9',
  grey: '#475569',
  greyLight: '#cbd5e1',
};

interface MonthlyAttendanceReportProps {
  data?: any[];
  isLoading?: boolean;
}

const MonthlyAttendanceReportComponent: React.FC<MonthlyAttendanceReportProps> = ({ data = [], isLoading = false }) => {
  const { role, locationId, isSuperAdmin, isAdmin } = useAuth();
  const canViewAllLocations = Boolean(isAdmin);

  // State
  const [selectedLocation, setSelectedLocation] = useState<string | number>('All');
  const [selectedGuard, setSelectedGuard] = useState<string | number>('');
  const [filterType, setFilterType] = useState('month');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [locations, setLocations] = useState<DropdownOption[]>([]);
  const [guards, setGuards] = useState<DropdownOption[]>([]);
  const [dateRange, setDateRange] = useState<string[]>([]);
  const [summaryData, setSummaryData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingDropdowns, setLoadingDropdowns] = useState(false);

  // Load locations on mount
  useEffect(() => {
    const loadLocations = async () => {
      try {
        setLoadingDropdowns(true);
        const res = await getLocations();
        console.log('[MonthlyAttendance] getLocations response:', res);
        if (res?.length) {
          const locationOptions = res.map((org: any) => ({
            label: org.name,
            value: org.id,
          }));
          console.log('[MonthlyAttendance] locationOptions:', locationOptions);
          if (canViewAllLocations) {
            setLocations(locationOptions);
          } else {
            const matched = locationOptions.find((l) => String(l.value) === String(locationId));
            if (matched) setLocations([matched]);
            else setLocations([{ label: 'My Location', value: locationId || '' }]);
          }
        } else {
          console.warn('[MonthlyAttendance] getLocations returned empty or falsy:', res);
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
        // Reset selected guard when location changes
        setSelectedGuard('');

        let location_id;
        if (canViewAllLocations) {
          location_id = selectedLocation !== 'All' ? selectedLocation : undefined;
        } else {
          location_id = locationId;
        }

        const params: any = { role: 'guard' };
        if (location_id) params.location_id = location_id;

        const res = await getUsers(params);
        if (res?.length) {
          const opts = res.map((u: any) => ({ label: u.name, value: u.id }));
          setGuards(opts);
        } else {
          setGuards([]);
        }
      } catch (e) {
        console.error('Error loading guards', e);
        setGuards([]);
      } finally {
        setLoadingDropdowns(false);
      }
    };
    loadGuards();
  }, [selectedLocation, canViewAllLocations, locationId]);

  useEffect(() => {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const dates: string[] = [];
    if (filterType === 'month' && selectedMonth) {
      const [yearStr, monthStr] = selectedMonth.split('-');
      const year = Number(yearStr);
      const month = Number(monthStr);
      const daysInMonth = new Date(year, month, 0).getDate();
      for (let d = 1; d <= daysInMonth; d++) {
        const dayStr = String(d).padStart(2, '0');
        dates.push(`${dayStr}-${monthNames[month - 1]}`);
      }
    } else if (filterType === 'custom' && startDate && endDate) {
      const start = new Date(startDate + 'T00:00:00');
      const end = new Date(endDate + 'T00:00:00');
      const cur = new Date(start);
      while (cur <= end) {
        const day = cur.getDate();
        const monthIdx = cur.getMonth();
        const dayStr = String(day).padStart(2, '0');
        dates.push(`${dayStr}-${monthNames[monthIdx]}`);
        cur.setDate(cur.getDate() + 1);
      }
    }
    setDateRange(dates);
  }, [filterType, selectedMonth, startDate, endDate]);

  useEffect(() => {
    const fetchSummary = async () => {
      if (filterType === 'custom' && (!startDate || !endDate)) {
        setSummaryData([]);
        return;
      }
      if (filterType === 'month' && !selectedMonth) {
        setSummaryData([]);
        return;
      }

      setLoading(true);
      try {
        const filters: any = {
          locationId: selectedLocation !== 'All' ? selectedLocation : undefined,
          userId: selectedGuard || undefined,
        };

        if (filterType === 'month') {
          filters.month = selectedMonth;
        } else {
          filters.start_date = startDate;
          filters.end_date = endDate;
        }

        console.log('[MonthlyAttendance] Fetching with filters:', filters);
        const data = await reportApi.getMonthlyAttendanceSummary(filters);
        console.log('[MonthlyAttendance] Received data:', data);
        setSummaryData(Array.isArray(data) ? data : []);
      } catch (e) {
        console.error('Error loading monthly summary', e);
        setSummaryData([]);
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, [filterType, selectedMonth, startDate, endDate, selectedLocation, selectedGuard]);

  const handleExport = async () => {
    try {
      const filters: any = {
        locationId: selectedLocation !== 'All' ? selectedLocation : undefined,
        userId: selectedGuard || undefined,
      };
      if (filterType === 'month') {
        filters.month = selectedMonth;
      } else {
        filters.start_date = startDate;
        filters.end_date = endDate;
      }
      await reportApi.exportMonthlyAttendanceSummary(filters);
      Alert.alert('Success', 'Report exported successfully');
    } catch (e) {
      console.error('Export failed', e);
      Alert.alert('Error', 'Failed to export report');
    }
  };

  const renderCard = ({ item }: { item: any }) => {
    let presentCount = 0;
    let absentCount = 0;
    const attendanceData: Array<{ date: string; status: string }> = [];

    dateRange.forEach((date) => {
      const value = item[date] || '-';
      if (value === 'P') presentCount++;
      if (value === 'A') absentCount++;
      attendanceData.push({ date, status: value });
    });

    const totalDays = dateRange.length;
    const attendanceRate = totalDays > 0 ? ((presentCount / totalDays) * 100).toFixed(1) : '0.0';
    const attendanceRateNum = parseFloat(attendanceRate);

    // Dynamic color based on attendance rate
    let rateColor = COLORS.success;
    let rateBg = COLORS.successBg;
    if (attendanceRateNum < 50) {
      rateColor = COLORS.error;
      rateBg = COLORS.errorBg;
    } else if (attendanceRateNum < 75) {
      rateColor = COLORS.warning;
      rateBg = COLORS.warningBg;
    }

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <View style={styles.avatarCircle}>
              <MaterialIcons name="person" size={24} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{item.name || 'Unknown Guard'}</Text>
              <View style={styles.locationRow}>
                <MaterialIcons name="location-on" size={14} color={COLORS.accent} />
                <Text style={styles.cardSubtitle}>{item.location || 'Unknown Location'}</Text>
              </View>
            </View>
          </View>
          <View style={[styles.attendanceRateBadge, { backgroundColor: rateBg }]}>
            <MaterialIcons name="analytics" size={16} color={rateColor} />
            <Text style={[styles.attendanceRateText, { color: rateColor }]}>{attendanceRate}%</Text>
          </View>
        </View>

        <View style={styles.cardDivider} />

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <View style={[styles.statIconBadge, { backgroundColor: COLORS.successBg }]}>
              <MaterialIcons name="check-circle" size={20} color={COLORS.success} />
            </View>
            <View style={{ marginLeft: 10 }}>
              <Text style={styles.statLabel}>Present</Text>
              <Text style={[styles.statValue, { color: COLORS.success }]}>{presentCount}</Text>
            </View>
          </View>
          <View style={styles.statItem}>
            <View style={[styles.statIconBadge, { backgroundColor: COLORS.errorBg }]}>
              <MaterialIcons name="cancel" size={20} color={COLORS.error} />
            </View>
            <View style={{ marginLeft: 10 }}>
              <Text style={styles.statLabel}>Absent</Text>
              <Text style={[styles.statValue, { color: COLORS.error }]}>{absentCount}</Text>
            </View>
          </View>
          <View style={styles.statItem}>
            <View style={[styles.statIconBadge, { backgroundColor: COLORS.primaryLight }]}>
              <MaterialIcons name="event" size={20} color={COLORS.primary} />
            </View>
            <View style={{ marginLeft: 10 }}>
              <Text style={styles.statLabel}>Total Days</Text>
              <Text style={[styles.statValue, { color: COLORS.primary }]}>{totalDays}</Text>
            </View>
          </View>
        </View>

        <View style={styles.cardDivider} />

        <View style={styles.attendanceGridContainer}>
          <View style={styles.attendanceGridHeader}>
            <MaterialIcons name="calendar-view-month" size={18} color={COLORS.primary} />
            <Text style={styles.attendanceGridTitle}>Daily Attendance</Text>
          </View>
          <View style={styles.attendanceGrid}>
            {attendanceData.map(({ date, status }) => {
              let bgColor = COLORS.borderLight;
              let icon = 'remove';
              let iconColor = COLORS.grey;

              if (status === 'P') {
                bgColor = COLORS.successBg;
                icon = 'check';
                iconColor = COLORS.success;
              } else if (status === 'A') {
                bgColor = COLORS.errorBg;
                icon = 'close';
                iconColor = COLORS.error;
              }

              return (
                <View key={date} style={styles.attendanceGridItem}>
                  <View style={[styles.attendanceDot, { backgroundColor: bgColor }]}>
                    <MaterialIcons name={icon} size={12} color={iconColor} />
                  </View>
                  <Text style={styles.attendanceDate}>{date.split('-')[0]}</Text>
                </View>
              );
            })}
          </View>
        </View>
      </View>
    );
  };

  const renderHeader = () => {
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const monthDisplay = filterType === 'month' && selectedMonth 
      ? `${monthNames[parseInt(selectedMonth.split('-')[1]) - 1]} ${selectedMonth.split('-')[0]}`
      : filterType === 'custom' && startDate && endDate
      ? `${startDate} to ${endDate}`
      : 'Select dates';
    
    return (
      <View style={{ gap: 20, marginBottom: 20 }}>
        {/* Header Section */}
        <View style={styles.headerSection}>
          <View style={styles.headerContent}>
            <View style={styles.headerIconContainer}>
              <MaterialIcons name="calendar-today" size={28} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.screenTitle}>Monthly Attendance</Text>
              <Text style={styles.screenSubtitle}>{monthDisplay}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.exportButton} onPress={handleExport}>
            <MaterialIcons name="file-download" size={20} color="#fff" />
            <Text style={styles.exportButtonText}>Export</Text>
          </TouchableOpacity>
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
              <View style={styles.filterCol}>
                <Dropdown
                  label="Location"
                  value={selectedLocation}
                  onValueChange={setSelectedLocation}
                  options={canViewAllLocations ? [{ label: 'All Locations', value: 'All' }, ...locations] : locations}
                  icon="location-on"
                  disabled={false}
                />
              </View>
              <View style={styles.filterCol}>
                {loadingDropdowns ? (
                  <View style={styles.filterInput}>
                    <ActivityIndicator size="small" color={COLORS.primary} />
                  </View>
                ) : (
                  <Dropdown
                    label="Guard"
                    value={selectedGuard}
                    onValueChange={setSelectedGuard}
                    options={[{ label: 'All Guards', value: '' }, ...guards]}
                    icon="person"
                  />
                )}
              </View>
            </View>
            <View style={styles.filterRow}>
              <View style={styles.filterCol}>
                <Dropdown
                  label="Filter Type"
                  value={filterType}
                  onValueChange={(v) => setFilterType(v as 'month' | 'custom')}
                  options={[{ label: 'Month', value: 'month' }, { label: 'Custom Range', value: 'custom' }]}
                  icon="event"
                />
              </View>
              {filterType === 'month' ? (
                <View style={styles.filterCol}>
                  <View style={styles.filterInput}>
                    <MaterialIcons name="event" size={18} color={COLORS.textSecondary} />
                    <TextInput
                      style={styles.filterInputText}
                      placeholder="YYYY-MM"
                      value={selectedMonth}
                      onChangeText={setSelectedMonth}
                      placeholderTextColor={COLORS.textSecondary}
                    />
                  </View>
                </View>
              ) : (
                <View style={styles.filterCol}>
                  <View style={styles.filterInput}>
                    <MaterialIcons name="event" size={18} color={COLORS.textSecondary} />
                    <TextInput
                      style={styles.filterInputText}
                      placeholder="YYYY-MM-DD to YYYY-MM-DD"
                      value={startDate && endDate ? `${startDate} to ${endDate}` : ''}
                      editable={false}
                      placeholderTextColor={COLORS.textSecondary}
                    />
                  </View>
                </View>
              )}
            </View>
            <View style={styles.recordCount}>
              <View style={styles.recordCountIcon}>
                <MaterialIcons name="people" size={18} color={COLORS.primary} />
              </View>
              <Text style={styles.recordCountText}>
                Total Guards: <Text style={styles.recordCountValue}>{summaryData.length}</Text>
              </Text>
            </View>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading monthly data...</Text>
        </View>
      )}

      <FlatList
        data={summaryData}
        renderItem={renderCard}
        keyExtractor={(item, idx) => idx.toString()}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <MaterialIcons name="event-busy" size={64} color={COLORS.greyLight} />
              </View>
              <Text style={styles.emptyStateTitle}>No Records Found</Text>
              <Text style={styles.emptyStateText}>No attendance summary found for selected period</Text>
            </View>
          ) : null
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
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
    zIndex: 10,
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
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
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 52,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    gap: 10,
  },
  filterInputText: {
    flex: 1,
    fontSize: 14,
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
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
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
    padding: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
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
  attendanceRateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 6,
  },
  attendanceRateText: {
    fontSize: 14,
    fontWeight: '700',
  },
  cardDivider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
  },
  statsRow: {
    flexDirection: 'row',
    padding: 18,
    gap: 8,
  },
  statItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.textTertiary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 2,
  },
  attendanceGridContainer: {
    padding: 18,
    backgroundColor: COLORS.background,
  },
  attendanceGridHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  attendanceGridTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: 0.3,
  },
  attendanceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  attendanceGridItem: {
    alignItems: 'center',
    width: 36,
  },
  attendanceDot: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  attendanceDate: {
    fontSize: 10,
    color: COLORS.textSecondary,
    fontWeight: '600',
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

export const MonthlyAttendanceReport = MonthlyAttendanceReportComponent;
export default MonthlyAttendanceReport;