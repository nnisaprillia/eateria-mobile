import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useCart } from '../lib/hooks/useCart';
import { COLORS, SIZES } from '../constants/theme';

export default function StickyCartButton() {
  const { data: cartItems } = useCart();
  const router = useRouter();

  if (!cartItems || cartItems.length === 0) return null;

  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cartItems.reduce((sum, item) => sum + (item.quantity * item.menu_items.price), 0);

  const formattedPrice = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(totalPrice);

  return (
    <View style={styles.container}>
      <TouchableOpacity 
        style={styles.button} 
        activeOpacity={0.9}
        onPress={() => router.push('/(customer)/cart')}
      >
        <View style={styles.leftInfo}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{totalItems}</Text>
          </View>
          <Text style={styles.totalText}>{formattedPrice}</Text>
        </View>
        <Text style={styles.checkoutText}>Keranjang ➔</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: SIZES.lg,
    left: SIZES.lg,
    right: SIZES.lg,
  },
  button: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SIZES.md,
    boxShadow: '0px 8px 16px rgba(230, 81, 0, 0.3)',
  },
  leftInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    marginRight: SIZES.sm,
  },
  badgeText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: 'bold',
  },
  totalText: {
    color: COLORS.surface,
    fontSize: 16,
    fontWeight: 'bold',
  },
  checkoutText: {
    color: COLORS.surface,
    fontSize: 14,
    fontWeight: 'bold',
  },
});
