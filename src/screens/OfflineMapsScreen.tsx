import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Mono } from '../theme/colors';
import { useGPSStore } from '../store/gpsStore';
import { tilesForArea } from '../lib/tiles';
import { downloadTiles, MAX_TILES } from '../services/tiles';

// ±1° ≈ 60 nm each way; zoom 6 (regional) to 12 (harbour). ~20 KB per tile.
const RADIUS_DEG = 1;
const MIN_ZOOM = 6;
const MAX_ZOOM = 12;
const KB_PER_TILE = 20;

export default function OfflineMapsScreen() {
  const { position } = useGPSStore();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  const { lat, lon } = position;
  const tiles = useMemo(
    () => (lat !== null && lon !== null ? tilesForArea(lat, lon, RADIUS_DEG, MIN_ZOOM, MAX_ZOOM) : []),
    // Round so the count does not recompute on every GPS tick.
    [lat?.toFixed(2), lon?.toFixed(2)] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const start = async () => {
    setBusy(true);
    setStatus('Starting...');
    const failed = await downloadTiles(tiles, (done, bad) =>
      setStatus(`Downloaded ${done}/${tiles.length}${bad ? `  (${bad} failed)` : ''}`)
    );
    setStatus(
      failed === 0
        ? `Done: ${tiles.length} tiles saved. Works without internet.`
        : `Finished with ${failed} failed tiles (weak signal, or the tile server refused). Tap again to retry; saved tiles are skipped.`
    );
    setBusy(false);
  };

  const tooBig = tiles.length > MAX_TILES;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Offline Maps</Text>
      <Text style={styles.body}>
        Download the map around your current position while you have internet (harbour Wi-Fi). Do this before you sail.
      </Text>

      {lat === null ? (
        <Text style={styles.warn}>Waiting for a GPS fix...</Text>
      ) : (
        <Text style={styles.body}>
          Area: about 60 nm around you{'\n'}
          {tiles.length} tiles ≈ {Math.round((tiles.length * KB_PER_TILE) / 1024)} MB
        </Text>
      )}

      <TouchableOpacity
        style={[styles.button, (busy || lat === null || tooBig) && styles.buttonDisabled]}
        disabled={busy || lat === null || tooBig}
        onPress={start}
      >
        <Text style={styles.buttonText}>{busy ? 'Downloading...' : 'Download maps for this area'}</Text>
      </TouchableOpacity>

      {tooBig && <Text style={styles.warn}>Area too large for one download.</Text>}
      {status !== '' && <Text style={styles.status}>{status}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg, padding: 20, paddingTop: 60 },
  title: { color: Colors.text, fontSize: 28, fontWeight: 'bold', marginBottom: 15 },
  body: { color: Colors.subtext, fontSize: 16, marginBottom: 16, lineHeight: 22 },
  warn: { color: Colors.warning, fontSize: 16, marginBottom: 16 },
  status: { color: Colors.text, fontFamily: Mono, fontSize: 14, marginTop: 20, backgroundColor: Colors.panel, borderRadius: 12, padding: 14 },
  button: { backgroundColor: Colors.button, padding: 18, borderRadius: 14, alignItems: 'center' },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: Colors.onAccent, fontSize: 18, fontWeight: 'bold' },
});
