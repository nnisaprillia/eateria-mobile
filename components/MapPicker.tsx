import React from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

interface MapPickerProps {
  locationCoords: { latitude: number; longitude: number };
  onRegionChangeComplete: (region: { latitude: number; longitude: number }) => void;
  style?: any;
}

export default function MapPicker({ locationCoords, onRegionChangeComplete, style }: MapPickerProps) {
  return (
    <MapView
      style={[styles.map, style]}
      initialRegion={{
        latitude: locationCoords.latitude,
        longitude: locationCoords.longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      }}
      onRegionChangeComplete={onRegionChangeComplete}
    >
      <Marker coordinate={locationCoords} pinColor="blue" title="Lokasi Pengiriman" />
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
});
