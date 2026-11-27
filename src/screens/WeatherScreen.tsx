import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Mono } from '../theme/colors';
import { fetchWeather, formatWeatherDisplay, WeatherData } from '../services/weather';
import { useGPSStore } from '../store/gpsStore';

export default function WeatherScreen() {
  const { position } = useGPSStore();
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);

  // Latest position without re-running the effect: GPS ticks every 2s and must not hit the weather API each time.
  const posRef = useRef(position);
  posRef.current = position;
  const hasFix = position.lat !== null;

  useEffect(() => {
    async function updateWeather() {
      const apiKey = process.env.EXPO_PUBLIC_OWM_API_KEY || 'your_openweathermap_api_key_here';
      setWeather(await fetchWeather(posRef.current.lat, posRef.current.lon, apiKey));
      setLoading(false);
    }

    updateWeather(); // on open, and again when the first GPS fix arrives
    const id = setInterval(updateWeather, 30 * 60 * 1000); // then every 30 min (cache lifetime)
    return () => clearInterval(id);
  }, [hasFix]);

  const display = formatWeatherDisplay(weather);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Marine Weather</Text>
        <Text style={styles.location}>
          <MaterialCommunityIcons name="crosshairs-gps" size={16} color={Colors.accent} />{' '}
          {weather?.city || (position.lat ? 'Current Position' : 'Unknown Location')}
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={Colors.accent} style={{ marginTop: 50 }} />
      ) : weather ? (
        <View style={styles.weatherCard}>
          <View style={styles.mainCondition}>
            <View style={styles.iconTile}><Text style={styles.icon}>{display.icon}</Text></View>
            <View>
              <Text style={styles.temp}>{weather.temp_c}°C</Text>
              <Text style={styles.description}>{weather.description}</Text>
            </View>
          </View>

          <View style={styles.detailsGrid}>
            <DetailTile label="Feels Like" value={`${weather.feels_like_c}°C`} />
            <DetailTile label="Wind Speed" value={`${weather.wind_speed_knots} kn`} />
            <DetailTile label="Wind Dir" value={`${weather.wind_direction}°`} />
            <DetailTile label="Humidity" value={`${weather.humidity}%`} />
            <DetailTile label="Visibility" value={`${weather.visibility_km} km`} />
            <DetailTile
              label="Source"
              value={weather.source === 'live' ? 'LIVE' : 'CACHED'}
              valueColor={weather.source === 'live' ? Colors.success : Colors.warning}
            />
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Last updated: {new Date(weather.timestamp * 1000).toLocaleTimeString()}
            </Text>
            {weather.stale && (
              <Text style={styles.staleText}>Data is stale (cached)</Text>
            )}
          </View>
        </View>
      ) : (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Weather data unavailable. Check GPS or Internet.</Text>
        </View>
      )}
    </ScrollView>
  );
}

function DetailTile({ label, value, valueColor = Colors.text }: { label: string, value: string, valueColor?: string }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={[styles.tileValue, { color: valueColor }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: { padding: 20, paddingTop: 60, alignItems: 'center' },
  title: { color: Colors.text, fontSize: 28, fontWeight: 'bold' },
  location: { color: Colors.subtext, fontSize: 16, marginTop: 4 },
  weatherCard: { margin: 16, padding: 16, backgroundColor: Colors.panel, borderRadius: 20 },
  mainCondition: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  iconTile: { backgroundColor: Colors.bg, borderRadius: 16, width: 88, height: 88, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  icon: { fontSize: 44 },
  temp: { fontFamily: Mono, color: Colors.text, fontSize: 48, fontWeight: 'bold' },
  description: { color: Colors.subtext, fontSize: 20, textTransform: 'capitalize' },
  detailsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  tile: { width: '48%', backgroundColor: Colors.bg, padding: 14, borderRadius: 14, marginBottom: 12 },
  tileLabel: { fontFamily: Mono, color: Colors.subtext, fontSize: 12, fontWeight: 'bold', marginBottom: 6, textTransform: 'uppercase' },
  tileValue: { fontFamily: Mono, color: Colors.text, fontSize: 22, fontWeight: '700' },
  footer: { marginTop: 8, alignItems: 'center' },
  footerText: { color: Colors.subtext, fontSize: 13 },
  staleText: { color: Colors.warning, fontSize: 12, fontWeight: 'bold', marginTop: 5 },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  errorText: { color: Colors.subtext, textAlign: 'center', fontSize: 16 },
});
