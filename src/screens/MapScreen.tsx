import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Text, TextInput, TouchableOpacity } from 'react-native';
import MapView, { Marker, LocalTile, Polygon, Polyline } from 'react-native-maps';
import { useGPSStore } from '../store/gpsStore';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Mono } from '../theme/colors';
import { VesselMarker } from '../components/VesselMarker';
import { StatusBar } from '../components/StatusBar';
import { NavOverlay } from '../components/NavOverlay';
import { getNavigationInfo, legAfter } from '../lib/navigation';
import { Port } from '../components/PortItem';
import { LOCAL_TILE_TEMPLATE } from '../services/tiles';
import { useSimStore } from '../services/simulator';
import { useRouteStore, SavedRoute } from '../store/routeStore';
import boundariesData from '../data/boundaries.json';

type LatLon = { lat: number; lon: number };

export default function MapScreen({ route }: any) {
  const { position } = useGPSStore();
  const [destination, setDestination] = useState<Port | null>(null);
  const mapRef = useRef<MapView>(null);
  const centered = useRef(false);
  const [drawing, setDrawing] = useState(false);
  const [draft, setDraft] = useState<LatLon[]>([]);
  const [shown, setShown] = useState<SavedRoute | null>(null);
  const [pathName, setPathName] = useState('');
  const [leg, setLeg] = useState(0); // index of the path point the boat is heading for
  const addRoute = useRouteStore((s) => s.add);

  useEffect(() => {
    if (route.params?.destination) {
      setDestination(route.params.destination);
      setShown(null);
    }
    if (route.params?.route) {
      setShown(route.params.route);
      setLeg(0);
      setDestination(null);
      setDrawing(false);
    }
  }, [route.params]);

  // Centre on the vessel once, at the first GPS fix (afterwards the user may pan freely).
  useEffect(() => {
    if (position.lat !== null && position.lon !== null && !centered.current) {
      centered.current = true;
      mapRef.current?.animateToRegion(
        { latitude: position.lat, longitude: position.lon, latitudeDelta: 0.5, longitudeDelta: 0.5 },
        500
      );
    }
  }, [position.lat, position.lon]);

  // Heading for the current path point, or else the chosen port/waypoint.
  const pt = shown?.points[leg];
  const target: Port | null = pt
    ? { name: `${shown!.name}: point ${leg + 1}/${shown!.points.length}`, country: '', lat: pt.lat, lon: pt.lon }
    : destination;

  useEffect(() => {
    if (shown && position.lat !== null && position.lon !== null) {
      setLeg((l) => legAfter(shown.points, l, position.lat!, position.lon!));
    }
  }, [shown, position.lat, position.lon, leg]);

  // The simulated boat sails to the dotted line's end, and stops when there is none.
  useEffect(() => {
    useSimStore.getState().setTarget(target ? { lat: target.lat, lon: target.lon } : null);
  }, [target?.lat, target?.lon]); // eslint-disable-line react-hooks/exhaustive-deps

  const navInfo = target && position.lat !== null && position.lon !== null
    ? getNavigationInfo(position.lat, position.lon, target.lat, target.lon, position.speed)
    : null;

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={{
          latitude: 19.0760,
          longitude: 72.8777,
          latitudeDelta: 0.5,
          longitudeDelta: 0.5,
        }}
        onPress={(e) => {
          if (!drawing) return;
          const { latitude: lat, longitude: lon } = e.nativeEvent.coordinate;
          setDraft((d) => [...d, { lat, lon }]);
        }}
      >
        {/* Zones are always drawn: red = restricted, orange = caution */}
        {(boundariesData as any[]).map((b) => {
          const color = b.type === 'restricted' ? Colors.dangerSoft : Colors.warning;
          return (
            <Polygon
              key={b.name}
              coordinates={b.coordinates.map(([latitude, longitude]: number[]) => ({ latitude, longitude }))}
              strokeColor={color}
              fillColor={color + '55'}
              strokeWidth={2}
              zIndex={2}
            />
          );
        })}

        {[...(shown ? [shown.points] : []), draft].map((pts, i) =>
          pts.length > 1 ? (
            <Polyline
              key={i}
              coordinates={pts.map((p) => ({ latitude: p.lat, longitude: p.lon }))}
              strokeColor={Colors.success}
              strokeWidth={4}
              zIndex={3}
            />
          ) : null
        )}
        {draft.map((p, i) => (
          <Marker key={i} coordinate={{ latitude: p.lat, longitude: p.lon }} pinColor={Colors.success} />
        ))}

        {position.lat !== null && position.lon !== null && (
          <VesselMarker
            lat={position.lat}
            lon={position.lon}
            heading={position.heading}
          />
        )}

        {target && position.lat !== null && position.lon !== null && (
          <Polyline
            coordinates={[
              { latitude: position.lat, longitude: position.lon },
              { latitude: target.lat, longitude: target.lon },
            ]}
            strokeColor={Colors.accent}
            strokeWidth={3}
            lineDashPattern={[8, 10]}
            zIndex={4}
          />
        )}

        {target && (
          <Marker
            coordinate={{ latitude: target.lat, longitude: target.lon }}
            title={target.name}
            pinColor={Colors.accent}
          />
        )}

        {/* Online: the normal Google/Apple base map. Offline: downloaded tiles draw on top of it.
            No live UrlTile: react-native-maps cannot set a User-Agent, so OSM answers every tile with a 403 image. */}
        <LocalTile pathTemplate={LOCAL_TILE_TEMPLATE} tileSize={256} zIndex={1} />
      </MapView>

      <StatusBar />

      <View style={styles.tools}>
        {drawing ? (
          <>
            <TextInput
              style={styles.nameInput}
              value={pathName}
              onChangeText={setPathName}
              placeholder="Path name (optional)"
              placeholderTextColor={Colors.subtext}
            />
            <Tool label="Undo" onPress={() => setDraft((d) => d.slice(0, -1))} />
            <Tool
              label="Save"
              onPress={() => {
                addRoute(draft, pathName);
                setDraft([]);
                setPathName('');
                setDrawing(false);
              }}
            />
            <Tool label="Cancel" onPress={() => { setDraft([]); setPathName(''); setDrawing(false); }} />
          </>
        ) : (
          <>
            <Tool icon="vector-polyline" label="Draw path" onPress={() => { setShown(null); setDrawing(true); }} />
            {shown && <Tool icon="eye-off-outline" label="Hide path" onPress={() => setShown(null)} />}
          </>
        )}
      </View>

      {navInfo && target && (
        <NavOverlay
          navInfo={navInfo}
          destinationName={target.name}
          onClear={() => { setDestination(null); setShown(null); }}
        />
      )}

    </View>
  );
}

function Tool({ label, onPress, icon }: { label: string; onPress: () => void; icon?: any }) {
  return (
    <TouchableOpacity style={styles.tool} onPress={onPress}>
      {icon && <MaterialCommunityIcons name={icon} size={18} color={Colors.accent} />}
      <Text style={styles.toolText}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  tools: { position: 'absolute', top: 110, right: 12, gap: 8, zIndex: 10 },
  nameInput: { backgroundColor: Colors.input, color: Colors.text, borderRadius: 14, borderWidth: 1, borderColor: Colors.accent, paddingVertical: 10, paddingHorizontal: 12, width: 170 },
  tool: { backgroundColor: Colors.panel, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  toolText: { color: Colors.accent, fontFamily: Mono, fontWeight: 'bold', textTransform: 'uppercase' },
  container: { flex: 1, backgroundColor: Colors.bg },
  map: { ...StyleSheet.absoluteFill },
});
