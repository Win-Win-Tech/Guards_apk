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
import { useNavigation } from '@react-navigation/native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { Picker } from '@react-native-picker/picker';
import useAuth from '../../hooks/useAuth';
import { getUsers, createUser, editUser, deleteUser, toggleUserActive } from '../../api/auth/users';
import { getLocations } from '../../api/organisation/locations';

const COLORS = {
  primary: '#2563eb',
  primaryLight: '#dbeafe',
  surface: '#ffffff',
  text: '#0f172a',
  textSecondary: '#64748b',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  border: '#e2e8f0',
};

export const User = () => {
  const navigation = useNavigation<any>();
  const { role, locationId, isSuperAdmin, isAdmin } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [createModal, setCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    aadhar: '',
    password: '',
    role: 'guard',
    organizationId: '',
    locationId: '',
    isActive: true,
  });

  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchUsers();
    fetchLocations();
    if (isAdmin) {
      fetchOrganizations();
    }
  }, [isAdmin]);

  useEffect(() => {
    // Debounce search: refetch when searchTerm changes
    const timer = setTimeout(() => {
      fetchUsers();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = {};
      if (searchTerm) params.search = searchTerm;
      // if not superadmin/admin, restrict to user's location if available
      if (!isAdmin && locationId) params.location_id = locationId;
      const res = await getUsers(params);
      setUsers(Array.isArray(res) ? res : []);
    } catch (error) {
      console.error('Error fetching users:', error);
      Alert.alert('Error', 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const fetchOrganizations = async () => {
    try {
      // TODO: fetch organizations if you have an endpoint; leaving placeholder
      setOrganizations([]);
    } catch (error) {
      console.error('Error fetching organizations:', error);
    }
  };

  const fetchLocations = async () => {
    try {
      const res = await getLocations();
      setLocations(Array.isArray(res) ? res : []);
    } catch (error) {
      console.error('Error fetching locations:', error);
    }
  };

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleCreateOrUpdate = async () => {
    if (!formData.name.trim() || !formData.email.trim() || !formData.phone.trim()) {
      Alert.alert('Validation', 'Name, email, and phone are required');
      return;
    }

    if (!validateEmail(formData.email)) {
      Alert.alert('Validation', 'Please enter a valid email');
      return;
    }

    if (!editingUser && !formData.password.trim()) {
      Alert.alert('Validation', 'Password is required for new users');
      return;
    }

    try {
      if (editingUser) {
        await editUser(editingUser.id, {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          role: formData.role,
          organization_id: formData.organizationId ? Number(formData.organizationId) : undefined,
          location_id: formData.locationId ? Number(formData.locationId) : undefined,
          password: formData.password || undefined,
        });
      } else {
        await createUser({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
          role: formData.role,
          organization_id: formData.organizationId ? Number(formData.organizationId) : undefined,
          location_id: formData.locationId ? Number(formData.locationId) : undefined,
        });
      }
      resetForm();
      fetchUsers();
    } catch (error) {
      console.error('Error saving user:', error);
      Alert.alert('Error', 'Failed to save user');
    }
  };

  const handleDelete = async (userId: string) => {
    Alert.alert(
      'Delete User',
      'Are you sure you want to delete this user?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteUser(Number(userId));
              fetchUsers();
            } catch (error) {
              console.error('Error deleting user:', error);
              Alert.alert('Error', 'Failed to delete user');
            }
          },
        },
      ],
    );
  };

  const handleToggleActive = async (userId: string, isActive: boolean) => {
    try {
      await toggleUserActive(Number(userId), isActive);
      fetchUsers();
    } catch (error) {
      console.error('Error updating user:', error);
      Alert.alert('Error', 'Failed to update user');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      aadhar: '',
      password: '',
      role: 'guard',
      organizationId: '',
      locationId: '',
      isActive: true,
    });
    setEditingUser(null);
    setCreateModal(false);
  };

  const handleEdit = (user: any) => {
    setFormData({
      name: user.name,
      email: user.email,
      phone: user.phone,
      aadhar: user.aadhar || '',
      password: '',
      role: user.role,
      organizationId: user.organization_id || user.organizationId || '',
      locationId: user.location_id || user.locationId || '',
      isActive: user.is_active !== undefined ? user.is_active : user.isActive,
    });
    setEditingUser(user);
    setCreateModal(true);
  };

  const getRoleColor = (userRole: string) => {
    switch (userRole?.toLowerCase()) {
      case 'guard':
        return COLORS.primary;
      case 'admin':
        return COLORS.warning;
      case 'so':
        return '#8b5cf6';
      case 'fo':
        return '#06b6d4';
      default:
        return COLORS.textSecondary;
    }
  };

  const renderUserItem = ({ item }: any) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.userInfo}>
          <View style={[styles.avatar, { backgroundColor: getRoleColor(item.role) }]}>
            <Text style={styles.avatarText}>{item.name.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={styles.userDetails}>
            <Text style={styles.userName}>{item.name}</Text>
            <Text style={styles.userEmail}>{item.email}</Text>
            <Text style={styles.userPhone}>{item.phone}</Text>
          </View>
          <View style={[styles.roleBadge, { backgroundColor: getRoleColor(item.role) }]}>
            <Text style={styles.roleBadgeText}>{item.role.toUpperCase()}</Text>
          </View>
        </View>
      </View>

      <View style={styles.cardActions}>
        <TouchableOpacity
          style={[styles.statusButton, !item.isActive && styles.statusButtonInactive]}
          onPress={() => isAdmin && handleToggleActive(item.id, !item.isActive)}
        >
          <MaterialIcons 
            name={item.isActive ? 'check-circle' : 'cancel'} 
            size={16} 
            color={item.isActive ? COLORS.success : COLORS.error} 
          />
          <Text style={[styles.statusButtonText, { color: item.isActive ? COLORS.success : COLORS.error }]}> 
            {item.isActive ? 'Active' : 'Inactive'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          onPress={() => navigation.navigate('AssignShiftScreen', { userId: item.id, userName: item.name })} 
          style={styles.actionButton}
        >
          <MaterialIcons name="assignment" size={20} color="#8b5cf6" />
        </TouchableOpacity>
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
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Create Button + Search */}
      <View style={{ marginHorizontal: 16, marginTop: 12 }}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="Search users by name or email"
            value={searchTerm}
            onChangeText={setSearchTerm}
            placeholderTextColor={COLORS.textSecondary}
          />
          {isAdmin && (
            <TouchableOpacity
              style={styles.createButton}
              onPress={() => {
                resetForm();
                setCreateModal(true);
              }}
            >
              <MaterialIcons name="add" size={20} color="#fff" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Users List */}
      {loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={users}
          renderItem={renderUserItem}
          keyExtractor={(item, index) => index.toString()}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <MaterialIcons name="inbox" size={48} color={COLORS.textSecondary} />
              <Text style={styles.emptyStateText}>No users found</Text>
            </View>
          }
          contentContainerStyle={users.length === 0 ? styles.emptyContainer : undefined}
          scrollEnabled={true}
        />
      )}

      {/* Create/Edit Modal */}
      <Modal visible={createModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingUser ? 'Edit User' : 'Create User'}
              </Text>
              <TouchableOpacity onPress={resetForm}>
                <MaterialIcons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <Text style={styles.label}>Full Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter full name"
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
                placeholderTextColor={COLORS.textSecondary}
              />

              <Text style={styles.label}>Email *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter email"
                value={formData.email}
                onChangeText={(text) => setFormData({ ...formData, email: text })}
                keyboardType="email-address"
                placeholderTextColor={COLORS.textSecondary}
              />

              <Text style={styles.label}>Phone *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter phone number"
                value={formData.phone}
                onChangeText={(text) => setFormData({ ...formData, phone: text })}
                keyboardType="phone-pad"
                placeholderTextColor={COLORS.textSecondary}
              />

              <Text style={styles.label}>Aadhar</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter Aadhar number"
                value={formData.aadhar}
                onChangeText={(text) => setFormData({ ...formData, aadhar: text })}
                placeholderTextColor={COLORS.textSecondary}
              />

              {!editingUser && (
                <>
                  <Text style={styles.label}>Password *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter password"
                    value={formData.password}
                    onChangeText={(text) => setFormData({ ...formData, password: text })}
                    secureTextEntry
                    placeholderTextColor={COLORS.textSecondary}
                  />
                </>
              )}

              <Text style={styles.label}>Role *</Text>
              <View style={styles.picker}>
                <Picker
                  selectedValue={formData.role}
                  onValueChange={(value) => setFormData({ ...formData, role: value })}
                >
                  <Picker.Item label="Guard" value="guard" />
                  <Picker.Item label="Admin" value="admin" />
                  <Picker.Item label="SO" value="so" />
                  <Picker.Item label="FO" value="fo" />
                </Picker>
              </View>

              {isSuperAdmin && (
                <>
                  <Text style={styles.label}>Organization *</Text>
                  <View style={styles.picker}>
                    <Picker
                      selectedValue={formData.organizationId}
                      onValueChange={(value) => setFormData({ ...formData, organizationId: value })}
                    >
                      <Picker.Item label="Select Organization" value="" />
                      {organizations.map((org: any) => (
                        <Picker.Item key={org.id} label={org.name} value={org.id} />
                      ))}
                    </Picker>
                  </View>
                </>
              )}

              <Text style={styles.label}>Location</Text>
              <View style={styles.picker}>
                <Picker
                  selectedValue={formData.locationId}
                  onValueChange={(value) => setFormData({ ...formData, locationId: value })}
                >
                  <Picker.Item label="Select Location" value="" />
                  {locations.map((loc: any) => (
                    <Picker.Item key={loc.id} label={loc.name} value={loc.id} />
                  ))}
                </Picker>
              </View>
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
                  {editingUser ? 'Update' : 'Create'}
                </Text>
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
    backgroundColor: '#fff',
  },
  emptyContainer: {
    flexGrow: 1,
  },
  createButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: COLORS.primary,
    borderRadius: 8,
  },
  createButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  card: {
    marginHorizontal: 16,
    marginVertical: 8,
    padding: 12,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
  },
  cardHeader: {
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  userEmail: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  userPhone: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  roleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#fff',
  },
  cardActions: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  statusButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 6,
    gap: 4,
  },
  statusButtonInactive: {
    backgroundColor: '#ffe0e0',
  },
  statusButtonText: {
    fontSize: 11,
    fontWeight: '600',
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
  picker: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    marginBottom: 16,
    backgroundColor: '#f9f9f9',
    overflow: 'hidden',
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
});
