import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';

interface LoadingProps {
    height?: number | string;
    center?: boolean;
}

const Loading: React.FC<LoadingProps> = ({ height = '100%', center = false }) => {
    return (
        <View style={[styles.container, { height: typeof height === 'number' ? height : undefined }, center && styles.center]}>
            <ActivityIndicator size="large" color="#2563eb" />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        justifyContent: 'center',
        alignItems: 'center',
        width: '100%',
    },
    center: {
        flex: 1,
    },
});

export default Loading;
