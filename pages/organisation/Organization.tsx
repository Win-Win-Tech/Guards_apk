import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import Dropdown from '../../components/Dropdown';
import useAuth from '../../hooks/useAuth';
import {
  getLocations,
  createLocation,
  updateLocation,
  deleteLocation,
  toggleLocationActive,
} from '../../api/organisation/locations';
import { Shifts } from './ShiftTab';

const COLORS = {
  primary: '#2563eb',
  primaryLight: '#dbeafe',
  surface: '#ffffff',
  text: '#0f172a',
  textSecondary: '#64748b',
  success: '#10b981',
  error: '#ef4444',
  border: '#e2e8f0',
};

export const Organization = () => {
  const { role, isSuperAdmin, isAdmin, locationId } = useAuth();
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [tab, setTab] = useState<'locations' | 'manage'>('locations');
  const [loading, setLoading] = useState(false);
  const [createModal, setCreateModal] = useState(false);
  const [editingOrg, setEditingOrg] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    address: '',
  });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [selectedLocationId, setSelectedLocationId] = useState<number | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<any>(null);
  const [manageTab, setManageTab] = useState<'shifts' | 'checkpoints' | 'templates' | 'bulkassign'>('shifts');

  useEffect(() => {
    if (isAdmin) {
      fetchOrganizations();
    }
  }, [isAdmin]);

  // If not admin, fetch only the user's assigned location so they can view it
  useEffect(() => {
    const fetchMyOrg = async () => {
      if (isAdmin) return;
      setLoading(true);
      try {
        const res = await getLocations();
        if (Array.isArray(res) && locationId) {
          const found = res.find((o: any) => String(o.id) === String(locationId));
          if (found) {
            setOrganizations([found]);
            setSelectedLocationId(found.id);
            setSelectedLocation(found);
          } else {
            setOrganizations([]);
          }
        } else {
          setOrganizations([]);
        }
      } catch (error) {
        console.error('Error fetching user organization:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchMyOrg();
  }, [isAdmin, locationId]);

  // Refetch when filters change
  useEffect(() => {
    if (isAdmin) {
      fetchOrganizations();
    }
  }, [search, statusFilter, isAdmin]);

  const fetchOrganizations = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (statusFilter === 'active') params.is_active = true;
      if (statusFilter === 'inactive') params.is_active = false;
      if (search) params.search = search;
      const res = await getLocations(params);
      setOrganizations(Array.isArray(res) ? res : []);
    } catch (error) {
      console.error('Error fetching organizations:', error);
      Alert.alert('Error', 'Failed to fetch organizations');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOrUpdate = async () => {
    if (!formData.name.trim()) {
      Alert.alert('Validation', 'Organization name is required');
      return;
    }

    try {
      if (editingOrg) {
        await updateLocation(editingOrg.id, {
          name: formData.name,
          address: formData.address,
        });
        Alert.alert('Success', 'Organization updated');
      } else {
        await createLocation({
          name: formData.name,
          address: formData.address,
          city: '',
          state: '',
          zip_code: '',
          country: '',
        });
        Alert.alert('Success', 'Organization created');
      }
      resetForm();
      fetchOrganizations();
    } catch (error) {
      console.error('Error saving organization:', error);
      Alert.alert('Error', 'Failed to save organization');
    }
  };

  const handleDelete = async (orgId: string) => {
    Alert.alert(
      'Delete Organization',
      'Are you sure you want to delete this organization?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteLocation(Number(orgId));
              Alert.alert('Success', 'Organization deleted');
              fetchOrganizations();
            } catch (error) {
              console.error('Error deleting organization:', error);
              Alert.alert('Error', 'Failed to delete organization');
            }
          },
        },
      ],
    );
  };

  const resetForm = () => {
    setFormData({ name: '', address: '' });
    setEditingOrg(null);
    setCreateModal(false);
  };

  const handleEdit = (org: any) => {
    setFormData({ name: org.name, address: org.address });
    setEditingOrg(org);
    setCreateModal(true);
    setSelectedLocationId(org.id);
    setSelectedLocation(org);
  };

  const openManageFor = (org: any) => {
    setSelectedLocationId(org.id);
    setSelectedLocation(org);
    setTab('manage');
    setManageTab('shifts');
  };

  // if (!isAdmin) {
  //   return (
  //     <View style={styles.container}>
  //       <View style={styles.emptyState}>
  //         <MaterialIcons name="block" size={48} color={COLORS.error} />
  //         <Text style={styles.emptyStateText}>Only admins can manage organizations</Text>
  //       </View>
  //     </View>
  //   );
  // }

  const renderOrgItem = ({ item }: any) => (
  
    <TouchableOpacity onPress={() => openManageFor(item)} style={styles.card}>
      
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.cardTitle}>{item.name}</Text>
          <Text style={styles.cardSubtitle}>{item.address}</Text>
        </View>
        <View style={styles.cardActions}>
          {isAdmin && (
            <>
              <TouchableOpacity onPress={() => handleEdit(item)} style={styles.actionButton}>
                <MaterialIcons name="edit" size={20} color={COLORS.primary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.actionButton}>
                <MaterialIcons name="delete" size={20} color={COLORS.error} />
              </TouchableOpacity>
            </>
          )}
          <TouchableOpacity onPress={() => openManageFor(item)} style={styles.actionButton}>
            <MaterialIcons name="manage-search" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
    
  );

  return (
    <View style={styles.container}>
     
      {/* Tab selector */}
      {/* <View style={{ flexDirection: 'row', padding: 12, gap: 8 }}>
        <TouchableOpacity
          style={[styles.tabButton, tab === 'locations' && styles.tabActive]}
          onPress={() => setTab('locations')}
        >
          <Text style={tab === 'locations' ? styles.tabActiveText : styles.tabText}>Locations</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, tab === 'manage' && styles.tabActive]}
          onPress={() => setTab('manage')}
        >
          <Text style={tab === 'manage' ? styles.tabActiveText : styles.tabText}>Manage</Text>
        </TouchableOpacity>
      </View> */}

      {tab === 'manage' ? (
        <View style={{ flex: 1 }}>
          {/* Manage sub-tabs for selected location */}
          <View style={{ flexDirection: 'row', padding: 12, gap: 8 }}>
            <TouchableOpacity style={[styles.tabButton, manageTab === 'shifts' && styles.tabActive]} onPress={() => setManageTab('shifts')}>
              <Text style={manageTab === 'shifts' ? styles.tabActiveText : styles.tabText}>Shifts</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.tabButton, manageTab === 'checkpoints' && styles.tabActive]} onPress={() => setManageTab('checkpoints')}>
              <Text style={manageTab === 'checkpoints' ? styles.tabActiveText : styles.tabText}>Checkpoints</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.tabButton, manageTab === 'templates' && styles.tabActive]} onPress={() => setManageTab('templates')}>
              <Text style={manageTab === 'templates' ? styles.tabActiveText : styles.tabText}>Templates</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.tabButton, manageTab === 'bulkassign' && styles.tabActive]} onPress={() => setManageTab('bulkassign')}>
              <Text style={manageTab === 'bulkassign' ? styles.tabActiveText : styles.tabText}>Bulk Assign</Text>
            </TouchableOpacity>
          </View>

          <View style={{ flex: 1 }}>
            {manageTab === 'shifts' && (
              <View style={{ flex: 1 }}>
                <Shifts locationOverride={selectedLocationId} />
              </View>
            )}
            {manageTab === 'checkpoints' && (
              <View style={{ flex: 1 }}>
                {/* Lazy import to avoid circulars */}
                {/* eslint-disable-next-line @typescript-eslint/no-var-requires */}
                {require('./CheckpointTab').default ? (
                  // @ts-ignore
                  React.createElement(require('./CheckpointTab').default, { locationId: selectedLocationId })
                ) : null}
              </View>
            )}
            {manageTab === 'templates' && (
              <View style={{ flex: 1 }}>
                {/* eslint-disable-next-line @typescript-eslint/no-var-requires */}
                {require('./CheckpointTemplateTab').default ? (
                  // @ts-ignore
                  React.createElement(require('./CheckpointTemplateTab').default, {
                    locationId: selectedLocationId,
                    locationName: selectedLocation?.name
                  })
                ) : null}
              </View>
            )}
            {manageTab === 'bulkassign' && (
              <View style={{ flex: 1 }}>
                {/* eslint-disable-next-line @typescript-eslint/no-var-requires */}
                {require('./BulkAssignTab').default ? (
                  // @ts-ignore
                  React.createElement(require('./BulkAssignTab').default, {
                    locationId: selectedLocationId,
                    locationName: selectedLocation?.name
                  })
                ) : null}
              </View>
            )}
          </View>
        </View>
      ) : (
        <ScrollView scrollEnabled={organizations.length > 0}>
           <View style={{ margin: 12, }}>
        <Text style={styles.screenTitle}>Organization Management</Text>
      </View>
          {/* Create Button */}
          {isAdmin && (
            <TouchableOpacity
              style={styles.createButton}
              onPress={() => {
                resetForm();
                setCreateModal(true);
              }}
            >
              <MaterialIcons name="add" size={24} color="#fff" />
              <Text style={styles.createButtonText}>Add Organization</Text>
            </TouchableOpacity>
          )}

          {/* Organizations List */}
          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 20 }} />
          ) : organizations.length > 0 ? (
            <FlatList
              data={organizations}
              renderItem={renderOrgItem}
              keyExtractor={(item, index) => index.toString()}
              scrollEnabled={false}
              contentContainerStyle={styles.listContent}
            />
          ) : (
            <View style={styles.emptyState}>
              <MaterialIcons name="inbox" size={48} color={COLORS.textSecondary} />
              <Text style={styles.emptyStateText}>No organizations found</Text>
            </View>
          )}
        </ScrollView>
      )
      }

      {/* Create/Edit Modal */}
      <Modal visible={createModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingOrg ? 'Edit Organization' : 'Create Organization'}
              </Text>
              <TouchableOpacity onPress={resetForm}>
                <MaterialIcons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <Text style={styles.label}>Organization Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter organization name"
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
                placeholderTextColor={COLORS.textSecondary}
              />

              <Text style={styles.label}>Address</Text>
              <TextInput
                style={[styles.input, { minHeight: 80 }]}
                placeholder="Enter address"
                value={formData.address}
                onChangeText={(text) => setFormData({ ...formData, address: text })}
                multiline
                placeholderTextColor={COLORS.textSecondary}
              />
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={resetForm}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.submitButton]}
                onPress={handleCreateOrUpdate}
              >
                <Text style={styles.submitButtonText}>
                  {editingOrg ? 'Update' : 'Create'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View >
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginVertical: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    gap: 8,
  },
  createButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  card: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginVertical: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  cardSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 6,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    flex: 1,
    backgroundColor: '#fff',
    marginTop: 50,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  modalBody: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
    color: COLORS.text,
    fontSize: 14,
    backgroundColor: '#f9f9f9',
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f0f0f0',
  },
  submitButton: {
    backgroundColor: COLORS.primary,
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  submitButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  tabButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
  },
  tabActive: {
    backgroundColor: COLORS.primary,
  },
  tabText: {
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  tabActiveText: {
    color: '#fff',
    fontWeight: '700',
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
});
