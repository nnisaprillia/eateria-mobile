import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function MapComponent({ outletCoords, deliveryCoords, style }: any) {
  return (
    <View style={[style, styles.webMapPlaceholder]}>
      <Text style={styles.webMapText}>Peta Lacak Pesanan</Text>
      <Text style={styles.webMapSub}>Fitur Maps berjalan optimal di perangkat mobile (Android/iOS).</Text>
      <Text style={styles.webMapSub}>Lokasi Outlet: {outletCoords.latitude}, {outletCoords.longitude}</Text>
      <Text style={styles.webMapSub}>Tujuan: {deliveryCoords.latitude}, {deliveryCoords.longitude}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  webMapPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#e5e5e5',
    padding: 20,
  },
  webMapText: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  webMapSub: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 4,
  },
});
