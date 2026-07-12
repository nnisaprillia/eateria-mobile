import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, Alert, Platform } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { useOutletSettings } from '../../lib/hooks/useOutlet';
import { COLORS, SIZES } from '../../constants/theme';
import MapComponent from '../../components/MapComponent';

export default function OrderTrackingScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const router = useRouter();
  const { data: outlet, isLoading: loadingOutlet } = useOutletSettings();
  
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrder();
    
    // Subscribe to realtime order updates
    const channel = supabase
      .channel(`order_tracking_${orderId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'orders',
        filter: `id=eq.${orderId}`
      }, (payload) => {
        setOrder(payload.new);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [orderId]);

  const fetchOrder = async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();
        
      if (error) throw error;
      setOrder(data);
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Gagal memuat data pesanan.');
    } finally {
      setLoading(false);
    }
  };

  if (loading || loadingOutlet) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!order || !outlet) {
    return (
      <View style={styles.centerContainer}>
        <Text>Data tidak ditemukan.</Text>
      </View>
    );
  }

  const outletCoords = {
    latitude: outlet.latitude || -6.4331392,
    longitude: outlet.longitude || 106.7775768
  };

  // Use order coordinates if available, otherwise fallback to outlet to prevent crash
  const deliveryCoords = {
    latitude: order.delivery_latitude || outletCoords.latitude,
    longitude: order.delivery_longitude || outletCoords.longitude
  };

  const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Radius of the earth in km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const distance = getDistance(outletCoords.latitude, outletCoords.longitude, deliveryCoords.latitude, deliveryCoords.longitude);

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending_payment': return 'Menunggu Pembayaran';
      case 'paid': return 'Menunggu Konfirmasi Admin';
      case 'processing': return 'Pesanan Diproses';
      case 'on_delivery': return 'Dalam Pengiriman';
      case 'delivered': return 'Pesanan Selesai';
      case 'cancelled': return 'Pesanan Dibatalkan';
      default: return status;
    }
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Lacak Pesanan' }} />
      
      <MapComponent
        style={styles.map}
        outletCoords={outletCoords}
        deliveryCoords={deliveryCoords}
        outletName={outlet.outlet_name}
        deliveryAddress={order.delivery_address}
      />

      <View style={styles.infoCard}>
        <Text style={styles.statusLabel}>Status Pesanan</Text>
        <Text style={styles.statusValue}>{getStatusText(order.status)}</Text>
        
        <View style={styles.rowInfo}>
          <View style={styles.colInfo}>
            <Text style={styles.detailLabel}>Jarak (Est.)</Text>
            <Text style={styles.detailValue}>{distance.toFixed(1)} km</Text>
          </View>
          <View style={styles.colInfo}>
            <Text style={styles.detailLabel}>Waktu (Est.)</Text>
            <Text style={styles.detailValue}>{Math.ceil(distance * 3)} menit</Text>
          </View>
        </View>

        <Text style={styles.detailLabel}>Kode Pesanan:</Text>
        <Text style={styles.detailValue}>{order.order_code}</Text>
        
        <Text style={styles.detailLabel}>Alamat Pengiriman:</Text>
        <Text style={styles.detailValue}>{order.delivery_address}</Text>

        {order.status === 'on_delivery' && (
          <TouchableOpacity 
            style={styles.actionBtn}
            onPress={() => router.push({ pathname: '/(customer)/camera-proof', params: { orderId } })}
          >
            <Text style={styles.actionBtnText}>Pesanan Sampai (Upload Bukti)</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  map: {
    flex: 1,
  },
  infoCard: {
    padding: SIZES.lg,
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    boxShadow: '0px -4px 12px rgba(0,0,0,0.05)',
    elevation: 10,
    marginTop: -20,
  },
  statusLabel: {
    fontSize: 14,
    color: COLORS.textLight,
  },
  statusValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SIZES.md,
  },
  rowInfo: {
    flexDirection: 'row',
    marginBottom: SIZES.md,
    backgroundColor: COLORS.background,
    padding: SIZES.md,
    borderRadius: 12,
  },
  colInfo: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    color: COLORS.textLight,
    marginTop: SIZES.sm,
  },
  detailValue: {
    fontSize: 14,
    color: COLORS.text,
    fontWeight: '500',
  },
  actionBtn: {
    backgroundColor: COLORS.primary,
    padding: SIZES.md,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: SIZES.lg,
  },
  actionBtnText: {
    color: COLORS.surface,
    fontSize: 16,
    fontWeight: 'bold',
  }
});
