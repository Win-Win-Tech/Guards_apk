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
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { getCheckpoints, createCheckpoint, updateCheckpoint, deleteCheckpoint, toggleCheckpointActive } from '../../api/organisation/checkpoints';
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

export const CheckpointTab = ({ locationId }: { locationId?: number | null }) => {
  const { locationId: myLocation } = useAuth();
  const effectiveLocation = locationId ?? myLocation;

  const [checkpoints, setCheckpoints] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [createModal, setCreateModal] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ name: '', latitude: '', longitude: '', location_id: effectiveLocation || '' });

  useEffect(() => {
    fetchCheckpoints();
  }, [effectiveLocation]);

  const fetchCheckpoints = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (effectiveLocation) params.location_id = effectiveLocation;
      const res = await getCheckpoints(params);
      setCheckpoints(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error('Error loading checkpoints', err);
      Alert.alert('Error', 'Failed to load checkpoints');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      Alert.alert('Validation', 'Checkpoint name is required');
      return;
    }
    if (!form.latitude || isNaN(Number(form.latitude))) {
      Alert.alert('Validation', 'Valid latitude is required');
      return;
    }
    if (!form.longitude || isNaN(Number(form.longitude))) {
      Alert.alert('Validation', 'Valid longitude is required');
      return;
    }
    try {
      const payload: any = {
        name: form.name,
        location_id: Number(effectiveLocation),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
      };
      if (editing) {
        await updateCheckpoint(editing.id, payload as any);
        Alert.alert('Success', 'Checkpoint updated');
      } else {
        await createCheckpoint(payload as any);
        Alert.alert('Success', 'Checkpoint created');
      }
      setCreateModal(false);
      setEditing(null);
      setForm({ name: '', latitude: '', longitude: '', location_id: effectiveLocation || '' });
      fetchCheckpoints();
    } catch (err) {
      console.error('Save checkpoint error', err);
      Alert.alert('Error', 'Failed to save checkpoint');
    }
  };

  const handleDelete = (id: any) => {
    Alert.alert('Delete checkpoint', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try {
          await deleteCheckpoint(Number(id));
          Alert.alert('Success', 'Checkpoint deleted');
          fetchCheckpoints();
        } catch (err) {
          console.error(err);
          Alert.alert('Error', 'Failed to delete checkpoint');
        }
      } }
    ]);
  };

  const handleToggle = async (id: any, isActive: boolean) => {
    try {
      await toggleCheckpointActive(Number(id), !isActive);
      fetchCheckpoints();
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to update checkpoint status');
    }
  };

  const openEdit = (item: any) => {
    setEditing(item);
    setForm({ name: item.name || item.label || '', latitude: item.latitude ? String(item.latitude) : '', longitude: item.longitude ? String(item.longitude) : '', location_id: item.location_id || effectiveLocation || '' });
    setCreateModal(true);
  };

  const renderHeader = () => (
    <View style={{ gap: 20, marginBottom: 20 }}>
      <View style={styles.headerSection}>
        <View style={styles.headerContent}>
          <View style={styles.headerIconContainer}>
            <MaterialIcons name="location-on" size={28} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.screenTitle}>Checkpoints</Text>
            <Text style={styles.screenSubtitle}>Manage location checkpoints with coordinates</Text>
          </View>
        </View>
      </View>

      <View style={styles.filtersContainer}>
        <View style={styles.filterHeader}>
          <View style={styles.filterHeaderIcon}>
            <MaterialIcons name="add-circle" size={20} color={COLORS.primary} />
          </View>
          <Text style={styles.filterTitle}>Create New Checkpoint</Text>
        </View>

        <View style={styles.filterInputsWrapper}>
          <View style={styles.inputRow}>
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Checkpoint Name</Text>
              <TextInput
                style={styles.input}
                value={form.name}
                onChangeText={(t) => setForm(prev => ({ ...prev, name: t }))}
                placeholder="Checkpoint name"
                placeholderTextColor={COLORS.textSecondary}
              />
            </View>
          </View>

          <View style={styles.inputRow}>
            <View style={[styles.inputContainer, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.label}>Latitude</Text>
              <TextInput
                style={styles.input}
                value={form.latitude}
                onChangeText={(t) => {
                  const clean = t.replace(/[^0-9.-]/g, '');
                  setForm(prev => ({ ...prev, latitude: clean }));
                }}
                placeholder="e.g. 12.9716"
                placeholderTextColor={COLORS.textSecondary}
                keyboardType="decimal-pad"
              />
            </View>

            <View style={[styles.inputContainer, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.label}>Longitude</Text>
              <TextInput
                style={styles.input}
                value={form.longitude}
                onChangeText={(t) => {
                  const clean = t.replace(/[^0-9.-]/g, '');
                  setForm(prev => ({ ...prev, longitude: clean }));
                }}
                placeholder="e.g. 77.5946"
                placeholderTextColor={COLORS.textSecondary}
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          <View style={styles.buttonRow}>
            {editing && (
              <TouchableOpacity style={styles.cancelButton} onPress={() => { setCreateModal(false); setEditing(null); setForm({ name: '', latitude: '', longitude: '', location_id: effectiveLocation || '' }); }}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <Text style={styles.saveButtonText}>{editing ? 'Update' : 'Add Checkpoint'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.recordCount}>
            <View style={styles.recordCountIcon}>
              <MaterialIcons name="location-on" size={18} color={COLORS.primary} />
            </View>
            <Text style={styles.recordCountText}>
              Total Checkpoints: <Text style={styles.recordCountValue}>{checkpoints.length}</Text>
            </Text>
          </View>
        </View>
      </View>
    </View>
  );

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderLeft}>
          <View style={styles.avatarCircle}>
            <MaterialIcons name="location-on" size={24} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{item.name || item.label || 'Unnamed'}</Text>
            <View style={styles.coordRow}>
              <MaterialIcons name="language" size={14} color={COLORS.accent} />
              <Text style={styles.cardSubtitle}>Lat: {item.latitude ?? '—'} · Lng: {item.longitude ?? '—'}</Text>
            </View>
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

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <View style={styles.container}>
    
        <FlatList
          data={checkpoints}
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
                  <MaterialIcons name="location-off" size={64} color={COLORS.greyLight} />
                </View>
                <Text style={styles.emptyStateTitle}>No Checkpoints Found</Text>
                <Text style={styles.emptyStateText}>Create a new checkpoint to get started</Text>
              </View>
            ) : null
          }
          showsVerticalScrollIndicator={false}
        />
         {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading checkpoints...</Text>
          </View>
        )}

        <Modal visible={createModal} transparent animationType="fade">
          <View style={modalStyles.overlay}>
            <View style={modalStyles.content}>
              <View style={modalStyles.header}>
                <Text style={modalStyles.title}>{editing ? 'Edit Checkpoint' : 'Create Checkpoint'}</Text>
                <TouchableOpacity onPress={() => { setCreateModal(false); setEditing(null); }}><MaterialIcons name="close" size={22} color={COLORS.text} /></TouchableOpacity>
              </View>
              <View style={{ padding: 16, gap: 14 }}>
                <View>
                  <Text style={modalStyles.label}>Name</Text>
                  <TextInput style={modalStyles.input} value={form.name} onChangeText={(t) => setForm(prev => ({ ...prev, name: t }))} placeholder="Checkpoint name" placeholderTextColor={COLORS.textSecondary} />
                </View>

                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={modalStyles.label}>Latitude</Text>
                    <TextInput
                      style={modalStyles.input}
                      value={form.latitude}
                      onChangeText={(t) => {
                        const clean = t.replace(/[^0-9.-]/g, '');
                        setForm(prev => ({ ...prev, latitude: clean }));
                      }}
                      placeholder="e.g. 12.9716"
                      placeholderTextColor={COLORS.textSecondary}
                      keyboardType="decimal-pad"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={modalStyles.label}>Longitude</Text>
                    <TextInput
                      style={modalStyles.input}
                      value={form.longitude}
                      onChangeText={(t) => {
                        const clean = t.replace(/[^0-9.-]/g, '');
                        setForm(prev => ({ ...prev, longitude: clean }));
                      }}
                      placeholder="e.g. 77.5946"
                      placeholderTextColor={COLORS.textSecondary}
                      keyboardType="decimal-pad"
                    />
                  </View>
                </View>
              </View>
              <View style={modalStyles.footer}>
                <TouchableOpacity style={[modalStyles.btn, modalStyles.cancel]} onPress={() => { setCreateModal(false); setEditing(null); }}><Text style={modalStyles.cancelText}>Cancel</Text></TouchableOpacity>
                <TouchableOpacity style={[modalStyles.btn, modalStyles.save]} onPress={handleSave}><Text style={{ color: '#fff', fontWeight: '600' }}>Save</Text></TouchableOpacity>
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
  coordRow: {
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
  cardMeta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 6 },
  actionButton: { padding: 6 },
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
    borderColor: COLORS.border 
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

export default CheckpointTab;
