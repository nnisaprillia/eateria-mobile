import React from 'react';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { COLORS } from '../constants/theme';

export default function MapComponent({ outletCoords, deliveryCoords, outletName, deliveryAddress, style }: any) {
  return (
    <MapView
      style={style}
      initialRegion={{
        latitude: (outletCoords.latitude + deliveryCoords.latitude) / 2,
        longitude: (outletCoords.longitude + deliveryCoords.longitude) / 2,
        latitudeDelta: Math.abs(outletCoords.latitude - deliveryCoords.latitude) * 2 || 0.05,
        longitudeDelta: Math.abs(outletCoords.longitude - deliveryCoords.longitude) * 2 || 0.05,
      }}
    >
      <Marker 
        coordinate={outletCoords} 
        title={outletName} 
        description="Lokasi Restoran"
        pinColor="red"
      />
      <Marker 
        coordinate={deliveryCoords} 
        title="Lokasi Anda" 
        description={deliveryAddress}
        pinColor="blue"
      />
      <Polyline 
        coordinates={[outletCoords, deliveryCoords]}
        strokeColor={COLORS.primary}
        strokeWidth={3}
      />
    </MapView>
  );
}
