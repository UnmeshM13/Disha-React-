import React, { useState } from 'react';
import { View, Text, TextInput, FlatList, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Mono } from '../theme/colors';
import { PortItem } from '../components/PortItem';
import { useGPSStore } from '../store/gpsStore';
import { useLocationStore } from '../store/locationStore';
import { useRouteStore } from '../store/routeStore';

export default function SavedScreen({ navigation }: any) {
  const { position } = useGPSStore();
  const { locations, add, remove } = useLocationStore();
  const { routes, remove: removeRoute } = useRouteStore();
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');

  const canSave = position.lat !== null && position.lon !== null && name.trim().length > 0;

  const save = () => {
    add({ name: name.trim(), lat: position.lat!, lon: position.lon!, notes: notes.trim() });
    setName('');
    setNotes('');
  };

  const confirmDelete = (locName: string) =>
    Alert.alert('Delete waypoint', `Delete "${locName}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => remove(locName) },
    ]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Saved Locations</Text>
        <View style={styles.pin}>
          <Text style={styles.pinLabel}>PIN CURRENT COORDINATES</Text>
          <Text style={styles.pinValue}>
            {position.lat === null ? '--' : `${position.lat.toFixed(4)}, ${position.lon!.toFixed(4)}`}
          </Text>
        </View>
        <TextInput
          style={styles.input}
          placeholder="Name for current position..."
          placeholderTextColor={Colors.subtext}
          value={name}
          onChangeText={setName}
        />
        <TextInput
          style={styles.input}
          placeholder="Description (optional)..."
          placeholderTextColor={Colors.subtext}
          value={notes}
          onChangeText={setNotes}
        />
        <TouchableOpacity
          style={[styles.button, !canSave && styles.buttonDisabled]}
          disabled={!canSave}
          onPress={save}
        >
          <MaterialCommunityIcons name="map-marker-plus-outline" size={22} color={Colors.onAccent} />
          <Text style={styles.buttonText}>
            {position.lat === null ? 'Waiting for GPS...' : '+ Save Current Position'}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={locations}
        keyExtractor={(item) => item.name}
        renderItem={({ item }) => (
          <PortItem
            port={{ ...item, country: item.notes || 'Saved waypoint' }}
            onPress={() => navigation.navigate('Map', { destination: { ...item, country: item.notes } })}
            onDelete={() => confirmDelete(item.name)}
          />
        )}
        contentContainerStyle={styles.listContent}
        ListFooterComponent={
          routes.length ? (
            <View>
              <Text style={styles.section}>SAVED PATHS</Text>
              {routes.map((r) => (
                <PortItem
                  key={r.name}
                  accentColor={Colors.success}
                  port={{ name: r.name, country: `${r.points.length} points`, lat: r.points[0].lat, lon: r.points[0].lon }}
                  onPress={() => navigation.navigate('Map', { route: r })}
                  onDelete={() =>
                    Alert.alert('Delete path', `Delete "${r.name}"?`, [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Delete', style: 'destructive', onPress: () => removeRoute(r.name) },
                    ])
                  }
                />
              ))}
            </View>
          ) : undefined
        }
        ListEmptyComponent={<Text style={styles.emptyText}>No saved locations yet.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: { margin: 16, marginTop: 56, padding: 16, backgroundColor: Colors.panel, borderRadius: 20 },
  title: { color: Colors.text, fontSize: 24, fontWeight: 'bold', marginBottom: 12 },
  pin: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, gap: 8 },
  pinLabel: { fontFamily: Mono, color: Colors.accent, fontSize: 11, fontWeight: 'bold', flex: 1 },
  pinValue: { fontFamily: Mono, color: Colors.text, fontSize: 12, flex: 1, textAlign: 'right' },
  input: { backgroundColor: Colors.input, color: Colors.text, padding: 14, borderRadius: 12, fontSize: 16, marginBottom: 12 },
  button: { backgroundColor: Colors.button, padding: 16, borderRadius: 12, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: Colors.onAccent, fontSize: 16, fontWeight: 'bold' },
  section: { fontFamily: Mono, color: Colors.subtext, fontSize: 12, fontWeight: 'bold', marginHorizontal: 20, marginTop: 16 },
  listContent: { paddingBottom: 20 },
  emptyText: { color: Colors.subtext, textAlign: 'center', marginTop: 40, fontSize: 16 },
});
