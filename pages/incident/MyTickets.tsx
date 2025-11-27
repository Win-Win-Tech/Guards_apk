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
import { getMyAssignedTicketsDashboard, resolveIncident } from '../../api/incidents';
import useAuth from '../../hooks/useAuth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAuthData } from '../../utils/session';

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

const MyTickets = () => {
  const { role, userId, loading: authLoading, isSuperAdmin, isAdmin } = useAuth();

  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('this_month');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [detailsModal, setDetailsModal] = useState<{ visible: boolean; ticket: any | null }>({
    visible: false,
    ticket: null,
  });
  const [resolveModal, setResolveModal] = useState<{ visible: boolean; ticket: any | null; notes: string }>({
    visible: false,
    ticket: null,
    notes: '',
  });
  const [resolving, setResolving] = useState(false);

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
    { label: 'Resolved', value: 'resolved' },
  ];

  // Fetch my tickets
  useEffect(() => {
    const fetchTickets = async () => {
      // Don't fetch for superadmin
      // Don't fetch for superadmin or if auth is still loading
      if (isSuperAdmin || authLoading) {
        return;
      }

      setLoading(true);
      try {
        // Get userId from useAuth; fall back to AsyncStorage and persisted auth object
        let currentUserId: string | number | null = userId ?? null;
        if (!currentUserId) {
          const storedUserId = await AsyncStorage.getItem('userId');
          currentUserId = storedUserId;
        }

        // Final fallback: read persisted auth blob and extract common id fields
        if (!currentUserId) {
          try {
            const storedAuth = await getAuthData();
            console.log('storedAuth:', storedAuth);
            if (storedAuth) {
              // Try all possible keys, including string and nested user object
              currentUserId =
                storedAuth.user_id ||
                storedAuth.userId ||
                storedAuth.id ||
                (storedAuth.user && (storedAuth.user.id || storedAuth.user.user_id)) ||
                null;
              console.log('user_id:', storedAuth?.user_id, 'userId:', storedAuth?.userId, 'id:', storedAuth?.id, 'user?.id:', storedAuth?.user?.id);

              // Fallback: Try to extract user_id from JWT token if still not found
              if (!currentUserId && (storedAuth.token || storedAuth.access)) {
                const jwt = storedAuth.token || storedAuth.access;
                if (jwt) {
                  const parts = jwt.split('.');
                  if (parts && parts.length > 1) {
                    try {
                      const payload = parts[1];
                      // atob polyfill for React Native
                      const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
                      const decodedStr = (typeof atob === 'function')
                        ? atob(base64)
                        : (typeof Buffer !== 'undefined' ? Buffer.from(base64, 'base64').toString('binary') : null);

                      if (!decodedStr) throw new Error('No base64 decode method available');

                      const jsonPayload = decodeURIComponent(
                        decodedStr
                          .split('')
                          .map(function(c) {
                            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
                          })
                          .join('')
                      );
                      const decoded = JSON.parse(jsonPayload);
                      currentUserId = decoded.user_id || decoded.userId || decoded.id || null;
                      console.log('Extracted userId from JWT:', currentUserId);
                    } catch (e) {
                      console.warn('Failed to parse userId from JWT', e);
                    }
                  } else {
                    console.warn('Stored JWT does not have expected format (header.payload.signature)');
                  }
                }
              }
            }
          } catch (e) {
            console.warn('Failed to read persisted auth blob for userId fallback', e);
          }
        }

        if (!currentUserId) {
          console.warn('MyTickets: userId missing', {
            contextUserId: userId,
          });
          // Try to log stored values for debugging (non-blocking)
          try {
            const storedUserIdDebug = await AsyncStorage.getItem('userId');
            const storedAuthDebug = await getAuthData();
            console.debug('MyTickets debug - storedUserId:', storedUserIdDebug, 'storedAuth:', storedAuthDebug);
          } catch (e) {
            console.debug('MyTickets debug: failed to read debug storage', e);
          }

          // Do not show a blocking alert on mobile like the web; show empty state instead
          setTickets([]);
          setLoading(false);
          return;
        }

        console.log('MyTickets: using userId', currentUserId);

        const filters: any = {
          dateFilter,
          userId: currentUserId,
        };

        // Status filter
        if (statusFilter !== 'all') {
          filters.status = statusFilter;
        }

        // Custom date range
        if (dateFilter === 'custom') {
          if (startDate) filters.startDate = startDate;
          if (endDate) filters.endDate = endDate;
        }

        const res = await getMyAssignedTicketsDashboard(filters);
        console.log('MyTickets: API response', res);
        setTickets(Array.isArray(res) ? res : []);
      } catch (error) {
        console.error('Error fetching tickets:', error);
        Alert.alert('Error', 'Failed to load your tickets');
      } finally {
        setLoading(false);
      }
    };

    fetchTickets();
  }, [statusFilter, dateFilter, startDate, endDate, isSuperAdmin, userId, authLoading]);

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

  const handleResolveTicket = async () => {
    if (!resolveModal.ticket) return;

    setResolving(true);
    try {
      await resolveIncident(
        resolveModal.ticket.ticket_number || resolveModal.ticket.id,
        resolveModal.notes
      );

      Alert.alert('Success', 'Ticket resolved successfully');
      setResolveModal({ visible: false, ticket: null, notes: '' });

      // Refresh tickets
      const currentUserId = userId || await AsyncStorage.getItem('userId');
      if (currentUserId) {
        const filters: any = {
          dateFilter,
          userId: currentUserId,
        };
        if (statusFilter !== 'all') filters.status = statusFilter;
        if (dateFilter === 'custom') {
          if (startDate) filters.startDate = startDate;
          if (endDate) filters.endDate = endDate;
        }
        const res = await getMyAssignedTicketsDashboard(filters);
        setTickets(Array.isArray(res) ? res : []);
      }
    } catch (error) {
      console.error('Error resolving ticket:', error);
      Alert.alert('Error', 'Failed to resolve ticket');
    } finally {
      setResolving(false);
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
      case 'resolved':
        return 'Resolved';
      default:
        return status || 'Unknown';
    }
  };

  const getSummaryStats = () => {
    const total = tickets.length;
    const open = tickets.filter(t => t.status?.toLowerCase() === 'open').length;
    const inProgress = tickets.filter(t => ['in_progress', 'inprogress', 'in-progress'].includes(t.status?.toLowerCase())).length;
    const closed = tickets.filter(t => ['resolved', 'closed', 'close'].includes(t.status?.toLowerCase())).length;
    return { total, open, inProgress, closed };
  };

  const stats = getSummaryStats();

  // Show message for superadmin
  if (isSuperAdmin) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyState}>
          <MaterialIcons name="info" size={64} color={COLORS.border} />
          <Text style={styles.emptyStateTitle}>Not Available</Text>
          <Text style={styles.emptyStateText}>
            My Tickets feature is not available for Super Admin users.
          </Text>
          <Text style={styles.emptyStateSubtext}>
            Super Admins can view all incidents in the "Incidents" tab.
          </Text>
        </View>
      </View>
    );
  }

  const renderTicketCard = ({ item }: { item: any }) => (
    <View style={styles.ticketCard}>
      <TouchableOpacity
        style={styles.cardContent}
        onPress={() => setDetailsModal({ visible: true, ticket: item })}
      >
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.ticketTitle} numberOfLines={1}>
              {item.incident_description || item.title || 'Untitled Ticket'}
            </Text>
            <Text style={styles.ticketId}>#{item.ticket_number || item.id}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
            <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
              {getStatusText(item.status)}
            </Text>
          </View>
        </View>

        <Text style={styles.ticketDescription} numberOfLines={2}>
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
        </View>
      </TouchableOpacity>

      {item.status?.toLowerCase() !== 'resolved' && item.status?.toLowerCase() !== 'closed' && (
        <TouchableOpacity
          style={styles.resolveButton}
          onPress={() => setResolveModal({ visible: true, ticket: item, notes: '' })}
        >
          <MaterialIcons name="check-circle" size={18} color="#fff" />
          <Text style={styles.resolveButtonText}>Resolve</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        <View style={[styles.summaryCard, { borderLeftColor: COLORS.primary }]}>
          <Text style={styles.summaryLabel}>My Tickets</Text>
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
          <MaterialIcons name="assignment" size={16} color={COLORS.primary} />
          <Text style={styles.recordCountText}>
            My Tickets: <Text style={styles.recordCountValue}>{tickets.length}</Text>
          </Text>
        </View>
      </View>

      {/* Tickets List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading your tickets...</Text>
        </View>
      ) : tickets.length === 0 ? (
        <View style={styles.emptyState}>
          <MaterialIcons name="assignment" size={64} color={COLORS.border} />
          <Text style={styles.emptyStateTitle}>No Tickets Found</Text>
          <Text style={styles.emptyStateText}>You don't have any tickets assigned to you.</Text>
        </View>
      ) : (
        <FlatList
          data={tickets}
          renderItem={renderTicketCard}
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
        onRequestClose={() => setDetailsModal({ visible: false, ticket: null })}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Ticket Details</Text>
              <TouchableOpacity onPress={() => setDetailsModal({ visible: false, ticket: null })}>
                <MaterialIcons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {detailsModal.ticket && (
                <>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Ticket Number:</Text>
                    <Text style={styles.detailValue}>#{detailsModal.ticket.ticket_number || detailsModal.ticket.id}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Description:</Text>
                    <Text style={styles.detailValue}>{detailsModal.ticket.incident_description || detailsModal.ticket.description}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Status:</Text>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(detailsModal.ticket.status) + '20' }]}>
                      <Text style={[styles.statusText, { color: getStatusColor(detailsModal.ticket.status) }]}>
                        {getStatusText(detailsModal.ticket.status)}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Priority:</Text>
                    <View style={[styles.statusBadge, { backgroundColor: getPriorityColor(detailsModal.ticket.severity || detailsModal.ticket.priority) + '20' }]}>
                      <Text style={[styles.statusText, { color: getPriorityColor(detailsModal.ticket.severity || detailsModal.ticket.priority) }]}>
                        {detailsModal.ticket.severity || detailsModal.ticket.priority}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Location:</Text>
                    <Text style={styles.detailValue}>{detailsModal.ticket.location_name || 'N/A'}</Text>
                  </View>
                  {detailsModal.ticket.created_by_name && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Reported By:</Text>
                      <Text style={styles.detailValue}>{detailsModal.ticket.created_by_name}</Text>
                    </View>
                  )}
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Created:</Text>
                    <Text style={styles.detailValue}>
                      {new Date(detailsModal.ticket.created_on || detailsModal.ticket.created_at).toLocaleString()}
                    </Text>
                  </View>
                </>
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setDetailsModal({ visible: false, ticket: null })}
              >
                <Text style={styles.closeButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Resolve Modal */}
      <Modal
        visible={resolveModal.visible}
        transparent
        animationType="slide"
        onRequestClose={() => setResolveModal({ visible: false, ticket: null, notes: '' })}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Resolve Ticket</Text>
              <TouchableOpacity onPress={() => setResolveModal({ visible: false, ticket: null, notes: '' })}>
                <MaterialIcons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <Text style={styles.resolveText}>
                Are you sure you want to resolve ticket <Text style={{ fontWeight: '700' }}>#{resolveModal.ticket?.ticket_number || resolveModal.ticket?.id}</Text>?
              </Text>
              <Text style={styles.resolveSubtext}>
                {resolveModal.ticket?.incident_description || resolveModal.ticket?.title}
              </Text>

              <Text style={styles.inputLabel}>Resolution Notes (Optional)</Text>
              <TextInput
                style={styles.textArea}
                value={resolveModal.notes}
                onChangeText={(text) => setResolveModal({ ...resolveModal, notes: text })}
                placeholder="Add any notes about the resolution..."
                placeholderTextColor={COLORS.textSecondary}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setResolveModal({ visible: false, ticket: null, notes: '' })}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmButton, resolving && styles.buttonDisabled]}
                onPress={handleResolveTicket}
                disabled={resolving}
              >
                {resolving ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.confirmButtonText}>Resolve Ticket</Text>
                )}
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
  emptyStateSubtext: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  listContent: {
    padding: 16,
    paddingTop: 0,
  },
  ticketCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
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
  cardContent: {
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  ticketTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  ticketId: {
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
  ticketDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 12,
    lineHeight: 20,
  },
  cardFooter: {
    flexDirection: 'row',
    gap: 16,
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
  resolveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.success,
    paddingVertical: 12,
  },
  resolveButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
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
  resolveText: {
    fontSize: 14,
    color: COLORS.text,
    marginBottom: 8,
  },
  resolveSubtext: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 16,
  },
  textArea: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: COLORS.text,
    minHeight: 100,
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 12,
  },
  closeButton: {
    flex: 1,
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
  cancelButton: {
    flex: 1,
    backgroundColor: COLORS.border,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  confirmButton: {
    flex: 1,
    backgroundColor: COLORS.success,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  confirmButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});

export default MyTickets;
