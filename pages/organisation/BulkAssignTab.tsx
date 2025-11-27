import React, { useState, useEffect, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Alert,
    Platform,
    ActivityIndicator,
    Modal,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import Dropdown from '../../components/Dropdown';
import { getUsers } from '../../api/auth/users';
import { getShifts } from '../../api/organisation/shifts';
import { getCheckpointTemplates } from '../../api/organisation/templates';
import { assignShifts } from '../../api/organisation/assignments';

const COLORS = {
    primary: '#6366f1',
    primaryLight: '#eef2ff',
    primaryDark: '#4f46e5',
    background: '#f8fafc',
    surface: '#ffffff',
    text: '#0f172a',
    textSecondary: '#64748b',
    success: '#10b981',
    successLight: '#d1fae5',
    error: '#ef4444',
    errorLight: '#fee2e2',
    warning: '#f59e0b',
    border: '#e2e8f0',
    borderLight: '#f1f5f9',
};

interface Guard {
    id: number;
    name?: string;
    full_name?: string;
    employee_id?: string;
}

interface RowState {
    selected: boolean;
    shift: string;
    template: string;
    checkpoints: any[];
    startDate: string;
    endDate: string;
}

interface BulkAssignTabProps {
    locationId: number;
    locationName?: string;
}

const formatInputDate = (date: Date): string => {
    const d = new Date(date);
    const month = `${d.getMonth() + 1}`.padStart(2, '0');
    const day = `${d.getDate()}`.padStart(2, '0');
    return `${d.getFullYear()}-${month}-${day}`;
};

const BulkAssignTab: React.FC<BulkAssignTabProps> = ({ locationId, locationName }) => {
    const [guards, setGuards] = useState<Guard[]>([]);
    const [guardsLoading, setGuardsLoading] = useState(true);
    const [shifts, setShifts] = useState<any[]>([]);
    const [shiftsLoading, setShiftsLoading] = useState(true);
    const [rowState, setRowState] = useState<Record<number, RowState>>({});
    const [templatesByShift, setTemplatesByShift] = useState<Record<string, any>>({});
    const [submitting, setSubmitting] = useState(false);
    const [resultModalVisible, setResultModalVisible] = useState(false);
    const [resultData, setResultData] = useState<any>({ created: [], failures: [], message: '' });

    // Date picker states
    const [datePickerVisible, setDatePickerVisible] = useState(false);
    const [currentDatePicker, setCurrentDatePicker] = useState<{ guardId: number; type: 'start' | 'end' } | null>(null);
    const [tempDate, setTempDate] = useState(new Date());

    const todayStr = useMemo(() => formatInputDate(new Date()), []);

    const initialiseRowState = (guardsList: Guard[]) => {
        const initial: Record<number, RowState> = {};
        guardsList.forEach((guard) => {
            initial[guard.id] = {
                selected: false,
                shift: '',
                template: '',
                checkpoints: [],
                startDate: '',
                endDate: '',
            };
        });
        setRowState(initial);
    };

    useEffect(() => {
        const fetchGuards = async () => {
            try {
                setGuardsLoading(true);
                const res = await getUsers({ role: 'guard', location_id: locationId });
                if (Array.isArray(res)) {
                    setGuards(res);
                    initialiseRowState(res);
                } else {
                    setGuards([]);
                    initialiseRowState([]);
                }
            } catch (err) {
                console.error(err);
                setGuards([]);
                initialiseRowState([]);
                Alert.alert('Error', 'Failed to load guards');
            } finally {
                setGuardsLoading(false);
            }
        };

        fetchGuards();
    }, [locationId]);

    useEffect(() => {
        const fetchShifts = async () => {
            try {
                setShiftsLoading(true);
                const params: any = {};
                if (locationId) params.location_id = locationId;
                const res = await getShifts(params);
                if (Array.isArray(res)) {
                    setShifts(res);
                } else {
                    setShifts([]);
                }
            } catch (err) {
                console.error(err);
                setShifts([]);
                Alert.alert('Error', 'Failed to load shifts');
            } finally {
                setShiftsLoading(false);
            }
        };

        fetchShifts();
    }, [locationId]);

    const ensureTemplatesForShift = async (shiftId: string) => {
        if (!shiftId) return;

        setTemplatesByShift((prev) => {
            const existing = prev[shiftId];
            if (existing && !existing.error && (existing.data || existing.loading)) {
                return prev;
            }
            return {
                ...prev,
                [shiftId]: { data: existing?.data ?? [], loading: true, error: null },
            };
        });

        try {
            const res = await getCheckpointTemplates({ shift_id: shiftId, location_id: locationId });
            setTemplatesByShift((prev) => ({
                ...prev,
                [shiftId]: {
                    data: Array.isArray(res) ? res : [],
                    loading: false,
                    error: null,
                },
            }));
        } catch (err) {
            console.error(err);
            setTemplatesByShift((prev) => ({
                ...prev,
                [shiftId]: { data: [], loading: false, error: 'Failed to load templates' },
            }));
            Alert.alert('Error', 'Failed to load checkpoint templates');
        }
    };

    const updateRow = (guardId: number, updater: Partial<RowState>) => {
        setRowState((prev) => ({
            ...prev,
            [guardId]: {
                ...prev[guardId],
                ...updater,
            },
        }));
    };

    const handleSelectGuard = (guardId: number, checked: boolean) => {
        updateRow(guardId, { selected: checked });
    };

    const handleSelectAll = (checked: boolean) => {
        setRowState((prev) => {
            const next = { ...prev };
            Object.keys(next).forEach((guardId) => {
                next[Number(guardId)] = { ...next[Number(guardId)], selected: checked };
            });
            return next;
        });
    };

    const handleShiftChange = async (guardId: number, shiftId: string) => {
        updateRow(guardId, {
            shift: shiftId,
            template: '',
            checkpoints: [],
        });
        if (shiftId) {
            await ensureTemplatesForShift(shiftId);
        }
    };

    const handleTemplateChange = (guardId: number, shiftId: string, templateId: string) => {
        if (!templateId) {
            updateRow(guardId, {
                template: '',
                checkpoints: [],
            });
            return;
        }

        const templates = templatesByShift[shiftId]?.data || [];
        const template = templates.find((tpl: any) => String(tpl.template_id || tpl.id) === String(templateId));

        const templateCheckpoints =
            template?.checkpoints?.map((cp: any) => ({
                checkpoint_id: cp.checkpoint?.id || cp.checkpoint_id,
                time: cp.time || '',
            })) || [];

        updateRow(guardId, {
            template: String(template?.template_id || template?.id || templateId),
            checkpoints: templateCheckpoints,
        });
    };

    const openDatePicker = (guardId: number, type: 'start' | 'end') => {
        const row = rowState[guardId];
        const currentDate = type === 'start'
            ? (row?.startDate ? new Date(row.startDate) : new Date())
            : (row?.endDate ? new Date(row.endDate) : (row?.startDate ? new Date(row.startDate) : new Date()));

        setTempDate(currentDate);
        setCurrentDatePicker({ guardId, type });
        setDatePickerVisible(true);
    };

    const handleDateChange = (event: any, selectedDate?: Date) => {
        if (Platform.OS === 'android') {
            setDatePickerVisible(false);
        }

        if (event.type === 'dismissed' || !selectedDate || !currentDatePicker) {
            return;
        }

        const dateStr = formatInputDate(selectedDate);
        const { guardId, type } = currentDatePicker;

        if (type === 'start') {
            setRowState((prev) => {
                const row = prev[guardId] || {};
                let end = row.endDate;
                if (end && end < dateStr) {
                    end = dateStr;
                }
                return {
                    ...prev,
                    [guardId]: {
                        ...row,
                        startDate: dateStr,
                        endDate: end,
                    },
                };
            });
        } else {
            updateRow(guardId, { endDate: dateStr });
        }

        if (Platform.OS === 'ios') {
            setTempDate(selectedDate);
        }
    };

    const confirmDateSelection = () => {
        setDatePickerVisible(false);
        setCurrentDatePicker(null);
    };

    const handleSubmit = async () => {
        const selectedGuards = guards.filter((guard) => rowState[guard.id]?.selected);

        if (selectedGuards.length === 0) {
            Alert.alert('Validation', 'Select at least one guard to assign');
            return;
        }

        const hasInvalid = selectedGuards.some((guard) => {
            const row = rowState[guard.id];
            if (!row.shift || !row.template || !row.startDate || !row.endDate) {
                return true;
            }
            if (!row.checkpoints || row.checkpoints.length === 0) {
                return true;
            }
            return false;
        });

        if (hasInvalid) {
            Alert.alert('Validation', 'Complete shift, template, and date range for all selected guards before submitting.');
            return;
        }

        const assignmentDate = formatInputDate(new Date());
        const payload = selectedGuards.map((guard) => {
            const row = rowState[guard.id];
            return {
                guard: guard.id,
                location: locationId,
                shift: Number(row.shift),
                assigned_date: assignmentDate,
                start_date: row.startDate,
                end_date: row.endDate,
                checkpoints: row.checkpoints,
            };
        });

        try {
            setSubmitting(true);
            const res = await assignShifts(payload);
            const serverMessage = typeof res?.message === 'string' ? res.message.trim() : '';

            const createdAssignments = Array.isArray(res)
                ? res
                : Array.isArray(res?.created)
                    ? res.created
                    : [];

            const errorEntries = Array.isArray(res?.errors) ? res.errors : [];
            const failedAssignments = Array.isArray(res?.failed) ? res.failed : [];
            const failures = [...errorEntries, ...failedAssignments];

            if (createdAssignments.length > 0) {
                const createdCount = createdAssignments.length;
                const failedCount = failures.length;

                if (failedCount > 0) {
                    Alert.alert('Partial Success', `${createdCount} assignments succeeded, ${failedCount} failed.`);
                } else {
                    Alert.alert('Success', serverMessage || 'Bulk assignments created successfully');
                }

                // Reset selected guards
                setRowState((prev) => {
                    const next = { ...prev };
                    selectedGuards.forEach((guard) => {
                        next[guard.id] = {
                            ...next[guard.id],
                            selected: false,
                            shift: '',
                            template: '',
                            checkpoints: [],
                            startDate: '',
                            endDate: '',
                        };
                    });
                    return next;
                });

                setResultData({
                    created: createdAssignments,
                    failures,
                    message: serverMessage || (failedCount > 0
                        ? `${createdCount} assignments created, ${failedCount} failed.`
                        : 'Bulk assignments created successfully'),
                });
                setResultModalVisible(true);
            } else if (failures.length > 0) {
                Alert.alert('Error', 'Failed to create bulk assignments');
                setResultData({
                    created: [],
                    failures,
                    message: 'Failed to create bulk assignments',
                });
                setResultModalVisible(true);
            } else {
                Alert.alert('Error', serverMessage || 'Failed to create bulk assignments');
            }
        } catch (err) {
            console.error(err);
            Alert.alert('Error', 'Failed to create bulk assignments');
        } finally {
            setSubmitting(false);
        }
    };

    const allSelected = guards.length > 0 && guards.every((guard) => rowState[guard.id]?.selected);

    if (guardsLoading || shiftsLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>Loading guards and shifts...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.headerIconContainer}>
                        <MaterialIcons name="group-add" size={28} color={COLORS.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.headerTitle}>Bulk Assign Shifts</Text>
                        <Text style={styles.headerSubtitle}>{locationName || 'Location'}</Text>
                        <Text style={styles.headerDescription}>
                            Select guards, choose their shift and template, then pick the date range.
                        </Text>
                    </View>
                </View>

                {/* Select All */}
                {/* <View style={styles.selectAllContainer}>
                    <TouchableOpacity
                        style={styles.selectAllButton}
                        onPress={() => handleSelectAll(!allSelected)}
                    >
                        <MaterialIcons
                            name={allSelected ? 'check-box' : 'check-box-outline-blank'}
                            size={24}
                            color={COLORS.primary}
                        />
                        <Text style={styles.selectAllText}>
                            {allSelected ? 'Deselect All' : 'Select All'}
                        </Text>
                    </TouchableOpacity>
                </View> */}

                {/* Guards List */}
                {guards.length === 0 ? (
                    <View style={styles.emptyState}>
                        <MaterialIcons name="person-off" size={64} color={COLORS.borderLight} />
                        <Text style={styles.emptyStateTitle}>No Guards Found</Text>
                        <Text style={styles.emptyStateText}>No guards found for this location.</Text>
                    </View>
                ) : (
                    guards.map((guard) => {
                        const row = rowState[guard.id] || {};
                        const shiftTemplates = row.shift ? templatesByShift[row.shift]?.data || [] : [];
                        const templatesLoadingForShift = row.shift && templatesByShift[row.shift]?.loading;

                        return (
                            <View key={guard.id} style={styles.guardCard}>
                                {/* Guard Header */}
                                <TouchableOpacity
                                    style={styles.guardHeader}
                                    onPress={() => handleSelectGuard(guard.id, !row.selected)}
                                >
                                    <MaterialIcons
                                        name={row.selected ? 'check-box' : 'check-box-outline-blank'}
                                        size={24}
                                        color={row.selected ? COLORS.primary : COLORS.textSecondary}
                                    />
                                    <View style={{ flex: 1, marginLeft: 12 }}>
                                        <Text style={styles.guardName}>
                                            {guard.name || guard.full_name || 'Unnamed Guard'}
                                        </Text>
                                        {guard.employee_id && (
                                            <Text style={styles.guardId}>ID: {guard.employee_id}</Text>
                                        )}
                                    </View>
                                </TouchableOpacity>

                                {/* Guard Details */}
                                {row.selected && (
                                    <View style={styles.guardDetails}>
                                        {/* Shift Dropdown */}
                                        <View style={styles.inputGroup}>
                                            <Text style={styles.inputLabel}>Shift</Text>
                                            <Dropdown
                                                label=""
                                                value={row.shift}
                                                onValueChange={(val) => handleShiftChange(guard.id, String(val))}
                                                options={[
                                                    { label: 'Select shift', value: '' },
                                                    ...shifts.map((shift) => ({
                                                        label: shift.name || shift.shift_name,
                                                        value: shift.id,
                                                    })),
                                                ]}
                                                icon="schedule"
                                            />
                                        </View>

                                        {/* Template Dropdown */}
                                        <View style={styles.inputGroup}>
                                            <Text style={styles.inputLabel}>Template</Text>
                                            <Dropdown
                                                label=""
                                                value={row.template}
                                                onValueChange={(val) => handleTemplateChange(guard.id, row.shift, String(val))}
                                                options={[
                                                    { label: templatesLoadingForShift ? 'Loading...' : 'Select template', value: '' },
                                                    ...shiftTemplates.map((template: any) => ({
                                                        label: template.template_name,
                                                        value: template.template_id || template.id,
                                                    })),
                                                ]}
                                                icon="checklist"
                                                disabled={!row.shift || templatesLoadingForShift}
                                            />
                                        </View>

                                        {/* Date Range */}
                                        <View style={styles.dateRow}>
                                            <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                                                <Text style={styles.inputLabel}>Start Date</Text>
                                                <TouchableOpacity
                                                    style={styles.dateButton}
                                                    onPress={() => openDatePicker(guard.id, 'start')}
                                                >
                                                    <Text style={row.startDate ? styles.dateText : styles.datePlaceholder}>
                                                        {row.startDate || 'Select date'}
                                                    </Text>
                                                    <MaterialIcons name="calendar-today" size={18} color={COLORS.textSecondary} />
                                                </TouchableOpacity>
                                            </View>

                                            <View style={[styles.inputGroup, { flex: 1 }]}>
                                                <Text style={styles.inputLabel}>End Date</Text>
                                                <TouchableOpacity
                                                    style={[styles.dateButton, !row.startDate && styles.dateButtonDisabled]}
                                                    onPress={() => row.startDate && openDatePicker(guard.id, 'end')}
                                                    disabled={!row.startDate}
                                                >
                                                    <Text style={row.endDate ? styles.dateText : styles.datePlaceholder}>
                                                        {row.endDate || 'Select date'}
                                                    </Text>
                                                    <MaterialIcons name="calendar-today" size={18} color={COLORS.textSecondary} />
                                                </TouchableOpacity>
                                            </View>
                                        </View>

                                        {/* Checkpoints Display */}
                                        {row.checkpoints.length > 0 && (
                                            <View style={styles.checkpointsInfo}>
                                                <MaterialIcons name="location-on" size={16} color={COLORS.success} />
                                                <Text style={styles.checkpointsText}>
                                                    {row.checkpoints.length} checkpoint{row.checkpoints.length !== 1 ? 's' : ''} assigned
                                                </Text>
                                            </View>
                                        )}
                                    </View>
                                )}
                            </View>
                        );
                    })
                )}
            </ScrollView>

            {/* Submit Button */}
            <View style={styles.footer}>
                <TouchableOpacity
                    style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
                    onPress={handleSubmit}
                    disabled={submitting}
                >
                    {submitting ? (
                        <ActivityIndicator size="small" color="#fff" />
                    ) : (
                        <>
                            <MaterialIcons name="send" size={20} color="#fff" />
                            <Text style={styles.submitButtonText}>Assign Selected Guards</Text>
                        </>
                    )}
                </TouchableOpacity>
            </View>

            {/* Date Picker Modal */}
            {datePickerVisible && (
                <Modal
                    visible={datePickerVisible}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setDatePickerVisible(false)}
                >
                    <View style={styles.modalOverlay}>
                        <View style={styles.datePickerModal}>
                            <View style={styles.datePickerHeader}>
                                <Text style={styles.datePickerTitle}>
                                    Select {currentDatePicker?.type === 'start' ? 'Start' : 'End'} Date
                                </Text>
                            </View>
                            <DateTimePicker
                                value={tempDate}
                                mode="date"
                                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                                onChange={handleDateChange}
                                minimumDate={currentDatePicker?.type === 'start' ? new Date() :
                                    (rowState[currentDatePicker?.guardId || 0]?.startDate
                                        ? new Date(rowState[currentDatePicker?.guardId || 0].startDate)
                                        : new Date())}
                            />
                            {Platform.OS === 'ios' && (
                                <View style={styles.datePickerActions}>
                                    <TouchableOpacity
                                        style={styles.datePickerButton}
                                        onPress={() => setDatePickerVisible(false)}
                                    >
                                        <Text style={styles.datePickerButtonText}>Cancel</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.datePickerButton, styles.datePickerButtonPrimary]}
                                        onPress={confirmDateSelection}
                                    >
                                        <Text style={[styles.datePickerButtonText, { color: '#fff' }]}>Confirm</Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>
                    </View>
                </Modal>
            )}

            {/* Result Modal */}
            <ResultModal
                visible={resultModalVisible}
                onClose={() => setResultModalVisible(false)}
                created={resultData.created}
                failures={resultData.failures}
                message={resultData.message}
                guards={guards}
            />
        </View>
    );
};

