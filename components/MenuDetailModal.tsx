import React from 'react';
import { View, Text, StyleSheet, Modal, Image, TouchableOpacity, SafeAreaView } from 'react-native';
import { MenuItem } from '../lib/hooks/useMenu';
import { COLORS, SIZES } from '../constants/theme';

interface MenuDetailModalProps {
  item: MenuItem | null;
  visible: boolean;
  onClose: () => void;
  onAddToCart: () => void;
}

export default function MenuDetailModal({ item, visible, onClose, onAddToCart }: MenuDetailModalProps) {
  if (!item) return null;

  const formattedPrice = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(item.price);

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeText}>Tutup ✕</Text>
          </TouchableOpacity>
          
          {item.image_url ? (
            <Image source={{ uri: item.image_url }} style={styles.image} resizeMode="cover" />
          ) : (
            <View style={[styles.image, styles.placeholder]}>
              <Text style={styles.placeholderText}>No Image</Text>
            </View>
          )}
          
          <View style={styles.content}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.price}>{formattedPrice}</Text>
            <Text style={styles.description}>{item.description}</Text>
          </View>
          
          <View style={styles.footer}>
            <TouchableOpacity 
              style={styles.addBtn} 
              onPress={() => {
                onAddToCart();
                onClose();
              }}
            >
              <Text style={styles.addBtnText}>+ Tambah ke Keranjang</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    minHeight: '60%',
    overflow: 'hidden',
  },
  closeButton: {
    position: 'absolute',
    top: SIZES.md,
    right: SIZES.md,
    zIndex: 10,
    backgroundColor: 'rgba(255,255,255,0.8)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  closeText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  image: {
    width: '100%',
    height: 250,
  },
  placeholder: {
    backgroundColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    color: COLORS.textLight,
  },
  content: {
    padding: SIZES.lg,
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SIZES.xs,
  },
  price: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SIZES.md,
  },
  description: {
    fontSize: 16,
    color: COLORS.textLight,
    lineHeight: 24,
  },
  footer: {
    padding: SIZES.lg,
    paddingBottom: SIZES.xl,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    marginTop: 'auto',
  },
  addBtn: {
    backgroundColor: COLORS.primary,
    padding: SIZES.md,
    borderRadius: 12,
    alignItems: 'center',
  },
  addBtnText: {
    color: COLORS.surface,
    fontSize: 16,
    fontWeight: 'bold',
  },
});
