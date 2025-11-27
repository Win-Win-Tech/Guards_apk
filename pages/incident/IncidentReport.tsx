import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Platform,
  ActivityIndicator,
  Modal,
  FlatList,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import Dropdown from '../../components/Dropdown';
import { getIncidentsDashboard } from '../../api/incidents';
import { getLocations } from '../../api/organisation/locations';
import useAuth from '../../hooks/useAuth';

const COLORS = {
  primary: '#6366f1',
  primaryLight: '#eef2ff',
  surface: '#ffffff',
  text: '#0f172a',
  textSecondary: '#64748b',
  success: '#10b981',
  successLight: '#d1fae5',
  warning: '#f59e0b',
  warningLight: '#fef3c7',
  error: '#ef4444',
  errorLight: '#fee2e2',
  border: '#e2e8f0',
  background: '#f8fafc',
};

const IncidentReport = () => {
  const { locationId: userLocationId, role, isSuperAdmin, isAdmin } = useAuth();

  const [incidents, setIncidents] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [locations, setLocations] = useState<any[]>([]);
  const [selectedLocation, setSelectedLocation] = useState(isAdmin ? 'All' : userLocationId?.toString() || '');
  const [currentUserOrgName, setCurrentUserOrgName] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('today');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [detailsModal, setDetailsModal] = useState<{ visible: boolean; incident: any | null }>({
    visible: false,
    incident: null,
  });

  // Date filter options
  const dateFilterOptions = [
    { label: 'Today', value: 'today' },
    { label: 'Yesterday', value: 'yesterday' },
    { label: 'This Week', value: 'this_week' },
    { label: 'Last Week', value: 'last_week' },
    { label: 'This Month', value: 'this_month' },
    { label: 'Last Month', value: 'last_month' },
    { label: 'Custom Range', value: 'custom' },
  ];

  // Status filter options
  const statusOptions = [
    { label: 'All Status', value: 'all' },
    { label: 'Open', value: 'open' },
    { label: 'In Progress', value: 'inprogress' },
    { label: 'Closed', value: 'close' },
  ];

  // Fetch locations (for admins/superadmins)
  useEffect(() => {
    if (isAdmin) {
      const fetchLocations = async () => {
        try {
          const res = await getLocations({});
          if (Array.isArray(res)) {
            setLocations(res);
          }
        } catch (error) {
          console.error('Error fetching locations:', error);
        }
      };
      fetchLocations();
    } else {
      // Fetch current user's organization name
      const fetchCurrentUserOrg = async () => {
        try {
          const res = await getLocations({});
          if (Array.isArray(res)) {
            const userOrg = res.find(org => String(org.id) === String(userLocationId));
            if (userOrg) {
              setCurrentUserOrgName(userOrg.name);
            } else {
              const numericMatch = res.find(org => Number(org.id) === Number(userLocationId));
              if (numericMatch) setCurrentUserOrgName(numericMatch.name);
            }
          }
        } catch (error) {
          console.error('Error fetching current user organization:', error);
        }
      };
      fetchCurrentUserOrg();
    }
  }, [isAdmin, userLocationId]);

  useEffect(() => {
    const fetchIncidents = async () => {
      setLoading(true);
      try {
        const filters: any = {
          dateFilter,
        };

        // Location filter
        if (isAdmin) {
          if (selectedLocation && selectedLocation !== 'All') {
            filters.location = selectedLocation;
          }
        } else {
          if (userLocationId) {
            filters.location = userLocationId;
          }
        }

        // Status filter
        if (statusFilter !== 'all') {
          filters.status = statusFilter;
        }

        // Custom date range
        if (dateFilter === 'custom') {
          if (startDate) filters.startDate = startDate;
          if (endDate) filters.endDate = endDate;
        }

        const res = await getIncidentsDashboard(filters);
        setIncidents(Array.isArray(res) ? res : []);
      } catch (error) {
        console.error('Error fetching incidents:', error);
        Alert.alert('Error', 'Failed to load incidents');
      } finally {
        setLoading(false);
      }
    };

    fetchIncidents();
  }, [selectedLocation, statusFilter, dateFilter, startDate, endDate, isAdmin, userLocationId]);

  const formatInputDate = (date: Date): string => {
    const d = new Date(date);
    const month = `${d.getMonth() + 1}`.padStart(2, '0');
    const day = `${d.getDate()}`.padStart(2, '0');
    return `${d.getFullYear()}-${month}-${day}`;
  };

  const handleStartDateChange = (event: any, selectedDate?: Date) => {
    setShowStartDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      setStartDate(formatInputDate(selectedDate));
    }
  };

  const handleEndDateChange = (event: any, selectedDate?: Date) => {
    setShowEndDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      setEndDate(formatInputDate(selectedDate));
    }
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'open':
        return COLORS.error;
      case 'in_progress':
      case 'inprogress':
      case 'in-progress':
        return COLORS.warning;
      case 'resolved':
      case 'closed':
      case 'close':
        return COLORS.success;
      default:
        return COLORS.textSecondary;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case 'critical':
      case 'high':
        return COLORS.error;
      case 'medium':
        return COLORS.warning;
      case 'low':
        return COLORS.success;
      default:
        return COLORS.textSecondary;
    }
  };

  const getStatusText = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'open':
        return 'Open';
      case 'inprogress':
      case 'in-progress':
      case 'in_progress':
        return 'In Progress';
      case 'close':
      case 'closed':
        return 'Closed';
      default:
        return status || 'Unknown';
    }
  };

  const getSummaryStats = () => {
    const total = incidents.length;
    const open = incidents.filter(i => i.status?.toLowerCase() === 'open').length;
    const inProgress = incidents.filter(i => ['in_progress', 'inprogress', 'in-progress'].includes(i.status?.toLowerCase())).length;
    const closed = incidents.filter(i => ['resolved', 'closed', 'close'].includes(i.status?.toLowerCase())).length;
    return { total, open, inProgress, closed };
  };

  const stats = getSummaryStats();

  const renderIncidentCard = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.incidentCard}
      onPress={() => setDetailsModal({ visible: true, incident: item })}
    >
      <View style={styles.cardHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.incidentTitle} numberOfLines={1}>
            {item.incident_description || item.title || 'Untitled Incident'}
          </Text>
          <Text style={styles.incidentId}>#{item.ticket_number || item.id}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {getStatusText(item.status)}
          </Text>
        </View>
      </View>

      <Text style={styles.incidentDescription} numberOfLines={2}>
        {item.incident_description || item.description || 'No description'}
      </Text>

      <View style={styles.cardFooter}>
        <View style={styles.footerItem}>
          <MaterialIcons name="flag" size={14} color={getPriorityColor(item.severity || item.priority)} />
          <Text style={[styles.footerText, { color: getPriorityColor(item.severity || item.priority) }]}>
            {item.severity || item.priority || 'Medium'}
          </Text>
        </View>
        <View style={styles.footerItem}>
          <MaterialIcons name="location-on" size={14} color={COLORS.textSecondary} />
          <Text style={styles.footerText}>{item.location_name || 'N/A'}</Text>
        </View>
        {item.assigned_to_name && (
          <View style={styles.footerItem}>
            <MaterialIcons name="person" size={14} color={COLORS.textSecondary} />
            <Text style={styles.footerText} numberOfLines={1}>{item.assigned_to_name}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        <View style={[styles.summaryCard, { borderLeftColor: COLORS.primary }]}>
          <Text style={styles.summaryLabel}>Total</Text>
          <Text style={[styles.summaryValue, { color: COLORS.primary }]}>{stats.total}</Text>
        </View>
        <View style={[styles.summaryCard, { borderLeftColor: COLORS.error }]}>
          <Text style={styles.summaryLabel}>Open</Text>
          <Text style={[styles.summaryValue, { color: COLORS.error }]}>{stats.open}</Text>
        </View>
        <View style={[styles.summaryCard, { borderLeftColor: COLORS.warning }]}>
          <Text style={styles.summaryLabel}>In Progress</Text>
          <Text style={[styles.summaryValue, { color: COLORS.warning }]}>{stats.inProgress}</Text>
        </View>
        <View style={[styles.summaryCard, { borderLeftColor: COLORS.success }]}>
          <Text style={styles.summaryLabel}>Closed</Text>
          <Text style={[styles.summaryValue, { color: COLORS.success }]}>{stats.closed}</Text>
        </View>
      </View>

      {/* Filters */}
      <View style={styles.filtersContainer}>
        <View style={styles.filterHeader}>
          <MaterialIcons name="filter-list" size={18} color={COLORS.primary} />
          <Text style={styles.filtersTitle}>Filters</Text>
        </View>
        <View style={styles.filtersRow}>
          {/* Location Filter */}
          {isAdmin ? (
            <View style={styles.filterItem}>
              <Dropdown
                label="Location"
                value={selectedLocation}
                onValueChange={(val) => setSelectedLocation(String(val))}
                options={[
                  { label: 'All Locations', value: 'All' },
                  ...locations.map(loc => ({ label: loc.name, value: loc.id })),
                ]}
                icon="location-on"
              />
            </View>
          ) : (
            <View style={styles.filterItem}>
              <Text style={styles.inputLabel}>Location</Text>
              <View style={styles.disabledInput}>
                <MaterialIcons name="location-on" size={18} color={COLORS.textSecondary} />
                <Text style={styles.disabledInputText}>{currentUserOrgName || 'Loading...'}</Text>
              </View>
            </View>
          )}

          {/* Status Filter */}
          <View style={styles.filterItem}>
            <Dropdown
              label="Status"
              value={statusFilter}
              onValueChange={(val) => setStatusFilter(String(val))}
              options={statusOptions}
              icon="info"
            />
          </View>

          {/* Date Filter */}
          <View style={styles.filterItem}>
            <Dropdown
              label="Date Filter"
              value={dateFilter}
              onValueChange={(val) => setDateFilter(String(val))}
              options={dateFilterOptions}
              icon="calendar-today"
            />
          </View>

          {/* Custom Date Range */}
          {dateFilter === 'custom' && (
            <>
              <View style={styles.filterItem}>
                <Text style={styles.inputLabel}>Start Date</Text>
                <TouchableOpacity
                  style={styles.dateInput}
                  onPress={() => setShowStartDatePicker(true)}
                >
                  <MaterialIcons name="calendar-today" size={18} color={COLORS.textSecondary} />
                  <Text style={startDate ? styles.dateText : styles.datePlaceholder}>
                    {startDate || 'Select date'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.filterItem}>
                <Text style={styles.inputLabel}>End Date</Text>
                <TouchableOpacity
                  style={styles.dateInput}
                  onPress={() => setShowEndDatePicker(true)}
                >
                  <MaterialIcons name="calendar-today" size={18} color={COLORS.textSecondary} />
                  <Text style={endDate ? styles.dateText : styles.datePlaceholder}>
                    {endDate || 'Select date'}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>

        <View style={styles.recordCount}>
          <MaterialIcons name="assessment" size={16} color={COLORS.primary} />
          <Text style={styles.recordCountText}>
            Total Records: <Text style={styles.recordCountValue}>{incidents.length}</Text>
          </Text>
        </View>
      </View>

      {/* Incidents List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading incidents...</Text>
        </View>
      ) : incidents.length === 0 ? (
        <View style={styles.emptyState}>
          <MaterialIcons name="inbox" size={64} color={COLORS.border} />
          <Text style={styles.emptyStateTitle}>No Incidents Found</Text>
          <Text style={styles.emptyStateText}>There are no incidents matching your filters.</Text>
        </View>
      ) : (
        <FlatList
          data={incidents}
          renderItem={renderIncidentCard}
          keyExtractor={(item) => (item.ticket_number || item.id).toString()}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Date Pickers */}
      {showStartDatePicker && (
        <DateTimePicker
          value={startDate ? new Date(startDate) : new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleStartDateChange}
        />
      )}

      {showEndDatePicker && (
        <DateTimePicker
          value={endDate ? new Date(endDate) : new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleEndDateChange}
          minimumDate={startDate ? new Date(startDate) : undefined}
        />
      )}

      {/* Details Modal */}
      <Modal
        visible={detailsModal.visible}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailsModal({ visible: false, incident: null })}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Incident Details</Text>
              <TouchableOpacity onPress={() => setDetailsModal({ visible: false, incident: null })}>
                <MaterialIcons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {detailsModal.incident && (
                <>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Ticket Number:</Text>
                    <Text style={styles.detailValue}>#{detailsModal.incident.ticket_number || detailsModal.incident.id}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Description:</Text>
                    <Text style={styles.detailValue}>{detailsModal.incident.incident_description || detailsModal.incident.description}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Status:</Text>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(detailsModal.incident.status) + '20' }]}>
                      <Text style={[styles.statusText, { color: getStatusColor(detailsModal.incident.status) }]}>
                        {getStatusText(detailsModal.incident.status)}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Priority:</Text>
                    <View style={[styles.statusBadge, { backgroundColor: getPriorityColor(detailsModal.incident.severity || detailsModal.incident.priority) + '20' }]}>
                      <Text style={[styles.statusText, { color: getPriorityColor(detailsModal.incident.severity || detailsModal.incident.priority) }]}>
                        {detailsModal.incident.severity || detailsModal.incident.priority}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Location:</Text>
                    <Text style={styles.detailValue}>{detailsModal.incident.location_name || 'N/A'}</Text>
                  </View>
                  {detailsModal.incident.assigned_to_name && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Assigned To:</Text>
                      <Text style={styles.detailValue}>{detailsModal.incident.assigned_to_name}</Text>
                    </View>
                  )}
                  {detailsModal.incident.created_by_name && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Reported By:</Text>
                      <Text style={styles.detailValue}>{detailsModal.incident.created_by_name}</Text>
                    </View>
                  )}
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Created:</Text>
                    <Text style={styles.detailValue}>
                      {new Date(detailsModal.incident.created_on || detailsModal.incident.created_at).toLocaleString()}
                    </Text>
                  </View>
                </>
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setDetailsModal({ visible: false, incident: null })}
              >
                <Text style={styles.closeButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  summaryContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 12,
    borderLeftWidth: 4,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 2 },
      },
      android: {
        elevation: 2,
      },
    }),
  },
  summaryLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  filtersContainer: {
    backgroundColor: COLORS.surface,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  filtersTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  filtersRow: {
    gap: 12,
  },
  filterItem: {
    marginBottom: 8,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  disabledInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 12,
  },
  disabledInputText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 12,
  },
  dateText: {
    fontSize: 14,
    color: COLORS.text,
  },
  datePlaceholder: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  recordCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  recordCountText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  recordCountValue: {
    fontWeight: '700',
    color: COLORS.primary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 16,
  },
  emptyStateText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 8,
    textAlign: 'center',
  },
  listContent: {
    padding: 16,
    paddingTop: 0,
  },
  incidentCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 2 },
      },
      android: {
        elevation: 2,
      },
    }),
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  incidentTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  incidentId: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  incidentDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 12,
    lineHeight: 20,
  },
  cardFooter: {
    flexDirection: 'row',
    gap: 16,
    flexWrap: 'wrap',
  },
  footerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textTransform: 'capitalize',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  modalBody: {
    padding: 20,
  },
  detailRow: {
    marginBottom: 16,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 20,
  },
  modalFooter: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  closeButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
});

export default IncidentReport;
