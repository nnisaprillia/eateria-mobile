import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, SafeAreaView, ScrollView, LayoutAnimation, Platform, UIManager } from 'react-native';
import { useAuthStore } from '../../lib/store/useAuthStore';
import { supabase } from '../../lib/supabase';
import { COLORS, SIZES } from '../../constants/theme';
import { useCategories, useMenuItems, MenuItem } from '../../lib/hooks/useMenu';
import { useAddToCart } from '../../lib/hooks/useCart';
import MenuCard from '../../components/MenuCard';
import StickyCartButton from '../../components/StickyCartButton';
import MenuDetailModal from '../../components/MenuDetailModal';
import { useRouter } from 'expo-router';
import { useActiveOrders } from '../../lib/hooks/useOrder';
import { Ionicons } from '@expo/vector-icons';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function CustomerHome() {
  const { profile } = useAuthStore();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedMenuItem, setSelectedMenuItem] = useState<MenuItem | null>(null);
  const router = useRouter();

  const { data: categories, isLoading: loadingCats } = useCategories();
  const { data: menuItems, isLoading: loadingMenu } = useMenuItems(selectedCategory);
  const { mutateAsync: addToCart } = useAddToCart();
  const { data: activeOrders } = useActiveOrders();

  const handleOrderNow = async (menuItemId: string) => {
    await addToCart({ menuItemId, quantity: 1 });
    router.push('/(customer)/cart');
  };

  const handleSelectCategory = (catId: string | null) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSelectedCategory(catId);
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <View>
        <Text style={styles.greeting}>Halo, {profile?.full_name?.split(' ')[0]} 👋</Text>
        <Text style={styles.subtitle}>Mau makan apa hari ini?</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TouchableOpacity onPress={() => router.push('/(customer)/order-history')} style={{ marginRight: SIZES.md }} accessibilityLabel="Riwayat Pesanan">
          <Ionicons name="receipt-outline" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push('/(customer)/profile')} accessibilityLabel="Profil">
          <Ionicons name="person-circle-outline" size={28} color={COLORS.primary} />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderCategories = () => {
    if (loadingCats) return <ActivityIndicator style={styles.loader} color={COLORS.primary} />;
    
    return (
      <View style={{ flexGrow: 0, flexShrink: 0, height: 60 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryContainer}>
          <TouchableOpacity 
            style={[styles.categoryChip, !selectedCategory && styles.categoryChipActive]}
            onPress={() => handleSelectCategory(null)}
          >
            <Text style={[styles.categoryText, !selectedCategory && styles.categoryTextActive]}>Semua</Text>
          </TouchableOpacity>
          {categories?.map((cat) => (
            <TouchableOpacity 
              key={cat.id} 
              style={[styles.categoryChip, selectedCategory === cat.id && styles.categoryChipActive]}
              onPress={() => handleSelectCategory(cat.id)}
            >
              <Text style={[styles.categoryText, selectedCategory === cat.id && styles.categoryTextActive]}>
                {cat.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyText}>Tidak ada menu yang tersedia saat ini.</Text>
    </View>
  );

  const renderActiveOrderBanner = () => {
    if (!activeOrders || activeOrders.length === 0) return null;
    return (
      <TouchableOpacity 
        style={styles.activeOrderBanner}
        onPress={() => router.push('/(customer)/order-history')}
      >
        <View style={styles.activeOrderBannerLeft}>
          <Ionicons name="bicycle-outline" size={24} color={COLORS.surface} />
          <View style={styles.activeOrderTextContainer}>
            <Text style={styles.activeOrderTitle}>{activeOrders.length} Pesanan Aktif</Text>
            <Text style={styles.activeOrderDesc}>Tekan untuk melihat pesanan Anda</Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color={COLORS.surface} />
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {renderHeader()}
      {renderActiveOrderBanner()}
      <View style={styles.content}>
        {renderCategories()}
        
        {loadingMenu ? (
          <ActivityIndicator style={styles.loader} color={COLORS.primary} size="large" />
        ) : (
          <FlatList
            data={menuItems}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <MenuCard 
                item={item} 
                onPress={() => setSelectedMenuItem(item)} 
                onOrderNow={() => handleOrderNow(item.id)}
              />
            )}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={renderEmptyState}
            initialNumToRender={5}
            maxToRenderPerBatch={5}
            windowSize={5}
          />
        )}
      </View>
      <StickyCartButton />

      <MenuDetailModal
        item={selectedMenuItem}
        visible={!!selectedMenuItem}
        onClose={() => setSelectedMenuItem(null)}
        onAddToCart={() => {
          if (selectedMenuItem) addToCart({ menuItemId: selectedMenuItem.id, quantity: 1 });
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SIZES.lg,
    paddingTop: SIZES.lg,
    paddingBottom: SIZES.md,
  },
  greeting: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textLight,
    marginTop: 2,
  },
  logoutText: {
    color: COLORS.error,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  categoryContainer: {
    paddingHorizontal: SIZES.lg,
    paddingBottom: SIZES.md,
    gap: SIZES.sm,
  },
  categoryChip: {
    paddingHorizontal: 16,
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: SIZES.sm,
  },
  categoryChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryText: {
    color: COLORS.text,
    fontWeight: '500',
  },
  categoryTextActive: {
    color: COLORS.surface,
  },
  listContent: {
    paddingHorizontal: SIZES.lg,
    paddingBottom: 100, // Space for sticky button
  },
  loader: {
    marginTop: SIZES.xl,
  },
  emptyState: {
    alignItems: 'center',
    marginTop: SIZES.xl * 2,
  },
  emptyText: {
    color: COLORS.textLight,
    fontSize: 16,
  },
  activeOrderBanner: {
    backgroundColor: COLORS.primary,
    marginHorizontal: SIZES.lg,
    marginBottom: SIZES.md,
    borderRadius: 12,
    padding: SIZES.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  activeOrderBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  activeOrderTextContainer: {
    marginLeft: SIZES.sm,
  },
  activeOrderTitle: {
    color: COLORS.surface,
    fontWeight: 'bold',
    fontSize: 16,
  },
  activeOrderDesc: {
    color: COLORS.surface,
    fontSize: 12,
    opacity: 0.9,
  }
});
