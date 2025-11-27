import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useDispatch, useSelector } from 'react-redux';
import Dropdown from '../../components/Dropdown';
import Loading from '../../components/Loading';
import MoreCheckpoints from '../../components/MoreCheckPoints';
import {
  assignShifts,
  getShifts as getShiftsBasedOnLocationId,
  getCheckpoints as getCheckpointBasedOnLocationId,
  getAssignments as getAssignedShiftsByGuardId,
  updateAssignment,
  deleteAssignment,
  getUserById,
  getCheckpointTemplates as getCheckpointTemplatesByShiftAndLocation,
} from '../../api';
import {
  setShift,
  setCheckpoint,
  setLoading as setOrgLoading,
  setError as setOrgErr,
} from '../../store/organizationSlice';

export const AssignShift = () => {
  const route = useRoute();
  const navigation = useNavigation();
  // @ts-ignore
  const { userId: id, userName: name } = route.params || {};

  const [organisationId, setOrganisationId] = useState('');
  const dispatch = useDispatch();

  const [user, setUser] = useState<any>(null);

  // All state declarations first
  const [form, setForm] = useState({
    organisation: '',
    shift: '',
    start_date: '',
    end_date: '',
    checkpoints: [] as any[],
  });

  const [shifts, setShifts] = useState<any[]>([]);
  const [assignedShifts, setAssignedShifts] = useState<any[]>([]);

  // Date/Time picker states
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedCheckpointId, setSelectedCheckpointId] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [errors, setErrors] = useState({ checkpoint: false, time: false });
  const [shiftsLoading, setShiftsLoading] = useState(false);
  const [assignedLoading, setAssignedLoading] = useState(false);
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
  const [templatesLoading, setTemplatesLoading] = useState(false);

  // @ts-ignore
  const { shiftsList, checkpointList } = useSelector((state: any) => state.org);

  // Format date to YYYY-MM-DD for API
  const formatDateLocal = (date: string | Date) => {
    if (!date) return '';
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Convert Date object to 12-hour format string (hh:mm AM/PM)
  const formatTimeTo12Hour = (date: Date) => {
    if (!date) return '';
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const hour12 = hours % 12 || 12;
    return `${hour12.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')} ${ampm}`;
  };

  // Convert Date object to 24-hour format string (HH:mm)
  const formatTimeTo24Hour = (date: Date) => {
    if (!date) return '';
    const hours = date.getHours();
    const minutes = date.getMinutes();
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  };

  // Convert 12-hour format string to Date object
  const parseTimeStringToDate = (timeStr: string) => {
    if (!timeStr) return null;

    // Check if it's 12-hour format with AM/PM
    if (timeStr.includes('AM') || timeStr.includes('PM')) {
      const [time, period] = timeStr.split(' ');
      let [hours, minutes] = time.split(':');
      let h = parseInt(hours, 10);

      // Convert 12-hour to 24-hour
      if (period === 'PM' && h !== 12) {
        h += 12;
      }
      if (period === 'AM' && h === 12) {
        h = 0;
      }

      const date = new Date();
      date.setHours(h, parseInt(minutes, 10), 0, 0);
      return date;
    } else {
      // 24-hour format
      const [hours, minutes] = timeStr.split(':');
      const date = new Date();
      date.setHours(parseInt(hours, 10), parseInt(minutes, 10), 0, 0);
      return date;
    }
  };

  // Helper to convert time to minutes for comparison
  const timeToMinutes = (timeStr: string) => {
    if (!timeStr) return 0;

    // Check if time has AM/PM (12-hour format)
    if (timeStr.includes('AM') || timeStr.includes('PM')) {
      const [time, period] = timeStr.split(' ');
      let [hours, minutes] = time.split(':');
      let h = parseInt(hours, 10);

      // Convert 12-hour to 24-hour
      if (period === 'PM' && h !== 12) {
        h += 12;
      }
      if (period === 'AM' && h === 12) {
        h = 0;
      }

      return h * 60 + parseInt(minutes, 10);
    } else {
      // 24-hour format (HH:mm or HH:mm:ss)
      const [h, m] = timeStr.split(':');
      return parseInt(h, 10) * 60 + parseInt(m, 10);
    }
  };

  const fetchUser = async () => {
    try {
      const res = await getUserById(id);

      if (res) {
        setUser(res);
        // Handle both nested location object and flat location_id
        const locId = res.location?.id || res.location_id;

        setForm((prev) => ({
          ...prev,
          organisation: locId ? String(locId) : "",
        }));

        if (locId) {
          setOrganisationId(String(locId));
          await getShifts(String(locId));
          await getChekpointList(String(locId));
        }
      }
    } catch {
      Alert.alert("Error", "Failed to fetch user details");
    }
  };

  const handleEdit = (assignment: any) => {
    setEditingId(assignment.id);
    const newForm = {
      organisation: organisationId,
      shift: assignment.shift_details?.id || assignment.shift,
      start_date: assignment.start_date,
      end_date: assignment.end_date,
      checkpoints: assignment.checkpoints || assignment.checkpoint_details || [],
    };
    setForm(newForm);
    setSelectedTemplate(null); // Clear template when editing
  };

  const handleCancel = () => {
    setForm({ organisation: organisationId, shift: '', start_date: '', end_date: '', checkpoints: [] });
    setEditingId(null);
    setSelectedCheckpointId('');
    setSelectedTime('');
    setErrors({ checkpoint: false, time: false });
    setSelectedTemplate(null);
  };

  const getChekpointList = async (locId: string) => {
    try {
      dispatch(setOrgLoading(true));
      const res = await getCheckpointBasedOnLocationId({ location_id: locId });
      console.log('Checkpoints fetched:', res);
      if (res && Array.isArray(res)) {
        dispatch(setCheckpoint(res));
      } else {
        console.log('No checkpoints returned or invalid format');
        dispatch(setCheckpoint([]));
        dispatch(setOrgErr('Failed to fetch checkpoints'));
      }
    } catch (err: any) {
      console.error('Error fetching checkpoints:', err);
      dispatch(setCheckpoint([]));
      dispatch(setOrgErr(err.message));
    } finally {
      dispatch(setOrgLoading(false));
    }
  };

  const fetchTemplates = async () => {
    if (!form.shift || !organisationId) {
      setTemplates([]);
      return;
    }

    try {
      setTemplatesLoading(true);
      const res = await getCheckpointTemplatesByShiftAndLocation({ shift_id: form.shift, location_id: organisationId });
      if (Array.isArray(res)) {
        setTemplates(res);
      } else {
        setTemplates([]);
      }
    } catch (err) {
      console.error('Error fetching templates:', err);
      setTemplates([]);
    } finally {
      setTemplatesLoading(false);
    }
  };

  const addCheckpoint = () => {
    const checkpointValid = !!selectedCheckpointId;
    const timeValid = !!selectedTime;

    if (!checkpointValid || !timeValid) {
      setErrors({ checkpoint: !checkpointValid, time: !timeValid });
      return;
    }

    // Validate time is within shift range
    const currentShift = shifts.find((s) => String(s.id) === String(form.shift));
    if (currentShift) {
      const selectedDate = parseTimeStringToDate(selectedTime);
      if (selectedDate) {
        const selectedMinutes = selectedDate.getHours() * 60 + selectedDate.getMinutes();
        const shiftStartMinutes = timeToMinutes(currentShift.start_time);
        const shiftEndMinutes = timeToMinutes(currentShift.end_time);

        // Handle overnight shifts (end time < start time)
        let isValidTime = false;
        if (shiftEndMinutes < shiftStartMinutes) {
          // Overnight shift: valid if time >= start OR time <= end
          isValidTime = selectedMinutes >= shiftStartMinutes || selectedMinutes <= shiftEndMinutes;
        } else {
          // Regular shift: valid if start <= time <= end
          isValidTime = selectedMinutes >= shiftStartMinutes && selectedMinutes <= shiftEndMinutes;
        }

        if (!isValidTime) {
          const startTime = currentShift.start_time;
          const endTime = currentShift.end_time;
          Alert.alert('Warning', `Time must be between ${startTime} and ${endTime}`);
          setErrors({ ...errors, time: true });
          return;
        }
      }
    }

    const alreadyAdded = form.checkpoints.find(
      (cp) => String(cp.checkpoint_id) === String(selectedCheckpointId)
    );
    if (alreadyAdded) {
      Alert.alert('Warning', 'This checkpoint is already added');
      return;
    }

    // Convert 12-hour format to 24-hour format for payload
    const dateObj = parseTimeStringToDate(selectedTime);
    const time24Hour = dateObj ? formatTimeTo24Hour(dateObj) : selectedTime;

    const updated = [
      ...form.checkpoints,
      { checkpoint_id: selectedCheckpointId, time: time24Hour },
    ];
    setForm({ ...form, checkpoints: updated });
    setSelectedCheckpointId('');
    setSelectedTime('');
    setErrors({ checkpoint: false, time: false });
  };

  const removeCheckpoint = (id: any) => {
    const updated = form.checkpoints.filter((cp) => String(cp.checkpoint_id) !== String(id));
    setForm({ ...form, checkpoints: updated });
  };

  const handleStartDateSelect = (event: any, date?: Date) => {
    setShowStartDatePicker(false);
    if (date) {
      const dateStr = date.toISOString().split('T')[0];
      setForm({ ...form, start_date: dateStr });
    }
  };

  const handleEndDateSelect = (event: any, date?: Date) => {
    setShowEndDatePicker(false);
    if (date) {
      const dateStr = date.toISOString().split('T')[0];
      setForm({ ...form, end_date: dateStr });
    }
  };

  const handleTimeSelect = (event: any, date?: Date) => {
    setShowTimePicker(false);
    if (date) {
      const formattedTime12Hour = formatTimeTo12Hour(date);
      setSelectedTime(formattedTime12Hour);
      setErrors({ ...errors, time: false });
    }
  };

  const handleChange = (field: string, value: any) => {
    setForm(prev => ({ ...prev, [field]: value }));

    if (field === 'organisation') {
      getShifts(value);
      setForm((prev) => ({ ...prev, shift: '' }));
    }
    if (field === 'shift') {
      setForm((prev) => ({ ...prev, shift: value, checkpoints: [] }));
      setSelectedTemplate(null);
    }
  };

  const handleTemplateSelect = (templateId: any) => {
    const newValue = templates.find(t => String(t.id) === String(templateId));
    if (!newValue) {
      setSelectedTemplate(null);
      setForm((prev) => ({
        ...prev,
        checkpoints: [],
      }));
      return;
    }

    setSelectedTemplate(newValue);

    // Convert template checkpoints to form format
    const templateCheckpoints = newValue.checkpoints?.map((cp: any) => ({
      checkpoint_id: cp.checkpoint?.id || cp.checkpoint_id,
      time: cp.time || '',
    })) || [];

    // Set checkpoints from template
    setForm((prev) => ({
      ...prev,
      checkpoints: templateCheckpoints,
    }));
  };

  // Filter shifts whenever org or shiftsList changes
  useEffect(() => {
    if (!form.organisation || !shiftsList) return setShifts([]);
    // Filter by string comparison to handle UUIDs safely
    const filtered = shiftsList.filter((shift: any) =>
      String(shift.location) === String(form.organisation) ||
      String(shift.location_id) === String(form.organisation)
    );
    setShifts(filtered);
  }, [form.organisation, shiftsList]);

  // Debug: Log checkpointList changes
  useEffect(() => {
    console.log('CheckpointList updated:', checkpointList);
    console.log('CheckpointList length:', checkpointList?.length);
  }, [checkpointList]);

  // Fetch templates when shift or location changes
  useEffect(() => {
    fetchTemplates();
  }, [form.shift, organisationId]);

  // Filtered checkpoint options (exclude already selected)
  const availableCheckpoints = (checkpointList || []).filter(
    (cp: any) => !form.checkpoints.some((sel) => String(sel.checkpoint_id) === String(cp.id))
  );

  // Debug: Log available checkpoints
  useEffect(() => {
    console.log('Available checkpoints:', availableCheckpoints);
    const checkpointOptions = availableCheckpoints.map((cp: any) => ({ label: cp.label || cp.name, value: cp.id }));
    console.log('Checkpoint dropdown options:', checkpointOptions);
  }, [availableCheckpoints.length, checkpointList]);

  const fetchAssignedShifts = async () => {
    setAssignedLoading(true);
    try {
      const res = await getAssignedShiftsByGuardId({ user_id: id });
      if (Array.isArray(res)) {
        setAssignedShifts(res);
      }
    } catch {
      Alert.alert("Error", "Failed to fetch assigned shifts");
    } finally {
      setAssignedLoading(false);
    }
  };

  const getShifts = async (value: string) => {
    try {
      dispatch(setOrgLoading(true));
      const res = await getShiftsBasedOnLocationId({ location_id: value });
      if (res) {
        dispatch(setShift(res));
      } else {
        dispatch(setOrgErr('Failed to fetch shifts'));
      }
    } catch (err: any) {
      dispatch(setOrgErr(err.message));
    } finally {
      dispatch(setOrgLoading(false));
    }
  };

  useEffect(() => {
    fetchUser();
    fetchAssignedShifts();
  }, []);

  const handleSave = async () => {
    if (isSaving) return;

    if (!form.shift || !form.start_date || !form.end_date || form.checkpoints.length === 0) {
      Alert.alert('Warning', 'Please select shift, start date and end date');
      return;
    }

    if (form.end_date < form.start_date) {
      Alert.alert('Warning', 'End date must be after start date');
      return;
    }

    setIsSaving(true);

    const payload = {
      guard: id,
      shift: form.shift,
      start_date: formatDateLocal(form.start_date),
      end_date: formatDateLocal(form.end_date),
      checkpoints: form.checkpoints,
      location: organisationId,
    };

    try {
      let res;
      if (editingId) {
        res = await updateAssignment(editingId, payload as any);
      } else {
        res = await assignShifts(payload as any);
      }

      // Check success based on response structure
      if (!res && !res?.id) {
        // Some APIs return empty object on success or specific structure
      }

      Alert.alert('Success', editingId ? 'Shift updated successfully!' : 'Shift assigned successfully!');
      fetchAssignedShifts();
      setForm({ organisation: organisationId, shift: '', start_date: '', end_date: '', checkpoints: [] });
      setEditingId(null);
      setSelectedTemplate(null);
      setIsSaving(false);

    } catch (error: any) {
      const msg = error?.response?.data?.error || 'Something went wrong';
      Alert.alert('Error', msg);
      setIsSaving(false);
    }
  };

  const handleDelete = async (assignmentId: number) => {
    Alert.alert(
      'Delete Assignment',
      'Are you sure you want to delete this shift assignment?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const res = await deleteAssignment(assignmentId);
            if (res.success) {
              Alert.alert('Success', 'Shift assignment deleted successfully!');
              fetchAssignedShifts();
            } else {
              Alert.alert('Error', 'Failed to delete assignment');
            }
          }
        }
      ]
    );
  };

  const renderAssignmentItem = ({ item, index }: { item: any, index: number }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>
          {index + 1}. {item.shift_details?.name || item.shift}
        </Text>
        <View style={styles.cardActions}>
          <TouchableOpacity onPress={() => handleEdit(item)} style={styles.actionButton}>
            <MaterialIcons name="edit" size={20} color="#2563eb" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.actionButton}>
            <MaterialIcons name="delete" size={20} color="#ef4444" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>Start:</Text>
        <Text style={styles.cardValue}>{item.start_date}</Text>
      </View>
      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>End:</Text>
        <Text style={styles.cardValue}>{item.end_date}</Text>
      </View>

      <View style={styles.checkpointsContainer}>
        <Text style={styles.cardLabel}>Checkpoints:</Text>
        <View style={styles.checkpointsList}>
          {item.checkpoint_details?.slice(0, 2).map((cp: any) => (
            <View key={cp.checkpoint_id} style={styles.checkpointBadge}>
              <Text style={styles.checkpointText}>
                {cp.label || 'Unnamed'} ({cp.time})
              </Text>
            </View>
          ))}
          {item.checkpoint_details?.length > 2 && <MoreCheckpoints row={item} />}
        </View>
      </View>
    </View>
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Assign Shift: {name}</Text>
      </View>

      <View style={styles.form}>
        {/* Organisation (Read Only) */}
        <Text style={styles.label}>Organisation</Text>
        <View style={styles.readOnlyInput}>
          <Text>{user?.location?.name || "No organisation"}</Text>
        </View>

        {/* Shift */}
        <Text style={styles.label}>Select Shift</Text>
        <Dropdown
          label="Select Shift"
          value={form.shift}
          onValueChange={(val) => handleChange('shift', val)}
          options={shifts.map(s => ({ label: s.name, value: s.id }))}
          icon="schedule"
        />

        {/* Dates */}
        <View style={styles.row}>
          <View style={styles.col}>
            <Text style={styles.label}>Start Date</Text>
            <TouchableOpacity style={styles.dateInput} onPress={() => setShowStartDatePicker(true)}>
              <Text>{form.start_date || 'Select Date'}</Text>
              <MaterialIcons name="calendar-today" size={20} color="#666" />
            </TouchableOpacity>
          </View>
          <View style={styles.col}>
            <Text style={styles.label}>End Date</Text>
            <TouchableOpacity style={styles.dateInput} onPress={() => setShowEndDatePicker(true)}>
              <Text>{form.end_date || 'Select Date'}</Text>
              <MaterialIcons name="calendar-today" size={20} color="#666" />
            </TouchableOpacity>
          </View>
        </View>

        {showStartDatePicker && (
          <DateTimePicker
            value={form.start_date ? new Date(form.start_date) : new Date()}
            mode="date"
            onChange={handleStartDateSelect}
            minimumDate={new Date()}
          />
        )}
        {showEndDatePicker && (
          <DateTimePicker
            value={form.end_date ? new Date(form.end_date) : new Date()}
            mode="date"
            onChange={handleEndDateSelect}
            minimumDate={form.start_date ? new Date(form.start_date) : new Date()}
          />
        )}

        {/* Template */}
        <Text style={styles.label}>Checkpoint Template (Optional)</Text>
        <Dropdown
          label={templatesLoading ? "Loading..." : "Select Template"}
          value={selectedTemplate?.id}
          onValueChange={handleTemplateSelect}
          options={templates.map(t => ({ label: t.template_name || t.name, value: t.id }))}
          icon="layers"
        />

        {/* Add Checkpoint */}
        <Text style={styles.label}>Add Checkpoint</Text>
        <View style={styles.row}>
          <View style={[styles.col, { flex: 2 }]}>
            <Dropdown
              label="Checkpoint"
              value={selectedCheckpointId}
              onValueChange={(val) => setSelectedCheckpointId(String(val))}
              options={availableCheckpoints.map((cp: any) => ({ label: cp.label || cp.name, value: cp.id }))}
            />
          </View>
          <View style={[styles.col, { flex: 1 }]}>
            <TouchableOpacity style={styles.dateInput} onPress={() => setShowTimePicker(true)}>
              <Text>{selectedTime || 'Time'}</Text>
              <MaterialIcons name="access-time" size={20} color="#666" />
            </TouchableOpacity>
          </View>
        </View>
        {showTimePicker && (
          <DateTimePicker
            value={new Date()}
            mode="time"
            onChange={handleTimeSelect}
          />
        )}

        <TouchableOpacity style={styles.addButton} onPress={addCheckpoint}>
          <Text style={styles.addButtonText}>Add Checkpoint</Text>
        </TouchableOpacity>

        {/* Added Checkpoints Chips */}
        <View style={styles.chipsContainer}>
          {form.checkpoints.map((cp) => {
            const cpMeta = checkpointList.find((c: any) => String(c.id) === String(cp.checkpoint_id));
            return (
              <View key={cp.checkpoint_id} style={styles.chip}>
                <Text style={styles.chipText}>
                  {cpMeta?.label || cpMeta?.name || cp.checkpoint_id} – {cp.time}
                </Text>
                <TouchableOpacity onPress={() => removeCheckpoint(cp.checkpoint_id)}>
                  <MaterialIcons name="close" size={16} color="#666" />
                </TouchableOpacity>
              </View>
            );
          })}
        </View>

        {/* Actions */}
        <View style={styles.formActions}>
          {editingId && (
            <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.saveButton, isSaving && { opacity: 0.7 }]}
            onPress={handleSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.saveButtonText}>{editingId ? 'Update' : 'Save'}</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Assigned Shifts List */}
      <View style={styles.listContainer}>
        <Text style={styles.listTitle}>Assigned Shifts</Text>
        {assignedLoading ? (
          <Loading height={100} center />
        ) : (
          <FlatList
            data={assignedShifts}
            renderItem={renderAssignmentItem}
            keyExtractor={(item) => item.id.toString()}
            scrollEnabled={false} // Since we are inside ScrollView
            ListEmptyComponent={<Text style={styles.emptyText}>No assigned shifts</Text>}
          />
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  form: {
    padding: 16,
  },
  label: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    marginTop: 8,
  },
  readOnlyInput: {
    backgroundColor: '#f5f5f5',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  col: {
    flex: 1,
  },
  dateInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  addButton: {
    backgroundColor: '#2563eb',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 8,
  },
  chipText: {
    fontSize: 12,
    color: '#333',
  },
  formActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 24,
  },
  cancelButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  cancelButtonText: {
    color: '#666',
  },
  saveButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 8,
    minWidth: 100,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  listContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  listTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#eee',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },
  cardActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 4,
  },
  cardRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  cardLabel: {
    fontSize: 12,
    color: '#666',
    width: 80,
  },
  cardValue: {
    fontSize: 12,
    color: '#333',
    fontWeight: '500',
  },
  checkpointsContainer: {
    marginTop: 8,
  },
  checkpointsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 4,
  },
  checkpointBadge: {
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  checkpointText: {
    fontSize: 10,
    color: '#333',
  },
  emptyText: {
    textAlign: 'center',
    color: '#999',
    marginTop: 20,
  },
});
