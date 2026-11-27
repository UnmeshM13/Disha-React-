import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useGPSStore } from '../store/gpsStore';
import { useSimStore } from '../services/simulator';
import { Colors, Mono } from '../theme/colors';

export function StatusBar() {
  const { position } = useGPSStore();
  const simulated = useSimStore((s) => s.enabled);

  return (
    <View style={styles.container}>
      <View style={styles.chip}>
        <Text style={styles.label}>LAT</Text>
        <Text style={styles.value}>{position.lat?.toFixed(4) || '--.----'}</Text>
      </View>
      <View style={styles.chip}>
        <Text style={styles.label}>LON</Text>
        <Text style={styles.value}>{position.lon?.toFixed(4) || '--.----'}</Text>
      </View>
      <View style={styles.chip}>
        <Text style={styles.label}>SPD</Text>
        <Text style={[styles.value, { color: Colors.accent }]}>{position.speed.toFixed(1)} kn</Text>
      </View>
      <View style={styles.chip}>
        <Text style={styles.label}>HDG</Text>
        <Text style={[styles.value, { color: Colors.accent }]}>{Math.round(position.heading)}°</Text>
      </View>
      {simulated && <Text style={styles.sim}>SIMULATED POSITION</Text>}
      {position.error && <Text style={styles.error}>Error: {position.error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', top: 50, left: 12, right: 12, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', zIndex: 10 },
  chip: { backgroundColor: Colors.bg + 'e6', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 20, alignItems: 'center', justifyContent: 'center', minWidth: 78 },
  sim: { width: '100%', marginTop: 8, padding: 8, borderRadius: 10, backgroundColor: Colors.warning, color: Colors.bg, fontFamily: Mono, fontWeight: 'bold', textAlign: 'center' },
  error: { width: '100%', marginTop: 8, padding: 8, borderRadius: 10, backgroundColor: Colors.danger, color: 'white', fontWeight: '600' },
  label: { fontFamily: Mono, fontSize: 10, color: Colors.subtext, fontWeight: 'bold', marginBottom: 2 },
  value: { fontFamily: Mono, fontSize: 14, color: Colors.text, fontWeight: '700' },
});
