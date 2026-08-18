import React from 'react';
import { View, ActivityIndicator, StyleSheet, Text } from 'react-native';

const FullScreenLoader = ({ visible, message = 'Đang tải...' }) => {
  if (!visible) return null;

  return (
    <View style={styles.overlay} pointerEvents="auto">
      <View style={styles.backdrop} />
      <View style={styles.content}>
        <ActivityIndicator size="large" color="#FFFFFF" />
        {message ? <Text style={styles.message}>{message}</Text> : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  content: {
    minWidth: 140,
    maxWidth: '80%',
    paddingVertical: 20,
    paddingHorizontal: 24,
    borderRadius: 16,
    backgroundColor: '#1E3A8A',
    alignItems: 'center',
    gap: 12,
  },
  message: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default FullScreenLoader;
