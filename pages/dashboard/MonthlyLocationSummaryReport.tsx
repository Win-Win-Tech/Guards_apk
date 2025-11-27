// Monthly Location Summary Report (Mobile)
// Redesigned with modern vibrant colors matching Monthly Attendance Report

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  FlatList,
  Alert,
  Platform,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useAuth } from '../../hooks/useAuth';
import * as reportApi from '../../api/dashboard/reports';
import { getLocations } from '../../api/organisation/locations';
import Dropdown, { DropdownOption } from '../../components/Dropdown';

// Modern, vibrant color palette (matching Monthly Attendance Report)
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

const MonthlyLocationSummaryReport = () => {
  const { role, locationId, isSuperAdmin, isAdmin } = useAuth();
  const canViewAllLocations = Boolean(isAdmin);

  const [summaryData, setSummaryData] = useState<{ headers: string[], rows: any[] }>({ headers: [], rows: [] });
  const [loading, setLoading] = useState(false);
  const [locations, setLocations] = useState<DropdownOption[]>([]);
  const [loadingDropdowns, setLoadingDropdowns] = useState(false);

  const [selectedLocation, setSelectedLocation] = useState<string | number>(canViewAllLocations ? '' : locationId || '');
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);

  // Generate year options (current year and previous 5 years)
  const yearOptions = Array.from({ length: 6 }, (_, i) => {
    const year = new Date().getFullYear() - i;
    return { label: String(year), value: year };
  });

  const monthOptions = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
  ];

  // Load locations on mount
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
          if (!canViewAllLocations && locationId && !selectedLocation) {
            setSelectedLocation(locationId);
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

  // Fetch summary when filters change
  useEffect(() => {
    const fetchSummary = async () => {
      if (!selectedLocation || String(selectedLocation) === 'All') {
        setSummaryData({ headers: [], rows: [] });
        return;
      }

      setLoading(true);
      try {
        const res = await reportApi.getMonthlyLocationSummary(selectedLocation as any, selectedYear, selectedMonth);
        if (!res) {
          setSummaryData({ headers: [], rows: [] });
        } else if (Array.isArray(res)) {
          setSummaryData({ headers: [], rows: res });
        } else if (res.headers && res.rows) {
          setSummaryData(res);
        } else {
          setSummaryData({ headers: res.headers || [], rows: res.rows || [] });
        }
      } catch (err) {
        console.error('Failed to fetch monthly location summary:', err);
        setSummaryData({ headers: [], rows: [] });
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, [selectedLocation, selectedYear, selectedMonth]);

  const handleExport = async () => {
    try {
      await reportApi.exportMonthlyLocationSummary(selectedLocation as any, selectedYear, selectedMonth);
      Alert.alert('Success', 'Export started successfully');
    } catch (e) {
      console.error('Export failed', e);
      Alert.alert('Error', 'Failed to export monthly location summary');
    }
  };

  const renderCard = ({ item }: { item: any }) => {
    const headers = summaryData.headers || [];
    const dateHeaders = headers.slice(2);

    // Calculate statistics
    let totalHours = 0;
    let daysPresent = 0;
    dateHeaders.forEach((date) => {
      const value = item[date];
      if (value && value !== '-') {
        totalHours += parseFloat(value);
        daysPresent++;
      }
    });
    const avgHours = daysPresent > 0 ? (totalHours / daysPresent).toFixed(1) : '0.0';
    const avgHoursNum = parseFloat(avgHours);

    // Dynamic color for average badge
    let avgColor = COLORS.success;
    let avgBg = COLORS.successBg;
    if (avgHoursNum < 6) {
      avgColor = COLORS.error;
      avgBg = COLORS.errorBg;
    } else if (avgHoursNum < 8) {
      avgColor = COLORS.warning;
      avgBg = COLORS.warningBg;
    }

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <View style={styles.avatarCircle}>
              <MaterialIcons name="person" size={24} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{item.name || 'Unknown Name'}</Text>
              <View style={styles.locationRow}>
                <MaterialIcons name="location-on" size={14} color={COLORS.accent} />
                <Text style={styles.cardSubtitle}>{item.location || 'Unknown Location'}</Text>
              </View>
            </View>
          </View>
          {/* <View style={[styles.averageBadge, { backgroundColor: avgBg }]}>
            <MaterialIcons name="schedule" size={16} color={avgColor} />
            <Text style={[styles.averageText, { color: avgColor }]}>{avgHours}h</Text>
          </View> */}
        </View>

        <View style={styles.cardDivider} />
{/* 
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <View style={[styles.statIconBadge, { backgroundColor: COLORS.infoBg }]}>
              <MaterialIcons name="event" size={20} color={COLORS.info} />
            </View>
            <View style={{ marginLeft: 10 }}>
              <Text style={styles.statLabel}>Days</Text>
              <Text style={[styles.statValue, { color: COLORS.info }]}>{daysPresent}</Text>
            </View>
          </View>
          <View style={styles.statItem}>
            <View style={[styles.statIconBadge, { backgroundColor: COLORS.successBg }]}>
              <MaterialIcons name="access-time" size={20} color={COLORS.success} />
            </View>
            <View style={{ marginLeft: 10 }}>
              <Text style={styles.statLabel}>Hours</Text>
              <Text style={[styles.statValue, { color: COLORS.success }]}>{totalHours.toFixed(1)}</Text>
            </View>
          </View>
          <View style={styles.statItem}>
            <View style={[styles.statIconBadge, { backgroundColor: COLORS.primaryLight }]}>
              <MaterialIcons name="calendar-view-month" size={20} color={COLORS.primary} />
            </View>
            <View style={{ marginLeft: 10 }}>
              <Text style={styles.statLabel}>Total</Text>
              <Text style={[styles.statValue, { color: COLORS.primary }]}>{dateHeaders.length}</Text>
            </View>
          </View>
        </View> */}

        <View style={styles.cardDivider} />

        <View style={styles.attendanceGridContainer}>
          <View style={styles.attendanceGridHeader}>
            <MaterialIcons name="calendar-view-month" size={18} color={COLORS.primary} />
            <Text style={styles.attendanceGridTitle}>Daily Summary</Text>
          </View>
          <View style={styles.attendanceGrid}>
            {dateHeaders.map((date) => {
              const value = item[date] || '-';
              const isPresent = value !== '-';
              const hours = isPresent ? parseFloat(value) : 0;
              
              let bgColor = COLORS.borderLight;
              let textColor = COLORS.grey;
              
              if (isPresent) {
                if (hours >= 10) {
                  bgColor = COLORS.successBg;
                  textColor = COLORS.success;
                } else if (hours >= 8) {
                  bgColor = COLORS.infoBg;
                  textColor = COLORS.info;
                } else if (hours > 0) {
                  bgColor = COLORS.warningBg;
                  textColor = COLORS.warning;
                }
              }

              return (
                <View key={date} style={styles.attendanceGridItem}>
                  <View style={[styles.attendanceDot, { backgroundColor: bgColor }]}>
                    <Text style={[styles.attendanceValueText, { color: textColor }]}>
                      {value === '-' ? '—' : value}
                    </Text>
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
    
    return (
      <View style={{ gap: 20, marginBottom: 20 }}>
        {/* Header Section */}
        <View style={styles.headerSection}>
          <View style={styles.headerContent}>
            <View style={styles.headerIconContainer}>
              <MaterialIcons name="location-on" size={28} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.screenTitle}>Location Summary</Text>
              <Text style={styles.screenSubtitle}>{monthNames[selectedMonth - 1]} {selectedYear}</Text>
            </View>
          </View>
          <TouchableOpacity 
            style={[styles.exportButton, (!selectedLocation || selectedLocation === 'All') && { opacity: 0.5 }]}
            onPress={handleExport}
            disabled={!selectedLocation || selectedLocation === 'All'}
          >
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
                  options={locations}
                  icon="location-on"
                  disabled={false}
                />
              </View>
            </View>
            <View style={styles.filterRow}>
              <View style={styles.filterCol}>
                <Dropdown
                  label="Year"
                  value={selectedYear}
                  onValueChange={(v) => setSelectedYear(Number(v))}
                  options={yearOptions}
                  icon="calendar-today"
                />
              </View>
              <View style={styles.filterCol}>
                <Dropdown
                  label="Month"
                  value={selectedMonth}
                  onValueChange={(v) => setSelectedMonth(Number(v))}
                  options={monthOptions}
                  icon="event"
                />
              </View>
            </View>
            <View style={styles.recordCount}>
              <View style={styles.recordCountIcon}>
                <MaterialIcons name="people" size={18} color={COLORS.primary} />
              </View>
              <Text style={styles.recordCountText}>
                Total Records: <Text style={styles.recordCountValue}>{summaryData.rows?.length || 0}</Text>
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
          <Text style={styles.loadingText}>Loading location data...</Text>
        </View>
      )}

      <FlatList
        data={summaryData.rows || []}
        renderItem={renderCard}
        keyExtractor={(item, idx) => idx.toString()}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <MaterialIcons name="location-off" size={64} color={COLORS.greyLight} />
              </View>
              <Text style={styles.emptyStateTitle}>No Data Available</Text>
              <Text style={styles.emptyStateText}>
                {selectedLocation ? "No data available for selected period" : "Select a location to view data"}
              </Text>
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
  averageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 6,
  },
  averageText: {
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
  attendanceValueText: {
    fontSize: 10,
    fontWeight: '700',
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

export { MonthlyLocationSummaryReport };
export default MonthlyLocationSummaryReport;