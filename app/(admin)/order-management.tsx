import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Modal, Image, LayoutAnimation, Platform, UIManager } from 'react-native';
import { COLORS, SIZES } from '../../constants/theme';
import { useAdminOrders, useUpdateOrderStatus, useConfirmPayment } from '../../lib/hooks/useAdmin';
import { Ionicons } from '@expo/vector-icons';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function OrderManagement() {
  const { data: orders, isLoading } = useAdminOrders();
  const updateStatusMutation = useUpdateOrderStatus();
  const confirmPaymentMutation = useConfirmPayment();

  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending_payment': return COLORS.warning;
      case 'paid': return COLORS.success;
      case 'processing': return COLORS.primary;
      case 'on_delivery': return '#8b5cf6';
      case 'delivered': return COLORS.success;
      case 'cancelled': return COLORS.error;
      default: return COLORS.textLight;
    }
  };

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.card}
      onPress={() => {
        setSelectedOrder(item);
        setModalVisible(true);
      }}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.orderCode}>{item.order_code}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{item.status.replace('_', ' ').toUpperCase()}</Text>
        </View>
      </View>
      <Text style={styles.customerName}>{item.profiles?.full_name}</Text>
      <Text style={styles.orderTotal}>{formatCurrency(item.total_price)}</Text>
      <Text style={styles.dateText}>{new Date(item.created_at).toLocaleString('id-ID')}</Text>
    </TouchableOpacity>
  );

  const handleUpdateStatus = (status: string) => {
    if (selectedOrder) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      updateStatusMutation.mutate({ orderId: selectedOrder.id, status });
      setModalVisible(false);
    }
  };

  const handleConfirmPayment = () => {
    if (selectedOrder) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      confirmPaymentMutation.mutate(selectedOrder.id);
      setModalVisible(false);
    }
  };

  return (
    <View style={styles.container}>
      {isLoading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.emptyText}>Tidak ada pesanan.</Text>}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={10}
        />
      )}

      {/* Detail Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Detail Pesanan</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            {selectedOrder && (
              <View style={styles.modalBody}>
                <Text style={styles.detailLabel}>Kode Pesanan:</Text>
                <Text style={styles.detailValue}>{selectedOrder.order_code}</Text>

                <Text style={styles.detailLabel}>Pelanggan:</Text>
                <Text style={styles.detailValue}>{selectedOrder.profiles?.full_name} ({selectedOrder.profiles?.phone})</Text>

                <Text style={styles.detailLabel}>Alamat Pengiriman:</Text>
                <Text style={styles.detailValue}>{selectedOrder.delivery_address}</Text>

                <Text style={styles.detailLabel}>Total Harga:</Text>
                <Text style={styles.detailValue}>{formatCurrency(selectedOrder.total_price)}</Text>

                <Text style={styles.detailLabel}>Status Saat Ini:</Text>
                <Text style={[styles.detailValue, { color: getStatusColor(selectedOrder.status), fontWeight: 'bold' }]}>
                  {selectedOrder.status.replace('_', ' ').toUpperCase()}
                </Text>

                {selectedOrder.status === 'pending_payment' && (
                  <TouchableOpacity style={[styles.actionButton, { backgroundColor: COLORS.success }]} onPress={handleConfirmPayment}>
                    <Text style={styles.actionButtonText}>Konfirmasi Pembayaran (Tandai Lunas)</Text>
                  </TouchableOpacity>
                )}

                {selectedOrder.status === 'paid' && (
                  <TouchableOpacity style={[styles.actionButton, { backgroundColor: COLORS.primary }]} onPress={() => handleUpdateStatus('processing')}>
                    <Text style={styles.actionButtonText}>Proses Pesanan (Processing)</Text>
                  </TouchableOpacity>
                )}

                {selectedOrder.status === 'processing' && (
                  <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#8b5cf6' }]} onPress={() => handleUpdateStatus('on_delivery')}>
                    <Text style={styles.actionButtonText}>Kirim Pesanan (On Delivery)</Text>
                  </TouchableOpacity>
                )}
                
                {selectedOrder.status === 'on_delivery' && (
                  <TouchableOpacity style={[styles.actionButton, { backgroundColor: COLORS.success }]} onPress={() => handleUpdateStatus('delivered')}>
                    <Text style={styles.actionButtonText}>Selesaikan Pesanan (Delivered)</Text>
                  </TouchableOpacity>
                )}

                {selectedOrder.delivery_proofs?.[0]?.photo_url && (
                  <View style={{ marginTop: SIZES.md }}>
                    <Text style={styles.detailLabel}>Bukti Pengiriman:</Text>
                    <Image 
                      source={{ uri: selectedOrder.delivery_proofs[0].photo_url }} 
                      style={styles.proofImage} 
                      resizeMode="cover"
                    />
                  </View>
                )}
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loader: {
    marginTop: SIZES.xxl,
  },
  list: {
    padding: SIZES.md,
  },
  emptyText: {
    textAlign: 'center',
    color: COLORS.textLight,
    marginTop: SIZES.xl,
  },
  card: {
    backgroundColor: COLORS.surface,
    padding: SIZES.md,
    borderRadius: 12,
    marginBottom: SIZES.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.xs,
  },
  orderCode: {
    fontWeight: 'bold',
    fontSize: 16,
    color: COLORS.text,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: COLORS.surface,
    fontSize: 10,
    fontWeight: 'bold',
  },
  customerName: {
    fontSize: 14,
    color: COLORS.text,
  },
  orderTotal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginTop: SIZES.xs,
  },
  dateText: {
    fontSize: 12,
    color: COLORS.textLight,
    marginTop: SIZES.xs,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: SIZES.lg,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.lg,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  modalBody: {
    paddingBottom: SIZES.xxl,
  },
  detailLabel: {
    fontSize: 12,
    color: COLORS.textLight,
    marginTop: SIZES.sm,
  },
  detailValue: {
    fontSize: 16,
    color: COLORS.text,
    marginBottom: SIZES.xs,
  },
  actionButton: {
    paddingVertical: SIZES.md,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: SIZES.md,
  },
  actionButtonText: {
    color: COLORS.surface,
    fontWeight: 'bold',
    fontSize: 16,
  },
  proofImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginTop: SIZES.xs,
  },
});
