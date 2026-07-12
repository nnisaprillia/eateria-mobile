import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useCart } from '../../lib/hooks/useCart';
import { useCheckout } from '../../lib/hooks/useCheckout';
import { useAuthStore } from '../../lib/store/useAuthStore';
import { COLORS, SIZES } from '../../constants/theme';

export default function CheckoutScreen() {
  const { data: cartItems } = useCart();
  const { profile } = useAuthStore();
  const { mutateAsync: processCheckout, isPending } = useCheckout();
  const router = useRouter();

  // Use profile address if available, else empty string
  const [address, setAddress] = useState(profile?.address || '');

  const total = cartItems?.reduce((sum, item) => sum + (item.quantity * (item.menu_items?.price || 0)), 0) || 0;
  const formattedTotal = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(total);

  const handleCheckout = async () => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      (document.activeElement as HTMLElement)?.blur();
    }

    if (!address.trim()) {
      Alert.alert('Alamat Kosong', 'Harap masukkan alamat pengiriman.');
      return;
    }
    
    if (!cartItems || cartItems.length === 0) return;

    try {
      const orderId = await processCheckout({
        cartItems,
        totalPrice: total,
        deliveryAddress: address,
      });
      // Redirect to payment screen with orderId
      router.replace({ pathname: '/(customer)/payment', params: { orderId } });
    } catch (error: any) {
      Alert.alert('Gagal Membuat Pesanan', error.message);
    }
  };

  if (!cartItems || cartItems.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <Text>Keranjang Anda kosong.</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <Stack.Screen options={{ title: 'Checkout Pesanan' }} />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        {/* Ringkasan Pesanan */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ringkasan Pesanan</Text>
          {cartItems.map(item => (
            <View key={item.id} style={styles.orderItem}>
              <View style={styles.orderItemInfo}>
                <Text style={styles.itemName}>{item.menu_items?.name || 'Menu Tidak Tersedia'}</Text>
                <Text style={styles.itemQty}>{item.quantity}x</Text>
              </View>
              <Text style={styles.itemPrice}>
                {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(item.quantity * (item.menu_items?.price || 0))}
              </Text>
            </View>
          ))}
          <View style={styles.divider} />
          <View style={styles.orderItem}>
            <Text style={styles.totalLabel}>Total Pembayaran</Text>
            <Text style={styles.totalValue}>{formattedTotal}</Text>
          </View>
        </View>

        {/* Alamat Pengiriman */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Alamat Pengiriman</Text>
          <TextInput
            style={styles.textArea}
            placeholder="Masukkan alamat lengkap (Jalan, RT/RW, Patokan)"
            placeholderTextColor={COLORS.textLight}
            multiline
            numberOfLines={4}
            value={address}
            onChangeText={setAddress}
            textAlignVertical="top"
          />
        </View>

      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.confirmBtn} 
          onPress={handleCheckout}
          disabled={isPending}
        >
          {isPending ? (
            <ActivityIndicator color={COLORS.surface} />
          ) : (
            <Text style={styles.confirmBtnText}>Konfirmasi Pesanan</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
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
  scrollContent: {
    padding: SIZES.lg,
  },
  section: {
    backgroundColor: COLORS.surface,
    padding: SIZES.lg,
    borderRadius: 16,
    marginBottom: SIZES.md,
    boxShadow: '0px 2px 8px rgba(0,0,0,0.04)',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SIZES.md,
  },
  orderItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SIZES.sm,
  },
  orderItemInfo: {
    flexDirection: 'row',
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    color: COLORS.text,
    flex: 1,
  },
  itemQty: {
    fontSize: 14,
    color: COLORS.textLight,
    width: 30,
    textAlign: 'right',
    marginRight: SIZES.md,
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SIZES.sm,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  textArea: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: SIZES.md,
    fontSize: 14,
    color: COLORS.text,
    minHeight: 100,
  },
  footer: {
    backgroundColor: COLORS.surface,
    padding: SIZES.lg,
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
