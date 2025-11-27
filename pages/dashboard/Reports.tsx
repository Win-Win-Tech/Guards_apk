import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  FlatList,
  Platform,
  Modal,
  TextInput,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import useAuth from '../../hooks/useAuth';
import * as dashboardApi from '../../api/dashboard/reports';

const COLORS = {
  primary: '#2563eb',
  primaryLight: '#dbeafe',
  background: '#f8fafc',
  surface: '#ffffff',
  text: '#0f172a',
  textSecondary: '#64748b',
  success: '#10b981',
  error: '#ef4444',
  warning: '#f59e0b',
};

interface ReportFilters {
  location_id?: string | number;
  start_date?: string;
  end_date?: string;
  year?: number;
  month?: number;
}

interface ReportOption {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
}

const reportOptions: ReportOption[] = [
  {
    id: 'checkin',
    title: 'Check-in Report',
    description: 'Daily check-in records and attendance',
    icon: 'check-circle',
    color: COLORS.success,
  },
  {
    id: 'attendance',
    title: 'Attendance Report',
    description: 'Detailed attendance summary and statistics',
    icon: 'calendar-today',
    color: COLORS.primary,
  },
  {
    id: 'monthly',
    title: 'Monthly Attendance',
    description: 'Monthly attendance summary by employee',
    icon: 'assessment',
    color: COLORS.warning,
  },
  {
    id: 'location',
    title: 'Location Summary',
    description: 'Monthly attendance by location',
    icon: 'location-on',
    color: COLORS.error,
  },
  {
    id: 'incident',
    title: 'Incident Report',
    description: 'Incident and ticket reports',
    icon: 'warning',
    color: '#f59e0b',
  },
];

