import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Modal,
  TextInput,
  Alert,
  Platform,
  ActivityIndicator,
  Keyboard,
  TouchableWithoutFeedback,
  ScrollView,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import Dropdown, { DropdownOption } from '../../components/Dropdown';
import { getCheckpointTemplates, createCheckpointTemplate, updateCheckpointTemplate, deleteCheckpointTemplate, toggleCheckpointTemplateActive } from '../../api/organisation/templates';
import { getShifts, Shift } from '../../api/organisation/shifts';
import { getCheckpoints } from '../../api/organisation/checkpoints';
import useAuth from '../../hooks/useAuth';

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

const CheckpointTemplateTab = ({ locationId, locationName }: { locationId?: number | null, locationName?: string }) => {
  const { locationId: myLocation } = useAuth();
  const effectiveLocation = locationId ?? myLocation;

  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ name: '', shift_id: '', checkpoints: [] as any[], location_id: effectiveLocation || '' });

  const [shifts, setShifts] = useState<DropdownOption[]>([]);
  const [checkpoints, setCheckpointsData] = useState<DropdownOption[]>([]);
  const [selectedCheckpointId, setSelectedCheckpointId] = useState('');
  const [selectedTime, setSelectedTime] = useState(new Date());
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [loadingDropdowns, setLoadingDropdowns] = useState(false);

  const [filterShift, setFilterShift] = useState('');
  const [filterSearch, setFilterSearch] = useState('');

  useEffect(() => {
    fetchTemplates();
    loadShifts();
    loadCheckpoints();
  }, [effectiveLocation]);

  useEffect(() => {
    setForm(prev => ({ ...prev, location_id: effectiveLocation || '' }));
  }, [effectiveLocation]);

  const loadShifts = async () => {
    try {
      setLoadingDropdowns(true);
      const params: any = {};
      if (effectiveLocation) params.location_id = effectiveLocation;
      const res = await getShifts(params);
      if (res?.length) {
        const shiftOptions = res.map((shift: Shift) => ({
          label: shift.name,
          value: shift.id,
        }));
        setShifts(shiftOptions);
      }
    } catch (error) {
      console.error('Error loading shifts:', error);
    } finally {
      setLoadingDropdowns(false);
    }
  };

  const loadCheckpoints = async () => {
    try {
      setLoadingDropdowns(true);
      const params: any = {};
      if (effectiveLocation) params.location_id = effectiveLocation;
      const res = await getCheckpoints(params);
      if (res?.length) {
        const cpOptions = res.map((cp: any) => ({
          label: cp.name || cp.label || '',
          value: cp.id,
        }));
        setCheckpointsData(cpOptions);
      }
    } catch (error) {
      console.error('Error loading checkpoints:', error);
    } finally {
      setLoadingDropdowns(false);
    }
  };

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (effectiveLocation) params.location_id = effectiveLocation;
      const res = await getCheckpointTemplates(params);
      setTemplates(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  const onTimeChange = (event: any, selectedDate?: Date) => {
    const currentDate = selectedDate || selectedTime;
    setShowTimePicker(Platform.OS === 'ios');
    setSelectedTime(currentDate);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      Alert.alert('Validation', 'Template name is required');
      return;
    }
    if (!form.shift_id) {
      Alert.alert('Validation', 'Shift is required');
      return;
    }
    if (form.checkpoints.length === 0) {
      Alert.alert('Validation', 'At least one checkpoint is required');
      return;
    }

    try {
      const payload = {
        template_name: form.name,
        shift_id: Number(form.shift_id),
        location_id: Number(effectiveLocation),
        checkpoints: form.checkpoints.map(cp => ({
          checkpoint_id: cp.checkpoint_id,
          time: cp.time
        })),
      };

      if (editing) {
        await updateCheckpointTemplate(editing.id, payload as any);
        Alert.alert('Success', 'Template updated');
      } else {
        await createCheckpointTemplate(payload as any);
        Alert.alert('Success', 'Template created');
      }
      setModalVisible(false);
      setEditing(null);
      resetForm();
      fetchTemplates();
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to save template');
    }
  };

  const handleDelete = (id: any) => {
    Alert.alert('Delete template', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await deleteCheckpointTemplate(Number(id));
            Alert.alert('Success', 'Template deleted');
            fetchTemplates();
          } catch (err) {
            console.error(err);
            Alert.alert('Error', 'Failed to delete template');
          }
        }
      }
    ]);
  };

  const handleToggle = async (id: any, isActive: boolean) => {
    try {
      await toggleCheckpointTemplateActive(Number(id), !isActive);
      fetchTemplates();
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to update template status');
    }
  };

  const addCheckpoint = () => {
    if (!selectedCheckpointId) {
      Alert.alert('Validation', 'Please select a checkpoint');
      return;
    }

    const alreadyAdded = form.checkpoints.some(cp => cp.checkpoint_id === selectedCheckpointId);
    if (alreadyAdded) {
      Alert.alert('Warning', 'This checkpoint is already added');
      return;
    }

    const cpName = checkpoints.find(cp => String(cp.value) === String(selectedCheckpointId))?.label || '';

    const hours = selectedTime.getHours().toString().padStart(2, '0');
    const minutes = selectedTime.getMinutes().toString().padStart(2, '0');
    const timeStr = `${hours}:${minutes}`;

    setForm(prev => ({
      ...prev,
      checkpoints: [...prev.checkpoints, {
        checkpoint_id: Number(selectedCheckpointId),
        checkpoint_name: cpName,
        time: timeStr
      }]
    }));
    setSelectedCheckpointId('');
  };

  const removeCheckpoint = (cpId: number) => {
    setForm(prev => ({
      ...prev,
      checkpoints: prev.checkpoints.filter(cp => cp.checkpoint_id !== cpId)
    }));
  };

  const resetForm = () => {
    setForm({ name: '', shift_id: '', checkpoints: [], location_id: effectiveLocation || '' });
    setSelectedCheckpointId('');
  };

  const openEdit = (item: any) => {
    setEditing(item);
    setForm({
      name: item.template_name || item.name || '',
      shift_id: item.shift_id || '',
      checkpoints: item.checkpoints?.map((cp: any) => ({
        checkpoint_id: cp.checkpoint?.id || cp.checkpoint_id,
        checkpoint_name: cp.checkpoint?.label || cp.checkpoint_name || 'Checkpoint',
        time: cp.time || ''
      })) || [],
      location_id: item.location_id || effectiveLocation || ''
    });
    setModalVisible(true);
  };

  const getFilteredTemplates = () => {
    return templates.filter(t => {
      const matchesShift = !filterShift || String(t.shift_id) === String(filterShift);
      const matchesSearch = !filterSearch || (t.template_name || t.name || '').toLowerCase().includes(filterSearch.toLowerCase());
      return matchesShift && matchesSearch;
    });
  };

  const getShiftName = (shiftId: number) => {
    return shifts.find(s => String(s.value) === String(shiftId))?.label || shiftId;
  };

  const renderHeader = () => (
    <View style={{ gap: 20, marginBottom: 20 }}>
      <View style={styles.headerSection}>
        <View style={styles.headerContent}>
          <View style={styles.headerIconContainer}>
            <MaterialIcons name="checklist" size={28} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.screenTitle}>Templates</Text>
            <Text style={styles.screenSubtitle}>Manage checkpoint templates with filters</Text>
          </View>
        </View>
      </View>

      <View style={styles.filtersContainer}>
        <View style={styles.filterHeader}>
          <View style={styles.filterHeaderIcon}>
            <MaterialIcons name="add-circle" size={20} color={COLORS.primary} />
          </View>
          <Text style={styles.filterTitle}>Create New Template</Text>
        </View>

        <View style={styles.filterInputsWrapper}>
          <View style={styles.inputRow}>
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Template Name</Text>
              <TextInput
                style={styles.input}
                value={form.name}
                onChangeText={(t) => setForm(prev => ({ ...prev, name: t }))}
                placeholder="Template name"
                placeholderTextColor={COLORS.textSecondary}
              />
            </View>
          </View>

          <View style={styles.inputRow}>
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Location</Text>
              <TextInput
                style={[styles.input, { backgroundColor: '#f0f0f0', color: COLORS.textSecondary }]}
                value={locationName || ''}
                editable={false}
              />
            </View>
          </View>

          <View style={styles.inputRow}>
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Select Shift</Text>
              <Dropdown
                label=""
                value={form.shift_id}
                onValueChange={(val) => setForm(prev => ({ ...prev, shift_id: String(val), checkpoints: [] }))}
                options={[{ label: 'Select Shift', value: '' }, ...shifts]}
                icon="schedule"
              />
            </View>
          </View>

          {form.shift_id && (
            <View style={styles.inputRow}>
              <View style={[styles.inputContainer, { flex: 2, marginRight: 8 }]}>
                <Text style={styles.label}>Checkpoint</Text>
                <Dropdown
                  label=""
                  value={selectedCheckpointId}
                  onValueChange={(val) => setSelectedCheckpointId(String(val))}
                  options={[{ label: 'Select Checkpoint', value: '' }, ...checkpoints]}
                  icon="location-on"
                />
              </View>

              <View style={[styles.inputContainer, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.label}>Time</Text>
                <TouchableOpacity onPress={() => setShowTimePicker(true)} style={styles.timeInputButton}>
                  <Text style={styles.timeInputText}>
                    {selectedTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
                  </Text>
                  <MaterialIcons name="access-time" size={18} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>

              <View style={{ justifyContent: 'flex-end', marginLeft: 0 }}>
                <TouchableOpacity style={styles.addButton} onPress={addCheckpoint}>
                  <MaterialIcons name="add" size={18} color="#fff" />
                  <Text style={styles.addButtonText}>Add</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {showTimePicker && (
            <DateTimePicker
              value={selectedTime}
              mode="time"
              is24Hour={false}
              display="default"
              onChange={onTimeChange}
            />
          )}

          {form.checkpoints.length > 0 && (
            <View style={styles.checkpointsList}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 8 }}>Selected Checkpoints:</Text>
              {form.checkpoints.map((cp, idx) => (
                <View key={idx} style={styles.checkpointChip}>
                  <Text style={styles.checkpointChipText}>{cp.checkpoint_name} - {cp.time}</Text>
                  <TouchableOpacity onPress={() => removeCheckpoint(cp.checkpoint_id)}>
                    <MaterialIcons name="close" size={16} color={COLORS.primary} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          <View style={styles.buttonRow}>
            {editing && (
              <TouchableOpacity style={styles.cancelButton} onPress={() => { setModalVisible(false); setEditing(null); resetForm(); }}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <Text style={styles.saveButtonText}>{editing ? 'Update' : 'Create'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.recordCount}>
            <View style={styles.recordCountIcon}>
              <MaterialIcons name="template-shapes" size={18} color={COLORS.primary} />
            </View>
            <Text style={styles.recordCountText}>
              Total Templates: <Text style={styles.recordCountValue}>{getFilteredTemplates().length}</Text>
            </Text>
          </View>
        </View>
      </View>

      {/* Filters Section */}
      {/* <View style={styles.filtersContainer}>
        <View style={styles.filterHeader}>
          <View style={styles.filterHeaderIcon}>
            <MaterialIcons name="tune" size={20} color={COLORS.primary} />
          </View>
          <Text style={styles.filterTitle}>Filters</Text>
        </View>

        <View style={styles.filterInputsWrapper}>
          <View style={styles.inputRow}>
            <View style={[styles.inputContainer, { marginRight: 8 }]}>
              <Text style={styles.label}>Search Template</Text>
              <View style={styles.searchInput}>
                <MaterialIcons name="search" size={18} color={COLORS.textSecondary} />
                <TextInput
                  style={{ flex: 1, marginLeft: 8, color: COLORS.text }}
                  value={filterSearch}
                  onChangeText={setFilterSearch}
                  placeholder="Search by name..."
                  placeholderTextColor={COLORS.textSecondary}
                />
              </View>
            </View>
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Filter by Shift</Text>
              <Dropdown
                label=""
                value={filterShift}
                onValueChange={(val) => setFilterShift(String(val))}
                options={[{ label: 'All Shifts', value: '' }, ...shifts]}
                icon="schedule"
              />
            </View>
          </View>
        </View>
      </View> */}
    </View>
  );

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderLeft}>
          <View style={styles.avatarCircle}>
            <MaterialIcons name="description" size={24} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{item.template_name || item.name}</Text>
            <View style={styles.shiftRow}>
              <MaterialIcons name="schedule" size={14} color={COLORS.accent} />
              <Text style={styles.cardSubtitle}>{getShiftName(item.shift_id)}</Text>
            </View>
            {item.checkpoints && item.checkpoints.length > 0 && (
              <Text style={[styles.cardSubtitle, { marginTop: 4 }]}>
                {item.checkpoints.length} checkpoint{item.checkpoints.length !== 1 ? 's' : ''}
              </Text>
            )}
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity onPress={() => openEdit(item)} style={{ marginRight: 12 }}>
            <MaterialIcons name="edit" size={20} color={COLORS.primary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleDelete(item.id)}>
            <MaterialIcons name="delete-outline" size={20} color={COLORS.error} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const filteredData = getFilteredTemplates();

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <View style={styles.container}>
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading templates...</Text>
          </View>
        )}

        <FlatList
          data={filteredData}
          keyExtractor={(item, i) => (item.id ? String(item.id) : String(i))}
          renderItem={renderItem}
          ListHeaderComponent={renderHeader}
          contentContainerStyle={styles.listContent}
          scrollEnabled={true}
          nestedScrollEnabled={true}
          ListEmptyComponent={
            !loading ? (
              <View style={styles.emptyState}>
                <View style={styles.emptyIconContainer}>
                  <MaterialIcons name="folder-off" size={64} color={COLORS.greyLight} />
                </View>
                <Text style={styles.emptyStateTitle}>No Templates Found</Text>
                <Text style={styles.emptyStateText}>{filterSearch || filterShift ? 'Try adjusting your filters' : 'Create a new template to get started'}</Text>
              </View>
            ) : null
          }
          showsVerticalScrollIndicator={false}
        />

        <Modal visible={modalVisible} transparent animationType="fade">
          <View style={modalStyles.overlay}>
            <View style={modalStyles.content}>
              <View style={modalStyles.header}>
                <Text style={modalStyles.title}>{editing ? 'Edit Template' : 'Create Template'}</Text>
                <TouchableOpacity onPress={() => { setModalVisible(false); setEditing(null); resetForm(); }}>
                  <MaterialIcons name="close" size={22} color={COLORS.text} />
                </TouchableOpacity>
              </View>
              <ScrollView style={{ maxHeight: '70%', padding: 16 }}>
                <View style={{ gap: 14 }}>
                  <View>
                    <Text style={modalStyles.label}>Template Name</Text>
                    <TextInput
                      style={modalStyles.input}
                      value={form.name}
                      onChangeText={(t) => setForm(prev => ({ ...prev, name: t }))}
                      placeholder="Template name"
                      placeholderTextColor={COLORS.textSecondary}
                    />
                  </View>

                  <View>
                    <Text style={modalStyles.label}>Location</Text>
                    <TextInput
                      style={[modalStyles.input, { backgroundColor: '#f0f0f0', color: COLORS.textSecondary }]}
                      value={locationName || ''}
                      editable={false}
                    />
                  </View>

                  <View>
                    <Text style={modalStyles.label}>Shift</Text>
                    <Dropdown
                      label=""
                      value={form.shift_id}
                      onValueChange={(val) => setForm(prev => ({ ...prev, shift_id: String(val) }))}
                      options={[{ label: 'Select Shift', value: '' }, ...shifts]}
                      icon="schedule"
                    />
                  </View>

                  {form.checkpoints.length > 0 && (
                    <View>
                      <Text style={modalStyles.label}>Checkpoints ({form.checkpoints.length})</Text>
                      {form.checkpoints.map((cp, idx) => (
                        <View key={idx} style={modalStyles.checkpointItem}>
                          <Text style={{ color: COLORS.text }}>{cp.checkpoint_name} - {cp.time}</Text>
                          <TouchableOpacity onPress={() => removeCheckpoint(cp.checkpoint_id)}>
                            <MaterialIcons name="close" size={18} color={COLORS.error} />
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              </ScrollView>
              <View style={modalStyles.footer}>
                <TouchableOpacity style={[modalStyles.btn, modalStyles.cancel]} onPress={() => { setModalVisible(false); setEditing(null); resetForm(); }}>
                  <Text style={modalStyles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[modalStyles.btn, modalStyles.save]} onPress={handleSave}>
                  <Text style={{ color: '#fff', fontWeight: '600' }}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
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
  searchInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 6,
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
  addButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  checkpointsList: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.primary + '20',
  },
  checkpointChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  checkpointChipText: {
    fontSize: 13,
    color: COLORS.text,
    fontWeight: '500',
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
  shiftRow: {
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
  // Old styles (kept for reference)
  createButton: { flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: COLORS.primary, borderRadius: 8, margin: 12 },
  createButtonText: { color: '#fff', marginLeft: 8, fontWeight: '600' },
  actionButton: { padding: 6 },
  timeInputButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
  },
  timeInputText: {
    fontSize: 14,
    color: COLORS.text,
  },
});

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    width: '85%',
    maxHeight: '80%',
    ...Platform.select({
      ios: {
        shadowColor: COLORS.text,
        shadowOpacity: 0.2,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
      },
      android: {
        elevation: 8,
      },
    }),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.background,
  },
  checkpointItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  footer: {
    flexDirection: 'row',
    padding: 16,
    justifyContent: 'flex-end',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  btn: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    minWidth: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancel: {
    backgroundColor: COLORS.borderLight,
  },
  cancelText: {
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  save: {
    backgroundColor: COLORS.primary,
  },
});

export default CheckpointTemplateTab;