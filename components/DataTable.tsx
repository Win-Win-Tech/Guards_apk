import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';

const COLORS = {
  primary: '#2563eb',
  primaryLight: '#dbeafe',
  surface: '#ffffff',
  text: '#0f172a',
};

interface DataTableProps {
  data: any[];
  columns: string[];
}

export const DataTable: React.FC<DataTableProps> = ({ data, columns }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
    <View style={styles.table}>
      <View style={styles.tableHeader}>
        {columns.map((col) => (
          <Text key={col} style={[styles.tableHeaderCell, { flex: 1, minWidth: 100 }]}>
            {col}
          </Text>
        ))}
      </View>
      {data.map((row, idx) => (
        <View key={idx} style={styles.tableRow}>
          {columns.map((col) => (
            <Text
              key={col}
              style={[styles.tableCell, { flex: 1, minWidth: 100 }]}
              numberOfLines={2}
            >
              {row[col] || '-'}
            </Text>
          ))}
        </View>
      ))}
    </View>
  </ScrollView>
);

const styles = StyleSheet.create({
  table: {
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  tableHeaderCell: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    paddingRight: 12,
  },
  tableRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  tableCell: {
    fontSize: 12,
    color: COLORS.text,
    fontWeight: '500',
    paddingRight: 12,
  },
});