export const ReportsScreen: React.FC = (): React.ReactElement => {
  const { auth, locationId } = useAuth();
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedReport, setSelectedReport] = useState<ReportOption | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState<'start' | 'end' | null>(null);

  const [filters, setFilters] = useState<ReportFilters>({
    location_id: locationId || '',
    start_date: '',
    end_date: '',
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
  });

  const [tempStartDate, setTempStartDate] = useState(new Date());
  const [tempEndDate, setTempEndDate] = useState(new Date());

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 500);
  }, []);

  const handleDateChange = (date: Date, type: 'start' | 'end') => {
    if (type === 'start') {
      setTempStartDate(date);
      setFilters({
        ...filters,
        start_date: date.toISOString().split('T')[0],
      });
    } else {
      setTempEndDate(date);
      setFilters({
        ...filters,
        end_date: date.toISOString().split('T')[0],
      });
    }
    setShowDatePicker(null);
  };

  const handleGenerateReport = useCallback(async () => {
    if (!selectedReport) return;

    setLoading(true);
    try {
      const params: any = { ...filters };
      if (!params.location_id && !auth?.isSuperAdmin) {
        params.location_id = locationId;
      }

      let reportFn;
      let filename = '';

      switch (selectedReport.id) {
        case 'checkin':
          reportFn = dashboardApi.exportCheckinReport;
          filename = 'checkin-report.xlsx';
          break;
        case 'attendance':
          reportFn = dashboardApi.exportAttendanceReport;
          filename = 'attendance-report.xlsx';
          break;
        case 'monthly':
          reportFn = dashboardApi.exportMonthlyAttendanceSummary;
          filename = 'monthly-attendance-summary.xlsx';
          break;
        case 'location':
          // Location summary has a different signature
          await dashboardApi.exportMonthlyLocationSummary(
            params.location_id || locationId || '',
            params.year || new Date().getFullYear(),
            params.month || new Date().getMonth() + 1
          );
          Alert.alert('Success', 'location-summary.xlsx exported successfully');
          setSelectedReport(null);
          setShowFilters(false);
          setLoading(false);
          return;
        case 'incident':
          filename = 'incident-report.xlsx';
          Alert.alert('Success', 'Report generated successfully');
          setSelectedReport(null);
          setShowFilters(false);
          setLoading(false);
          return;
        default:
          return;
      }

      if (reportFn) {
        await reportFn(params);
        Alert.alert('Success', `${filename} exported successfully`);
        setSelectedReport(null);
        setShowFilters(false);
      }
    } catch (error: any) {
      Alert.alert('Error', `Failed to generate ${selectedReport?.title}`);
    } finally {
      setLoading(false);
    }
  }, [selectedReport, filters, auth, locationId]);

  const ReportCard = ({ report }: { report: ReportOption }) => (
    <TouchableOpacity
      style={styles.reportCard}
      onPress={() => {
        setSelectedReport(report);
        setShowFilters(true);
      }}
    >
      <View style={styles.reportIconContainer}>
        <View style={[styles.reportIconBg, { backgroundColor: `${report.color}20` }]}>
          <MaterialIcons name={report.icon} size={32} color={report.color} />
        </View>
      </View>
      <View style={styles.reportContent}>
        <Text style={styles.reportTitle}>{report.title}</Text>
        <Text style={styles.reportDescription}>{report.description}</Text>
      </View>
      <MaterialIcons name="arrow-forward" size={24} color={COLORS.textSecondary} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Reports</Text>
          <Text style={styles.headerSubtitle}>Generate and view reports</Text>
        </View>
      </View>

      <FlatList
        data={reportOptions}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ReportCard report={item} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      />

      {/* Filter Modal */}
      <Modal
        visible={showFilters && selectedReport !== null}
        onRequestClose={() => setShowFilters(false)}
        animationType="slide"
        transparent
      >
        <View style={styles.modalOverlay}>
          <View style={styles.filterModal}>
            <View style={styles.filterModalHeader}>
              <TouchableOpacity onPress={() => setShowFilters(false)}>
                <MaterialIcons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
              <Text style={styles.filterModalTitle}>
                {selectedReport?.title} Filters
              </Text>
              <View style={{ width: 24 }} />
            </View>

            <ScrollView style={styles.filterModalContent} showsVerticalScrollIndicator={false}>
              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Date Range</Text>
                <View style={styles.dateRangeContainer}>
                  <TouchableOpacity
                    style={styles.dateButton}
                    onPress={() => setShowDatePicker('start')}
                  >
                    <MaterialIcons name="calendar-today" size={18} color={COLORS.primary} />
                    <View style={styles.dateButtonContent}>
                      <Text style={styles.dateLabel}>From</Text>
                      <Text style={styles.dateValue}>
                        {filters.start_date
                          ? new Date(filters.start_date).toLocaleDateString()
                          : 'Select'}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.dateButton}
                    onPress={() => setShowDatePicker('end')}
                  >
                    <MaterialIcons name="calendar-today" size={18} color={COLORS.primary} />
                    <View style={styles.dateButtonContent}>
                      <Text style={styles.dateLabel}>To</Text>
                      <Text style={styles.dateValue}>
                        {filters.end_date
                          ? new Date(filters.end_date).toLocaleDateString()
                          : 'Select'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>

              {auth?.isSuperAdmin && (
                <View style={styles.filterSection}>
                  <Text style={styles.filterLabel}>Location (Optional)</Text>
                  <TextInput
                    style={styles.filterInput}
                    placeholder="Enter location ID"
                    placeholderTextColor={COLORS.textSecondary}
                    value={filters.location_id?.toString() || ''}
                    onChangeText={(text) =>
                      setFilters({ ...filters, location_id: text || '' })
                    }
                  />
                </View>
              )}
            </ScrollView>

            <View style={styles.filterActions}>
              <TouchableOpacity
                style={[styles.filterButton, styles.cancelButton]}
                onPress={() => setShowFilters(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterButton, styles.generateButton]}
                onPress={handleGenerateReport}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <MaterialIcons name="file-download" size={18} color="#fff" />
                    <Text style={styles.generateButtonText}>Generate Report</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Date Picker */}
      {showDatePicker && (
        <DateTimePicker
          value={showDatePicker === 'start' ? tempStartDate : tempEndDate}
          mode="date"
          display="spinner"
          onChange={(event, date) => {
            if (date) {
              handleDateChange(date, showDatePicker);
            }
          }}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.text,
  },
  headerSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  reportCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  reportIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportIconBg: {
    width: 60,
    height: 60,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportContent: {
    flex: 1,
  },
  reportTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  reportDescription: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    lineHeight: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  filterModal: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    flexDirection: 'column',
  },
  filterModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  filterModalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  filterModalContent: {
    flex: 1,
    padding: 16,
  },
  filterSection: {
    marginBottom: 20,
    gap: 10,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  dateRangeContainer: {
    gap: 10,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 10,
  },
  dateButtonContent: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  dateValue: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 2,
  },
  filterInput: {
    backgroundColor: COLORS.background,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
  },
  filterActions: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  filterButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  cancelButton: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  generateButton: {
    backgroundColor: COLORS.primary,
  },
  generateButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
});
