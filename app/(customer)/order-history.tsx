import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useOrderHistory } from '../../lib/hooks/useOrder';
import { COLORS, SIZES } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';

export default function OrderHistoryScreen() {
  const router = useRouter();
  const { data: orderHistory, isLoading } = useOrderHistory();

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending_payment': return 'Menunggu Pembayaran';
      case 'paid': return 'Menunggu Konfirmasi';
      case 'processing': return 'Pesanan Diproses';
      case 'on_delivery': return 'Dalam Pengiriman';
      case 'delivered': return 'Selesai';
      case 'cancelled': return 'Dibatalkan';
      default: return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered': return '#4CAF50';
      case 'cancelled': return COLORS.error;
      case 'on_delivery': return COLORS.primary;
      default: return COLORS.textLight;
    }
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyText}>Belum ada riwayat pesanan.</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Riwayat Pesanan' }} />

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={orderHistory}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={renderEmptyState}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.orderCard}
              onPress={() => router.push({ pathname: '/(customer)/order-tracking', params: { orderId: item.id } })}
            >
              <View style={styles.orderHeader}>
                <Text style={styles.orderCode}>{item.order_code}</Text>
                <Text style={styles.orderDate}>{new Date(item.created_at).toLocaleDateString('id-ID')}</Text>
              </View>
              
              <View style={styles.orderBody}>
                <View>
                  <Text style={styles.statusLabel}>Status:</Text>
                  <Text style={[styles.statusValue, { color: getStatusColor(item.status) }]}>{getStatusText(item.status)}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.totalLabel}>Total:</Text>
                  <Text style={styles.totalValue}>Rp {item.total_price.toLocaleString('id-ID')}</Text>
                </View>
              </View>
              
              <View style={styles.orderFooter}>
                <Text style={styles.actionText}>Lihat Detail</Text>
                <Ionicons name="chevron-forward" size={16} color={COLORS.primary} />
              </View>
            </TouchableOpacity>
          )}
        />
      )}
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
  listContainer: {
    padding: SIZES.lg,
    paddingBottom: SIZES.xl * 2,
  },
  emptyState: {
    alignItems: 'center',
    marginTop: SIZES.xl * 2,
  },
  emptyText: {
    color: COLORS.textLight,
    fontSize: 16,
  },
  orderCard: {
    backgroundColor: COLORS.surface,
    padding: SIZES.md,
    borderRadius: 12,
    marginBottom: SIZES.md,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.sm,
    paddingBottom: SIZES.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  orderCode: {
    fontWeight: 'bold',
    fontSize: 14,
    color: COLORS.text,
  },
  orderDate: {
    fontSize: 12,
    color: COLORS.textLight,
  },
  orderBody: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SIZES.sm,
  },
  statusLabel: {
    fontSize: 12,
    color: COLORS.textLight,
  },
  statusValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  totalLabel: {
    fontSize: 12,
    color: COLORS.textLight,
  },
  totalValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SIZES.xs,
  },
  actionText: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: '500',
  }
});
