import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useOutletSettings } from '../../lib/hooks/useOutlet';
import { supabase } from '../../lib/supabase';
import { COLORS, SIZES } from '../../constants/theme';

export default function PaymentScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const router = useRouter();
  const { data: outlet, isLoading: loadingOutlet } = useOutletSettings();
  const [isConfirming, setIsConfirming] = useState(false);

  const handleConfirmPayment = async () => {
    setIsConfirming(true);
    // Since payment verification is manual by admin via checking mutation,
    // we just notify the user that we are waiting for admin to verify.
    // Optionally we could update a 'payment_proof' or state.
    
    Alert.alert(
      'Menunggu Verifikasi',
      'Pesanan Anda sedang diproses. Admin akan memverifikasi pembayaran Anda segera.',
      [
        { 
          text: 'OK', 
          onPress: () => {
            // In a real app we might redirect to Order History
            router.replace('/(customer)/home');
          } 
        }
      ]
    );
    setIsConfirming(false);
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
      <Stack.Screen options={{ title: 'Pembayaran QRIS', headerBackVisible: false }} />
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
        
        <TouchableOpacity 
          style={styles.cancelBtn} 
          onPress={() => router.replace('/(customer)/home')}
        >
          <Text style={styles.cancelBtnText}>Nanti Saja</Text>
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
    marginBottom: SIZES.md,
  },
  confirmBtnText: {
    color: COLORS.surface,
    fontSize: 16,
    fontWeight: 'bold',
  },
  cancelBtn: {
    padding: SIZES.md,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: COLORS.textLight,
    fontSize: 16,
    fontWeight: '600',
  },
});
