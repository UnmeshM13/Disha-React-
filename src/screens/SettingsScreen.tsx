import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, Switch, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Mono } from '../theme/colors';
import { bearingToCompass } from '../lib/navigation';
import { DEMO, useSimStore } from '../services/simulator';

function Btn({ label, onPress, wide, secondary }: { label: string; onPress: () => void; wide?: boolean; secondary?: boolean }) {
  return (
    <TouchableOpacity style={[styles.btn, secondary && styles.btnSecondary]} onPress={onPress}>
      <Text style={[styles.btnText, secondary && { color: Colors.accent }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const sim = useSimStore();
  const [latText, setLatText] = useState(String(DEMO.lat));
  const [lonText, setLonText] = useState(String(DEMO.lon));
  const [posError, setPosError] = useState(false);
  const [speedText, setSpeedText] = useState(String(DEMO.speed));
  const [speedError, setSpeedError] = useState(false);

  const applyPosition = () => setPosError(!sim.setPosition(parseFloat(latText), parseFloat(lonText)));

  const applySpeed = () => {
    const kn = parseFloat(speedText);
    const ok = Number.isFinite(kn) && kn >= 0; // trust boundary: text input
    if (ok) sim.setSpeed(kn);
    setSpeedError(!ok);
  };

  const loadDemo = () => {
    sim.setPosition(DEMO.lat, DEMO.lon);
    sim.setSpeed(DEMO.speed);
    setSpeedText(String(DEMO.speed));
    setSpeedError(false);
    setLatText(String(DEMO.lat));
    setLonText(String(DEMO.lon));
    setPosError(false);
  };

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Settings</Text>
      <Text style={[styles.label, { marginBottom: 12 }]}>GPS SIMULATOR</Text>

      <View style={styles.card}>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.value}>{sim.enabled ? 'Fake GPS ON' : 'Fake GPS OFF'}</Text>
            <Text style={styles.hint}>
              {sim.enabled ? 'Phone location is stopped. The boat sails itself.' : 'Using the real phone GPS.'}
            </Text>
          </View>
          <Switch value={sim.enabled} onValueChange={sim.setEnabled} trackColor={{ true: Colors.button }} thumbColor={Colors.text} />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>SPEED (knots)</Text>
        <Text style={styles.big}>{sim.speed}<Text style={styles.unit}> kn</Text></Text>
        <View style={styles.row}>
          <TextInput
            style={styles.input}
            value={speedText}
            onChangeText={setSpeedText}
            keyboardType="numeric"
            placeholder="Speed in knots"
            placeholderTextColor={Colors.subtext}
          />
          <Btn label="Set speed" onPress={applySpeed} />
        </View>
        {speedError && <Text style={styles.error}>Speed must be a number, 0 or more.</Text>}
        <Text style={styles.hint}>
          The boat sails itself toward the port or path point you pick on the map, and stops when there is none.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>HEADING (automatic)</Text>
        <Text style={styles.big}>
          {Math.round(sim.heading)}° {bearingToCompass(sim.heading)}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>POSITION</Text>
        <Text style={styles.value}>
          {sim.lat.toFixed(4)}, {sim.lon.toFixed(4)}
        </Text>
        <View style={styles.row}>
          <TextInput
            style={styles.input}
            value={latText}
            onChangeText={setLatText}
            keyboardType="numbers-and-punctuation"
            placeholder="Lat"
            placeholderTextColor={Colors.subtext}
          />
          <TextInput
            style={styles.input}
            value={lonText}
            onChangeText={setLonText}
            keyboardType="numbers-and-punctuation"
            placeholder="Lon"
            placeholderTextColor={Colors.subtext}
          />
        </View>
        {posError && <Text style={styles.error}>Latitude must be -90..90 and longitude -180..180.</Text>}
        <View style={styles.row}>
          <Btn wide label="Move boat here" onPress={applyPosition} />
        </View>
        <View style={styles.row}>
          <Btn wide secondary label="Demo: place boat near Mumbai Harbour zone" onPress={loadDemo} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg, padding: 16, paddingTop: 60 },
  title: { color: Colors.text, fontSize: 28, fontWeight: 'bold', marginBottom: 15 },
  card: { backgroundColor: Colors.panel, borderRadius: 20, padding: 16, marginBottom: 16, borderLeftWidth: 5, borderLeftColor: Colors.button },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  label: { fontFamily: Mono, color: Colors.subtext, fontSize: 12, fontWeight: 'bold' },
  big: { fontFamily: Mono, color: Colors.text, fontSize: 32, fontWeight: 'bold', marginTop: 4 },
  unit: { fontSize: 14, color: Colors.accent },
  value: { color: Colors.text, fontSize: 18, fontWeight: '600' },
  hint: { color: Colors.subtext, fontSize: 13, marginTop: 6 },
  error: { color: Colors.dangerSoft, marginTop: 8 },
  btn: { flex: 1, backgroundColor: Colors.button, paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  btnSecondary: { backgroundColor: Colors.raised },
  btnText: { color: Colors.onAccent, fontSize: 16, fontWeight: 'bold' },
  input: { flex: 1, backgroundColor: Colors.input, color: Colors.text, padding: 14, borderRadius: 12, fontSize: 16, fontFamily: Mono },
});
