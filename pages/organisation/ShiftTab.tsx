import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  Alert,
  Platform,
  Keyboard,
  TouchableWithoutFeedback,
  ActivityIndicator,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import useAuth from '../../hooks/useAuth';
import { getShifts, createShift, updateShift, deleteShift, Shift } from '../../api/organisation/shifts';

// Modern, vibrant color palette (matching report pages)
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

const ShiftTab = ({ locationOverride }: { locationOverride?: number | null } = {}) => {
  const { locationId } = useAuth();
  const effectiveLocationId = locationOverride ?? locationId;

  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Date Picker State
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [tempDate, setTempDate] = useState(new Date());

  useEffect(() => {
    fetchShifts();
  }, [effectiveLocationId]);

  const fetchShifts = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (effectiveLocationId) params.location_id = effectiveLocationId;
      const res = await getShifts(params);
      setShifts(Array.isArray(res) ? res : []);
    } catch (error) {
      console.error('Error fetching shifts:', error);
      Alert.alert('Error', 'Failed to fetch shifts');
    } finally {
      setLoading(false);
    }
  };

  // Time Helpers
  const formatTime = (date: Date) => {
    let hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // the hour '0' should be '12'
    const strMinutes = minutes < 10 ? '0' + minutes : minutes;
    return `${hours.toString().padStart(2, '0')}:${strMinutes} ${ampm}`;
  };

  const parseTime = (timeStr: string) => {
    if (!timeStr) return new Date();
    const [time, modifier] = timeStr.split(' ');
    let [hours, minutes] = time.split(':');
    let h = parseInt(hours, 10);
    const m = parseInt(minutes, 10);
    if (modifier === 'PM' && h !== 12) h += 12;
    if (modifier === 'AM' && h === 12) h = 0;
    const date = new Date();
    date.setHours(h, m, 0, 0);
    return date;
  };

  const handleTimeChange = (event: any, selectedDate?: Date, type?: 'start' | 'end') => {
    if (Platform.OS === 'android') {
      if (type === 'start') setShowStartPicker(false);
      else setShowEndPicker(false);
    }

    if (selectedDate) {
      const formatted = formatTime(selectedDate);
      if (type === 'start') setStartTime(formatted);
      else setEndTime(formatted);
    }
  };

  const validateForm = () => {
    if (!name.trim()) return 'Shift name is required';
    if (!startTime) return 'Start time is required';
    if (!endTime) return 'End time is required';
    return null;
  };

  const handleSave = async () => {
    const error = validateForm();
    if (error) {
      Alert.alert('Validation', error);
      return;
    }

    try {
      const payload = {
        name,
        start_time: startTime,
        end_time: endTime,
        location_id: Number(effectiveLocationId || 0),
      };

      if (isEditing && editingId) {
        await updateShift(editingId, payload);
        Alert.alert('Success', 'Shift updated successfully!');
      } else {
        await createShift(payload);
        Alert.alert('Success', 'Shift created successfully!');
      }
      resetForm();
      fetchShifts();
    } catch (err: any) {
      const msg = err?.message || 'Something went wrong';
      Alert.alert('Error', msg);
    }
  };

  const handleEdit = (shift: Shift) => {
    setName(shift.name);
    setStartTime(shift.start_time);
    setEndTime(shift.end_time);
    setIsEditing(true);
    setEditingId(shift.id);
  };

  const handleDelete = async (shift: Shift) => {
    Alert.alert('Delete Shift', `Delete shift "${shift.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteShift(shift.id);
            fetchShifts();
          } catch (err: any) {
            Alert.alert('Error', err.message || 'Failed to delete');
          }
        },
      },
    ]);
  };

  const resetForm = () => {
    setName('');
    setStartTime('');
    setEndTime('');
    setIsEditing(false);
    setEditingId(null);
  };

  const renderHeader = () => (
    <View style={{ gap: 20, marginBottom: 20 }}>
      <View style={styles.headerSection}>
        <View style={styles.headerContent}>
          <View style={styles.headerIconContainer}>
            <MaterialIcons name="schedule" size={28} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.screenTitle}>Shifts</Text>
            <Text style={styles.screenSubtitle}>Manage shift timings for this location</Text>
          </View>
        </View>
      </View>

      <View style={styles.filtersContainer}>
        <View style={styles.filterHeader}>
          <View style={styles.filterHeaderIcon}>
            <MaterialIcons name="add-circle" size={20} color={COLORS.primary} />
          </View>
          <Text style={styles.filterTitle}>Create New Shift</Text>
        </View>

        <View style={styles.filterInputsWrapper}>
          <View style={styles.inputRow}>
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Shift Name</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Shift Name"
                placeholderTextColor={COLORS.textSecondary}
              />
            </View>
          </View>

          <View style={styles.inputRow}>
            <View style={[styles.inputContainer, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.label}>Start Time</Text>
              <TouchableOpacity
                style={styles.dateInput}
                onPress={() => {
                  setTempDate(parseTime(startTime));
                  setShowStartPicker(true);
                }}
              >
                <Text style={startTime ? styles.dateText : styles.placeholderText}>
                  {startTime || 'Select Time'}
                </Text>
                <MaterialIcons name="access-time" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={[styles.inputContainer, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.label}>End Time</Text>
              <TouchableOpacity
                style={styles.dateInput}
                onPress={() => {
                  setTempDate(parseTime(endTime));
                  setShowEndPicker(true);
                }}
              >
                <Text style={endTime ? styles.dateText : styles.placeholderText}>
                  {endTime || 'Select Time'}
                </Text>
                <MaterialIcons name="access-time" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.buttonRow}>
            {isEditing && (
              <TouchableOpacity style={styles.cancelButton} onPress={resetForm}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <Text style={styles.saveButtonText}>{isEditing ? 'Update' : 'Add Shift'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.recordCount}>
            <View style={styles.recordCountIcon}>
              <MaterialIcons name="schedule" size={18} color={COLORS.primary} />
            </View>
            <Text style={styles.recordCountText}>
              Total Shifts: <Text style={styles.recordCountValue}>{shifts.length}</Text>
            </Text>
          </View>
        </View>
      </View>
    </View>
  );

  const renderItem = ({ item, index }: { item: Shift; index: number }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderLeft}>
          <View style={styles.avatarCircle}>
            <MaterialIcons name="schedule" size={24} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{item.name}</Text>
            <View style={styles.timeRow}>
              <MaterialIcons name="access-time" size={14} color={COLORS.accent} />
              <Text style={styles.cardSubtitle}>{item.start_time} - {item.end_time}</Text>
            </View>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity onPress={() => handleEdit(item)} style={{ marginRight: 12 }}>
            <MaterialIcons name="edit" size={20} color={COLORS.primary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleDelete(item)}>
            <MaterialIcons name="delete-outline" size={20} color={COLORS.error} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <View style={styles.container}>
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading shifts...</Text>
          </View>
        )}

        <FlatList
          data={shifts}
          renderItem={renderItem}
          keyExtractor={(item) => item.id.toString()}
          ListHeaderComponent={renderHeader}
          contentContainerStyle={styles.listContent}
          scrollEnabled={true}
          nestedScrollEnabled={true}
          ListEmptyComponent={
            !loading ? (
              <View style={styles.emptyState}>
                <View style={styles.emptyIconContainer}>
                  <MaterialIcons name="event-busy" size={64} color={COLORS.greyLight} />
                </View>
                <Text style={styles.emptyStateTitle}>No Shifts Found</Text>
                <Text style={styles.emptyStateText}>Create a new shift to get started</Text>
              </View>
            ) : null
          }
          showsVerticalScrollIndicator={false}
        />

        {/* Date Pickers */}
        {showStartPicker && (
          <DateTimePicker
            value={tempDate}
            mode="time"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={(e, date) => handleTimeChange(e, date, 'start')}
          />
        )}
        {showEndPicker && (
          <DateTimePicker
            value={tempDate}
            mode="time"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={(e, date) => handleTimeChange(e, date, 'end')}
          />
        )}
      </View>
    </TouchableWithoutFeedback>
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
  inputRow: {
    flexDirection: 'row',
    marginBottom: 0,
  },
  inputContainer: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.surface,
  },
  dateInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    gap: 10,
  },
  dateText: {
    fontSize: 14,
    color: COLORS.text,
  },
  placeholderText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 4,
    gap: 12,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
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
  saveButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  cancelButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
  },
  cancelButtonText: {
    color: COLORS.textSecondary,
    fontWeight: '600',
    fontSize: 14,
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
  // Card Styles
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
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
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
  // Old styles (kept for reference, can be removed later)
  formSection: {
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  tableContainer: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  headerCell: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    alignItems: 'center',
  },
  rowEven: {
    backgroundColor: '#f8f8fc',
  },
  rowOdd: {
    backgroundColor: '#ffffff',
  },
  cell: {
    fontSize: 13,
    color: COLORS.text,
    fontWeight: '500',
  },
  emptyText: {
    color: COLORS.textSecondary,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
});

export const Shifts = ShiftTab;
export default ShiftTab;
