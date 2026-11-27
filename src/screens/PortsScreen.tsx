import React, { useState, useMemo } from 'react';
import { View, Text, TextInput, FlatList, StyleSheet } from 'react-native';
import { Colors } from '../theme/colors';
import { PortItem, Port } from '../components/PortItem';
import { calculateDistance } from '../lib/navigation';
import { useGPSStore } from '../store/gpsStore';

// Load bundled ports
import portsData from '../data/ports.json';

export default function PortsScreen({ navigation }: any) {
  const [searchQuery, setSearchQuery] = useState('');
  const { position } = useGPSStore();

  const { lat, lon } = position;

  const rows = useMemo(() => {
    const q = searchQuery.toLowerCase();
    const list = (portsData as Port[])
      .filter((p) => p.name.toLowerCase().includes(q) || p.country.toLowerCase().includes(q))
      .map((port) => ({
        port,
        distanceNm: lat !== null && lon !== null ? calculateDistance(lat, lon, port.lat, port.lon) : undefined,
      }));
    // nearest first once we have a GPS fix
    return lat !== null ? list.sort((a, b) => a.distanceNm! - b.distanceNm!) : list;
  }, [searchQuery, lat, lon]);

  const handlePortSelect = (port: Port) => {
    // Navigate back to map and set as destination
    navigation.navigate('Map', { destination: port });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Marine Ports</Text>
        <TextInput
          style={styles.searchBar}
          placeholder="Search ports or countries..."
          placeholderTextColor={Colors.subtext}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <FlatList
        data={rows}
        keyExtractor={(item) => item.port.name}
        renderItem={({ item }) => (
          <PortItem
            port={item.port}
            distanceNm={item.distanceNm}
            onPress={() => handlePortSelect(item.port)}
          />
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No ports found matching your search.</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: { padding: 20, paddingTop: 60 },
  title: { color: Colors.text, fontSize: 28, fontWeight: 'bold', marginBottom: 15 },
  searchBar: { backgroundColor: Colors.input, color: Colors.text, padding: 14, borderRadius: 14, fontSize: 16 },
  listContent: { paddingBottom: 20 },
  emptyText: { color: Colors.subtext, textAlign: 'center', marginTop: 40, fontSize: 16 },
});
