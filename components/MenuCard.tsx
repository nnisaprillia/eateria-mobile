import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ActivityIndicator } from 'react-native';
import { MenuItem } from '../lib/hooks/useMenu';
import { COLORS, SIZES } from '../constants/theme';
import { useAddToCart } from '../lib/hooks/useCart';

interface MenuCardProps {
  item: MenuItem;
  onPress: () => void;
  onOrderNow: () => void;
}

export default function MenuCard({ item, onPress, onOrderNow }: MenuCardProps) {
  const { mutate: addToCart, isPending } = useAddToCart();

  const handleAddToCart = () => {
    addToCart({ menuItemId: item.id, quantity: 1 });
  };

  const formattedPrice = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(item.price);

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.imageContainer}>
        {item.image_url ? (
          <Image source={{ uri: item.image_url }} style={styles.image} />
        ) : (
          <View style={[styles.image, styles.placeholderImage]}>
            <Text style={styles.placeholderText}>No Image</Text>
          </View>
        )}
      </View>
      <View style={styles.infoContainer}>
        <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.description} numberOfLines={2}>{item.description}</Text>
        <Text style={styles.price}>{formattedPrice}</Text>
        
        <View style={styles.actionRow}>
          <TouchableOpacity 
            style={[styles.button, styles.addBtn]} 
            onPress={handleAddToCart}
            disabled={isPending}
          >
            {isPending ? (
              <ActivityIndicator color={COLORS.primary} size="small" />
            ) : (
              <Text style={styles.addBtnText}>+ Keranjang</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={[styles.button, styles.orderBtn]} onPress={onOrderNow}>
            <Text style={styles.orderBtnText}>Pesan</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    marginBottom: SIZES.md,
    flexDirection: 'row',
    overflow: 'hidden',
    boxShadow: '0px 2px 8px rgba(0,0,0,0.06)',
  },
  imageContainer: {
    width: 110,
    height: 120,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholderImage: {
    backgroundColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    color: COLORS.textLight,
    fontSize: 12,
  },
  infoContainer: {
    flex: 1,
    padding: SIZES.sm,
    justifyContent: 'space-between',
  },
  name: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  description: {
    fontSize: 12,
    color: COLORS.textLight,
    marginTop: 2,
  },
  price: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 4,
  },
  actionRow: {
    flexDirection: 'row',
    marginTop: SIZES.sm,
    gap: SIZES.sm,
  },
  button: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  addBtnText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  orderBtn: {
    backgroundColor: COLORS.primary,
  },
  orderBtnText: {
    color: COLORS.surface,
    fontSize: 12,
    fontWeight: 'bold',
  },
});
