import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ActivityIndicator, Alert, ScrollView, Platform } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useOutletSettings } from '../../lib/hooks/useOutlet';
import { supabase } from '../../lib/supabase';
import { COLORS, SIZES } from '../../constants/theme';

export default function PaymentScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const router = useRouter();
  const { data: outlet, isLoading: loadingOutlet } = useOutletSettings();
  const [isConfirming, setIsConfirming] = useState(false);

  const handleConfirmPayment = () => {
    if (Platform.OS === 'web') {
      window.alert('Terima kasih! Kami telah mencatat konfirmasi pembayaran Anda. Mohon tunggu admin memverifikasi pesanan ini.');
      router.replace({ pathname: '/(customer)/order-tracking', params: { orderId } });
    } else {
      Alert.alert(
        'Tunggu Konfirmasi',
        'Terima kasih! Kami telah mencatat konfirmasi pembayaran Anda. Mohon tunggu admin memverifikasi pesanan ini.',
        [
          { 
            text: 'Lihat Status Pesanan', 
            onPress: () => router.replace({ pathname: '/(customer)/order-tracking', params: { orderId } })
          }
        ]
      );
    }
  };

  const handleCancelOrder = async () => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm('Apakah Anda yakin ingin membatalkan pesanan ini? Aksi ini tidak dapat dibatalkan.');
      if (confirmed) {
        setIsConfirming(true);
        await supabase.from('orders').update({ status: 'cancelled' }).eq('id', orderId);
        await supabase.from('payments').update({ status: 'cancelled' }).eq('order_id', orderId);
        router.replace('/(customer)/home');
      }
    } else {
      Alert.alert(
        'Batalkan Pesanan?',
        'Apakah Anda yakin ingin membatalkan pesanan ini? Aksi ini tidak dapat dibatalkan.',
        [
          { text: 'Tidak', style: 'cancel' },
          { 
            text: 'Ya, Batalkan', 
            style: 'destructive',
            onPress: async () => {
              setIsConfirming(true);
              await supabase.from('orders').update({ status: 'cancelled' }).eq('id', orderId);
              await supabase.from('payments').update({ status: 'cancelled' }).eq('order_id', orderId);
              router.replace('/(customer)/home');
            }
          }
        ]
      );
    }
  };

  if (loadingOutlet) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen 
        options={{ 
          title: 'Pembayaran QRIS', 
          gestureEnabled: false,
          headerLeft: () => (
            <TouchableOpacity onPress={handleCancelOrder} style={styles.headerBackBtn}>
              <Text style={styles.headerBackText}>{"\u2190"} Batal</Text>
            </TouchableOpacity>
          )
        }} 
      />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        <View style={styles.instructionCard}>
          <Text style={styles.title}>Scan QRIS</Text>
          <Text style={styles.subtitle}>
            Silakan scan kode QR di bawah ini menggunakan aplikasi M-Banking atau E-Wallet Anda (GoPay, OVO, Dana, dll).
          </Text>
          
          <View style={styles.qrisContainer}>
            {outlet?.qris_image_url ? (
              <Image 
                source={{ uri: outlet.qris_image_url }} 
                style={styles.qrisImage} 
                resizeMode="contain"
              />
            ) : (
              <View style={styles.qrisPlaceholder}>
                <Text style={styles.placeholderText}>QRIS Belum Tersedia</Text>
              </View>
            )}
          </View>
          
          <Text style={styles.outletName}>{outlet?.outlet_name}</Text>
        </View>

      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.confirmBtn} 
          onPress={handleConfirmPayment}
          disabled={isConfirming}
        >
          {isConfirming ? (
            <ActivityIndicator color={COLORS.surface} />
          ) : (
            <Text style={styles.confirmBtnText}>Saya Sudah Bayar</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerBackBtn: {
    marginRight: 16,
    padding: 8,
  },
  headerBackText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SIZES.lg,
    alignItems: 'center',
  },
  instructionCard: {
    backgroundColor: COLORS.surface,
    padding: SIZES.xl,
    borderRadius: 24,
    alignItems: 'center',
    width: '100%',
    boxShadow: '0px 4px 12px rgba(0,0,0,0.05)',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SIZES.sm,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textLight,
    textAlign: 'center',
    marginBottom: SIZES.xl,
    lineHeight: 20,
  },
  qrisContainer: {
    width: 250,
    height: 250,
    backgroundColor: COLORS.background,
    borderRadius: 16,
    padding: SIZES.sm,
    marginBottom: SIZES.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  qrisImage: {
    width: '100%',
    height: '100%',
  },
  qrisPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    color: COLORS.textLight,
  },
  outletName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  footer: {
    padding: SIZES.lg,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  confirmBtn: {
    backgroundColor: COLORS.primary,
    padding: SIZES.md,
    borderRadius: 12,
    alignItems: 'center',
  },
  confirmBtnText: {
    color: COLORS.surface,
    fontSize: 16,
    fontWeight: 'bold',
  },
});
