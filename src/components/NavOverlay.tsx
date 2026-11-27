import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Mono } from '../theme/colors';
import { NavInfo } from '../lib/navigation';

interface NavOverlayProps {
  navInfo: NavInfo;
  destinationName: string;
  onClear: () => void;
}

export function NavOverlay({ navInfo, destinationName, onClear }: NavOverlayProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <MaterialCommunityIcons name="navigation-outline" size={22} color={Colors.accent} style={{ marginRight: 8 }} />
        <Text style={styles.destName}>{destinationName}</Text>
        <TouchableOpacity onPress={onClear} style={styles.clearButton} hitSlop={8}>
          <MaterialCommunityIcons name="close" size={22} color="white" />
        </TouchableOpacity>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>BEARING</Text>
          <Text style={[styles.statValue, { color: Colors.accent }]}>{navInfo.bearing}° {navInfo.compass}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>DISTANCE</Text>
          <Text style={styles.statValue}>{navInfo.distance_nm} nm</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>ETA</Text>
          <Text style={[styles.statValue, { color: Colors.success }]}>{navInfo.eta}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', bottom: 24, left: 16, right: 16, backgroundColor: Colors.panel, borderRadius: 20, padding: 16, zIndex: 10 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  destName: { color: Colors.text, fontSize: 20, fontWeight: 'bold', flex: 1 },
  clearButton: { backgroundColor: Colors.dangerDark, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }, // glove-sized
  clearText: { color: 'white' },
  statsRow: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, backgroundColor: Colors.raised, borderRadius: 12, padding: 10 },
  statLabel: { fontFamily: Mono, color: Colors.subtext, fontSize: 11, fontWeight: 'bold', marginBottom: 4 },
  statValue: { fontFamily: Mono, color: Colors.text, fontSize: 15, fontWeight: '700' },
});
