import React, {useState} from 'react';
import {View, Text, TouchableOpacity, Modal, TextInput, FlatList, StyleSheet} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

const COLORS = {
  primary: '#4868acff',
  text: '#0f172a',
  textSecondary: '#64748b',
  surface: '#ffffff',
  border: '#e2e8f0',
};

export interface DropdownOption {
  label: string;
  value: string | number;
}

interface Props {
  label: string;
  value: string | number;
  onValueChange: (v: string | number) => void;
  options: DropdownOption[];
  icon?: string;
  disabled?: boolean;
  maxHeight?: number;
}

const Dropdown: React.FC<Props> = ({label, value, onValueChange, options, icon = 'expand-more', disabled = false, maxHeight = 400}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const selectedLabel = options.find(opt => String(opt.value) === String(value))?.label || label;
  const filtered = options.filter(opt => opt.label.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <>
      <TouchableOpacity
        style={styles.input}
        onPress={() => { if (disabled) return; setSearchQuery(''); setModalVisible(true); }}
        activeOpacity={disabled ? 1 : 0.7}
      >
        <MaterialIcons name={icon} size={18} color={COLORS.textSecondary} />
        <Text style={[styles.inputText, {color: value ? COLORS.text : COLORS.textSecondary}]}>{selectedLabel}</Text>
        {!disabled && <MaterialIcons name="expand-more" size={18} color={COLORS.textSecondary} />}
      </TouchableOpacity>

      <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={() => setModalVisible(false)}>
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setModalVisible(false)}>
          <View style={styles.modal} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{label}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <MaterialIcons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.searchRow}>
              <MaterialIcons name="search" size={18} color={COLORS.textSecondary} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search..."
                placeholderTextColor={COLORS.textSecondary}
                style={styles.searchInput}
              />
            </View>

            <FlatList
              data={filtered}
              keyExtractor={(item, idx) => idx.toString()}
              style={{maxHeight}}
              keyboardShouldPersistTaps="handled"
              renderItem={({item}) => (
                <TouchableOpacity
                  style={[styles.option, String(value) === String(item.value) ? styles.optionSelected : undefined]}
                  onPress={() => { onValueChange(item.value); setModalVisible(false); }}
                >
                  <Text style={[styles.optionText, String(value) === String(item.value) ? styles.optionTextSelected : undefined]}>{item.label}</Text>
                  {String(value) === String(item.value) && <MaterialIcons name="check" size={18} color={COLORS.primary} />}
                </TouchableOpacity>
              )}
              contentContainerStyle={{paddingBottom: 20}}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    gap: 8,
  },
  inputText: {flex: 1, fontSize: 14, fontWeight: '500'},
  overlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end'},
  modal: {backgroundColor: COLORS.surface, borderTopLeftRadius: 12, borderTopRightRadius: 12, maxHeight: '80%', paddingBottom: 20},
  modalHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border},
  modalTitle: {fontSize: 18, fontWeight: '600', color: COLORS.text},
  searchRow: {flexDirection: 'row', alignItems: 'center', backgroundColor: '#f1f5f9', margin: 12, paddingHorizontal: 12, borderRadius: 8, height: 40},
  searchInput: {flex: 1, marginLeft: 8, color: COLORS.text},
  option: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border},
  optionSelected: {backgroundColor: '#dbeafe'},
  optionText: {flex: 1, fontSize: 14, color: COLORS.text},
  optionTextSelected: {color: COLORS.primary, fontWeight: '600'},
});

export default Dropdown;
