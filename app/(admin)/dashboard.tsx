import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { useAuthStore } from '../../lib/store/useAuthStore';
import { supabase } from '../../lib/supabase';
import { COLORS, SIZES } from '../../constants/theme';
import { useAdminDashboardStats } from '../../lib/hooks/useAdmin';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function AdminDashboard() {
  const { profile, signOut } = useAuthStore();
  const { data: stats, isLoading, isError } = useAdminDashboardStats();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    signOut();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Halo, {profile?.full_name}</Text>
          <Text style={styles.subtitle}>Ringkasan hari ini</Text>
        </View>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={24} color={COLORS.error} />
        </TouchableOpacity>
      </View>
      
      {isLoading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />
      ) : isError ? (
        <Text style={styles.errorText}>Gagal memuat data dashboard.</Text>
      ) : (
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Ionicons name="receipt-outline" size={32} color={COLORS.primary} />
            <Text style={styles.statValue}>{stats?.ordersToday}</Text>
            <Text style={styles.statLabel}>Pesanan Hari Ini</Text>
          </View>
          
          <View style={styles.statCard}>
            <Ionicons name="time-outline" size={32} color={COLORS.warning} />
            <Text style={styles.statValue}>{stats?.pendingPayments}</Text>
            <Text style={styles.statLabel}>Pending Payment</Text>
          </View>

          <View style={[styles.statCard, styles.statCardFull]}>
            <Ionicons name="cash-outline" size={32} color={COLORS.success} />
            <Text style={styles.statValue}>{formatCurrency(stats?.revenue || 0)}</Text>
            <Text style={styles.statLabel}>Pendapatan Hari Ini</Text>
          </View>
        </View>
      )}

      <Text style={styles.sectionTitle}>Menu Admin</Text>
      <View style={styles.menuContainer}>
        <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/(admin)/order-management')}>
          <View style={[styles.menuIcon, { backgroundColor: '#e0f2fe' }]}>
            <Ionicons name="list-outline" size={24} color="#0284c7" />
          </View>
          <Text style={styles.menuText}>Kelola Pesanan</Text>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textLight} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/(admin)/category-management')}>
          <View style={[styles.menuIcon, { backgroundColor: '#dcfce7' }]}>
            <Ionicons name="folder-outline" size={24} color="#15803d" />
          </View>
          <Text style={styles.menuText}>Kelola Kategori</Text>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textLight} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/(admin)/menu-management')}>
          <View style={[styles.menuIcon, { backgroundColor: '#fef08a' }]}>
            <Ionicons name="restaurant-outline" size={24} color="#ca8a04" />
          </View>
          <Text style={styles.menuText}>Kelola Menu Makanan</Text>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textLight} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/(admin)/outlet-settings')}>
          <View style={[styles.menuIcon, { backgroundColor: '#fce7f3' }]}>
            <Ionicons name="settings-outline" size={24} color="#db2777" />
          </View>
          <Text style={styles.menuText}>Pengaturan Outlet</Text>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textLight} />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: SIZES.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.xl,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textLight,
  },
  logoutButton: {
    padding: SIZES.sm,
  },
  loader: {
    marginVertical: SIZES.xxl,
  },
  errorText: {
    color: COLORS.error,
    textAlign: 'center',
    marginVertical: SIZES.lg,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: SIZES.xl,
  },
  statCard: {
    width: '48%',
    backgroundColor: COLORS.surface,
    padding: SIZES.lg,
    borderRadius: 16,
    marginBottom: SIZES.md,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statCardFull: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'flex-start',
    paddingHorizontal: SIZES.xl,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.text,
    marginVertical: SIZES.xs,
    marginLeft: 8, // for full card layout
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textLight,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SIZES.md,
  },
  menuContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: SIZES.xxl,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SIZES.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SIZES.md,
  },
  menuText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: COLORS.text,
  },
});
