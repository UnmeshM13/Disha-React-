import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';

export interface Port {
  name: string;
  country: string;
  lat: number;
  lon: number;
}

interface PortItemProps {
  port: Port;
  onPress: () => void;
  distanceNm?: number;
  onDelete?: () => void;
  accentColor?: string; // left rail colour (green for saved paths)
}

export function PortItem({ port, onPress, distanceNm, onDelete, accentColor = Colors.accent }: PortItemProps) {
  return (
    <View style={[styles.item, { borderLeftColor: accentColor }]}>
      {/* TouchableOpacity (not onTouchEnd) so scrolling the list does not count as a tap */}
      <TouchableOpacity style={styles.textContainer} onPress={onPress}>
        <Text style={styles.name}>{port.name}</Text>
        <Text style={styles.country}>
          {port.country}
          {distanceNm !== undefined ? `  ·  ${distanceNm.toFixed(1)} nm` : ''}
        </Text>
      </TouchableOpacity>
      {onDelete ? (
        <TouchableOpacity onPress={onDelete} style={styles.delete} hitSlop={8}>
          <MaterialCommunityIcons name="close" size={22} color="white" />
        </TouchableOpacity>
      ) : (
        <MaterialCommunityIcons name="chevron-right" size={24} color={Colors.accent} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { backgroundColor: Colors.panel, padding: 16, marginVertical: 6, marginHorizontal: 16, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderLeftWidth: 5 },
  textContainer: { flex: 1 },
  name: { color: Colors.text, fontSize: 17, fontWeight: '600' },
  country: { color: Colors.subtext, fontSize: 14, marginTop: 2 },
  delete: { backgroundColor: Colors.dangerDark, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
});