const ResultModal: React.FC<any> = ({ visible, onClose, created = [], failures = [], message = '', guards = [] }) => {
    const getGuardName = (guardId: number) => {
        if (!guardId) return 'Unknown Guard';
        const guard = guards.find((g: Guard) => g.id === guardId);
        return guard?.name || guard?.full_name || String(guardId);
    };

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <View style={styles.modalOverlay}>
                <View style={styles.resultModal}>
                    <View style={styles.resultHeader}>
                        <Text style={styles.resultTitle}>Bulk Assignment Results</Text>
                        <TouchableOpacity onPress={onClose}>
                            <MaterialIcons name="close" size={24} color={COLORS.text} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.resultContent}>
                        <Text style={styles.resultMessage}>{message || 'Review the summary below.'}</Text>

                        <View style={styles.resultStats}>
                            <View style={styles.resultStat}>
                                <MaterialIcons name="check-circle" size={20} color={COLORS.success} />
                                <Text style={styles.resultStatText}>{created.length} created</Text>
                            </View>
                            <View style={styles.resultStat}>
                                <MaterialIcons name="error" size={20} color={COLORS.error} />
                                <Text style={styles.resultStatText}>{failures.length} failed</Text>
                            </View>
                        </View>

                        {created.length > 0 && (
                            <View style={styles.resultSection}>
                                <Text style={styles.resultSectionTitle}>Created Assignments</Text>
                                {created.map((assignment: any, idx: number) => (
                                    <View key={idx} style={styles.resultItem}>
                                        <Text style={styles.resultItemTitle}>{getGuardName(assignment.guard)}</Text>
                                        <Text style={styles.resultItemText}>
                                            Shift: {assignment.shift_details?.name || assignment.shift}
                                        </Text>
                                        <Text style={styles.resultItemText}>
                                            Dates: {assignment.start_date} → {assignment.end_date}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        )}

                        {failures.length > 0 && (
                            <View style={styles.resultSection}>
                                <Text style={[styles.resultSectionTitle, { color: COLORS.error }]}>Failed Assignments</Text>
                                {failures.map((failure: any, idx: number) => (
                                    <View key={idx} style={[styles.resultItem, styles.resultItemError]}>
                                        <Text style={styles.resultItemTitle}>
                                            {getGuardName(failure?.data?.guard || failure?.guard)}
                                        </Text>
                                        <Text style={styles.resultItemText}>
                                            {failure?.message || 'Unknown error'}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        )}
                    </ScrollView>

                    <View style={styles.resultFooter}>
                        <TouchableOpacity style={styles.resultCloseButton} onPress={onClose}>
                            <Text style={styles.resultCloseButtonText}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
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
        fontWeight: '500',
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        padding: 16,
        paddingBottom: 100,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        marginBottom: 20,
        backgroundColor: COLORS.surface,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    headerIconContainer: {
        width: 56,
        height: 56,
        borderRadius: 16,
        backgroundColor: COLORS.primaryLight,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: COLORS.text,
        marginBottom: 4,
    },
    headerSubtitle: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.primary,
        marginBottom: 8,
    },
    headerDescription: {
        fontSize: 13,
        color: COLORS.textSecondary,
        lineHeight: 18,
    },
    selectAllContainer: {
        marginBottom: 16,
    },
    selectAllButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        padding: 12,
        backgroundColor: COLORS.surface,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    selectAllText: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.text,
    },
    guardCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: COLORS.border,
        ...Platform.select({
            ios: {
                shadowColor: COLORS.text,
                shadowOpacity: 0.05,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 2 },
            },
            android: {
                elevation: 2,
            },
        }),
    },
    guardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
    },
    guardName: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.text,
    },
    guardId: {
        fontSize: 12,
        color: COLORS.textSecondary,
        marginTop: 2,
    },
    guardDetails: {
        padding: 16,
        paddingTop: 0,
        gap: 12,
    },
    inputGroup: {
        gap: 6,
    },
    inputLabel: {
        fontSize: 12,
        fontWeight: '600',
        color: COLORS.textSecondary,
    },
    dateRow: {
        flexDirection: 'row',
    },
    dateButton: {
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
    dateButtonDisabled: {
        opacity: 0.5,
    },
    dateText: {
        fontSize: 14,
        color: COLORS.text,
    },
    datePlaceholder: {
        fontSize: 14,
        color: COLORS.textSecondary,
    },
    checkpointsInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        padding: 10,
        backgroundColor: COLORS.successLight,
        borderRadius: 8,
    },
    checkpointsText: {
        fontSize: 12,
        fontWeight: '600',
        color: COLORS.success,
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: 60,
        gap: 12,
    },
    emptyStateTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: COLORS.text,
    },
    emptyStateText: {
        fontSize: 14,
        color: COLORS.textSecondary,
        textAlign: 'center',
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 16,
        backgroundColor: COLORS.surface,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
    },
    submitButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: COLORS.primary,
        paddingVertical: 14,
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
    submitButtonDisabled: {
        opacity: 0.6,
    },
    submitButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    datePickerModal: {
        backgroundColor: COLORS.surface,
        borderRadius: 20,
        width: '85%',
        maxWidth: 400,
    },
    datePickerHeader: {
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    datePickerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: COLORS.text,
    },
    datePickerActions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 12,
        padding: 16,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
    },
    datePickerButton: {
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    datePickerButtonPrimary: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
    },
    datePickerButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.text,
    },
    resultModal: {
        backgroundColor: COLORS.surface,
        borderRadius: 20,
        width: '90%',
        maxWidth: 500,
        maxHeight: '80%',
    },
    resultHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    resultTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: COLORS.text,
    },
    resultContent: {
        padding: 20,
        maxHeight: 400,
    },
    resultMessage: {
        fontSize: 14,
        color: COLORS.textSecondary,
        marginBottom: 16,
        lineHeight: 20,
    },
    resultStats: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 20,
    },
    resultStat: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 8,
        paddingHorizontal: 12,
        backgroundColor: COLORS.background,
        borderRadius: 8,
    },
    resultStatText: {
        fontSize: 13,
        fontWeight: '600',
        color: COLORS.text,
    },
    resultSection: {
        marginBottom: 20,
    },
    resultSectionTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: COLORS.text,
        marginBottom: 12,
    },
    resultItem: {
        padding: 12,
        backgroundColor: COLORS.background,
        borderRadius: 12,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    resultItemError: {
        backgroundColor: COLORS.errorLight,
        borderColor: COLORS.error + '30',
    },
    resultItemTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: COLORS.primary,
        marginBottom: 4,
    },
    resultItemText: {
        fontSize: 13,
        color: COLORS.textSecondary,
        lineHeight: 18,
    },
    resultFooter: {
        padding: 16,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
    },
    resultCloseButton: {
        backgroundColor: COLORS.primary,
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
    },
    resultCloseButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#fff',
    },
});

export default BulkAssignTab;
