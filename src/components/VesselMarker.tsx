import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Marker } from 'react-native-maps';
import { Svg, Path } from 'react-native-svg';
import { Colors } from '../theme/colors';

interface VesselMarkerProps {
  lat: number;
  lon: number;
  heading: number;
}

export function VesselMarker({ lat, lon, heading }: VesselMarkerProps) {
  return (
    <Marker
      coordinate={{ latitude: lat, longitude: lon }}
      flat
      anchor={{ x: 0.5, y: 0.5 }}
    >
      <View style={{ transform: [{ rotate: `${heading}deg` }] }}>
        <Svg width="30" height="30" viewBox="0 0 30 30">
          <Path
            d="M15 2 L25 25 L15 20 L5 25 Z"
            fill={Colors.accent}
            stroke="white"
            strokeWidth="1"
          />
        </Svg>
      </View>
    </Marker>
  );
}
