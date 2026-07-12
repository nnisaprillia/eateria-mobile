import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Image, Platform } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useCart, useUpdateCartQuantity, useRemoveFromCart } from '../../lib/hooks/useCart';
import { COLORS, SIZES } from '../../constants/theme';

export default function CartScreen() {
  const { data: cartItems, isLoading } = useCart();
  const { mutate: updateQuantity } = useUpdateCartQuantity();
  const { mutate: removeFromCart } = useRemoveFromCart();
  const router = useRouter();

  const handleIncrement = (id: string, currentQty: number) => {
    updateQuantity({ cartItemId: id, quantity: currentQty + 1 });
  };

  const blurActiveElement = () => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      (document.activeElement as HTMLElement)?.blur();
    }
  };

  const handleDecrement = (id: string, currentQty: number) => {
    if (currentQty > 1) {
      updateQuantity({ cartItemId: id, quantity: currentQty - 1 });
    } else {
      removeFromCart(id);
    }
  };

  const renderItem = ({ item }: any) => {
    const formattedPrice = new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format((item.menu_items?.price || 0) * item.quantity);

    return (
      <View style={styles.cartItem}>
        {item.menu_items?.image_url ? (
          <Image source={{ uri: item.menu_items.image_url }} style={styles.itemImage} />
        ) : (
          <View style={[styles.itemImage, styles.placeholderImage]} />
        )}
        <View style={styles.itemDetails}>
          <Text style={styles.itemName} numberOfLines={1}>{item.menu_items?.name || 'Menu Tidak Tersedia'}</Text>
          <Text style={styles.itemPrice}>{formattedPrice}</Text>
        </View>
        <View style={styles.qtyContainer}>
          <TouchableOpacity style={styles.qtyBtn} onPress={() => handleDecrement(item.id, item.quantity)}>
            <Text style={styles.qtyBtnText}>-</Text>
          </TouchableOpacity>
          <Text style={styles.qtyText}>{item.quantity}</Text>
          <TouchableOpacity style={styles.qtyBtn} onPress={() => handleIncrement(item.id, item.quantity)}>
            <Text style={styles.qtyBtnText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyTitle}>Keranjang Kosong</Text>
      <Text style={styles.emptySubtitle}>Ayo pilih menu kesukaanmu sekarang!</Text>
      <TouchableOpacity style={styles.browseBtn} onPress={() => {
        blurActiveElement();
        router.back();
      }}>
        <Text style={styles.browseBtnText}>Lihat Menu</Text>
      </TouchableOpacity>
    </View>
  );

  const total = cartItems?.reduce((sum, item) => sum + (item.quantity * (item.menu_items?.price || 0)), 0) || 0;
  const formattedTotal = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(total);

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Keranjang', headerBackTitle: 'Kembali' }} />
      
      {isLoading ? (
        <ActivityIndicator style={styles.loader} size="large" color={COLORS.primary} />
      ) : (
        <>
          <FlatList
            data={cartItems}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={styles.listContainer}
            ListEmptyComponent={renderEmpty}
          />
          
          {cartItems && cartItems.length > 0 && (
            <View style={styles.footer}>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total Pembayaran</Text>
                <Text style={styles.totalValue}>{formattedTotal}</Text>
              </View>
              <TouchableOpacity style={styles.checkoutBtn} onPress={() => {
                blurActiveElement();
                router.push('/(customer)/checkout');
              }}>
                <Text style={styles.checkoutBtnText}>Checkout Sekarang</Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContainer: {
    padding: SIZES.lg,
  },
  cartItem: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    padding: SIZES.sm,
    borderRadius: 16,
    marginBottom: SIZES.md,
    alignItems: 'center',
    boxShadow: '0px 2px 8px rgba(0,0,0,0.04)',
  },
  itemImage: {
    width: 60,
    height: 60,
    borderRadius: 12,
  },
  placeholderImage: {
    backgroundColor: COLORS.border,
  },
  itemDetails: {
    flex: 1,
    marginLeft: SIZES.sm,
  },
  itemName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  itemPrice: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '600',
    marginTop: 4,
  },
  qtyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 20,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    boxShadow: '0px 2px 4px rgba(0,0,0,0.05)',
  },
  qtyBtnText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  qtyText: {
    marginHorizontal: SIZES.sm,
    fontSize: 14,
    fontWeight: 'bold',
  },
  footer: {
    backgroundColor: COLORS.surface,
    padding: SIZES.lg,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SIZES.md,
  },
  totalLabel: {
    fontSize: 16,
    color: COLORS.textLight,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  checkoutBtn: {
    backgroundColor: COLORS.primary,
    padding: SIZES.md,
    borderRadius: 12,
    alignItems: 'center',
  },
  checkoutBtnText: {
    color: COLORS.surface,
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: SIZES.xl * 2,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SIZES.xs,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textLight,
    marginBottom: SIZES.xl,
  },
  browseBtn: {
    paddingHorizontal: SIZES.lg,
    paddingVertical: SIZES.sm,
    backgroundColor: COLORS.primary,
    borderRadius: 20,
  },
  browseBtnText: {
    color: COLORS.surface,
    fontWeight: 'bold',
  },
});
