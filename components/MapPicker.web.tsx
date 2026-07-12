import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface MapPickerProps {
  locationCoords: { latitude: number; longitude: number };
  onRegionChangeComplete: (region: { latitude: number; longitude: number }) => void;
  style?: any;
}

export default function MapPicker({ locationCoords, style }: MapPickerProps) {
  return (
    <View style={[styles.container, style]}>
      <Text style={styles.text}>Peta tidak tersedia di Web.</Text>
      <Text style={styles.subtext}>
        Lat: {locationCoords.latitude.toFixed(5)}, Lng: {locationCoords.longitude.toFixed(5)}
      </Text>
      <Text style={styles.instruction}>
        Silakan gunakan perangkat mobile untuk memilih lokasi pada peta.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  text: {
    color: '#64748b',
    fontWeight: 'bold',
  },
  subtext: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 4,
  },
  instruction: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
  },
});
