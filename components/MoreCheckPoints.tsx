import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet, ScrollView } from 'react-native';

const MoreCheckpoints = ({ row }: { row: any }) => {
    const [visible, setVisible] = useState(false);

    return (
        <>
            <TouchableOpacity
                onPress={() => setVisible(true)}
                style={styles.moreButton}
            >
                <Text style={styles.moreText}>
                    +{row.checkpoint_details.length - 2} more
                </Text>
            </TouchableOpacity>

            <Modal
                visible={visible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setVisible(false)}
                >
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Checkpoints</Text>
                        <ScrollView style={{ maxHeight: 200 }}>
                            {row.checkpoint_details.slice(2).map((cp: any) => (
                                <View key={cp.checkpoint_id} style={styles.checkpointItem}>
                                    <Text style={styles.checkpointText}>
                                        {cp.label || 'Unnamed'} ({cp.time})
                                    </Text>
                                </View>
                            ))}
                        </ScrollView>
                    </View>
                </TouchableOpacity>
            </Modal>
        </>
    );
};

const styles = StyleSheet.create({
    moreButton: {
        backgroundColor: '#f0f0f0',
        borderRadius: 4,
        paddingHorizontal: 8,
        paddingVertical: 2,
        alignSelf: 'flex-start',
    },
    moreText: {
        fontSize: 10,
        color: '#2563eb',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        backgroundColor: 'white',
        padding: 16,
        borderRadius: 8,
        width: '80%',
        maxHeight: '50%',
    },
    modalTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 12,
        color: '#0f172a',
    },
    checkpointItem: {
        backgroundColor: '#e0e0e0',
        borderRadius: 4,
        padding: 8,
        marginBottom: 4,
    },
    checkpointText: {
        fontSize: 12,
        color: '#333',
    },
});

export default MoreCheckpoints;
