import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';

interface AlertModalProps {
  isVisible: boolean;
  boundaryName: string;
  type: 'restricted' | 'caution';
  event: 'ENTER' | 'EXIT';
  onClose: () => void;
}

export function AlertModal({ isVisible, boundaryName, type, event, onClose }: AlertModalProps) {
  const isRestricted = type === 'restricted';
  const borderColor = isRestricted ? Colors.dangerSoft : Colors.warning;
  const title = event === 'ENTER' ? 'BOUNDARY ENTERED' : 'BOUNDARY EXITED';

  return (
    <Modal
      transparent
      visible={isVisible}
      animationType="fade"
    >
      <View style={styles.overlay}>
        <View style={[styles.modal, { borderColor }]}>
          <View style={[styles.iconWrap, { backgroundColor: borderColor + '33' }]}>
            <MaterialCommunityIcons name="alert-outline" size={48} color={borderColor} />
          </View>
          <Text style={[styles.title, { color: borderColor }]}>{title}</Text>
          <Text style={styles.name}>{boundaryName}</Text>
          <Text style={styles.description}>
            This area is marked as <Text style={{ fontWeight: 'bold', color: borderColor }}>{type.toUpperCase()}</Text>.
          </Text>

          <TouchableOpacity style={styles.button} onPress={onClose}>
            <Text style={styles.buttonText}>ACKNOWLEDGE</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(5,15,26,0.8)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modal: { backgroundColor: Colors.panel, width: '100%', maxWidth: 400, borderRadius: 24, padding: 24, borderWidth: 2, alignItems: 'center' },
  iconWrap: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  title: { fontSize: 20, fontWeight: 'bold', letterSpacing: 1, marginBottom: 10, textAlign: 'center' },
  name: { color: Colors.text, fontSize: 24, fontWeight: 'bold', marginBottom: 10, textAlign: 'center' },
  description: { color: Colors.subtext, fontSize: 16, textAlign: 'center', marginBottom: 24 },
  button: { backgroundColor: Colors.button, paddingVertical: 16, alignSelf: 'stretch', borderRadius: 30, alignItems: 'center' },
  buttonText: { color: Colors.onAccent, fontSize: 16, fontWeight: 'bold', letterSpacing: 1.5 },
});
