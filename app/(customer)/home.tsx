import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, SafeAreaView, ScrollView } from 'react-native';
import { useAuthStore } from '../../lib/store/useAuthStore';
import { supabase } from '../../lib/supabase';
import { COLORS, SIZES } from '../../constants/theme';
import { useCategories, useMenuItems, MenuItem } from '../../lib/hooks/useMenu';
import { useAddToCart } from '../../lib/hooks/useCart';
import MenuCard from '../../components/MenuCard';
import StickyCartButton from '../../components/StickyCartButton';
import MenuDetailModal from '../../components/MenuDetailModal';
import { useRouter } from 'expo-router';

export default function CustomerHome() {
  const { profile, signOut } = useAuthStore();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedMenuItem, setSelectedMenuItem] = useState<MenuItem | null>(null);
  const router = useRouter();

  const { data: categories, isLoading: loadingCats } = useCategories();
  const { data: menuItems, isLoading: loadingMenu } = useMenuItems(selectedCategory);
  const { mutateAsync: addToCart } = useAddToCart();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    signOut();
  };

  const handleOrderNow = async (menuItemId: string) => {
    await addToCart({ menuItemId, quantity: 1 });
    router.push('/(customer)/cart');
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <View>
        <Text style={styles.greeting}>Halo, {profile?.full_name?.split(' ')[0]} 👋</Text>
        <Text style={styles.subtitle}>Mau makan apa hari ini?</Text>
      </View>
      <TouchableOpacity onPress={handleLogout}>
        <Text style={styles.logoutText}>Keluar</Text>
      </TouchableOpacity>
    </View>
  );

  const renderCategories = () => {
    if (loadingCats) return <ActivityIndicator style={styles.loader} color={COLORS.primary} />;
    
    return (
      <View style={{ flexGrow: 0, flexShrink: 0, height: 60 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryContainer}>
          <TouchableOpacity 
            style={[styles.categoryChip, !selectedCategory && styles.categoryChipActive]}
            onPress={() => setSelectedCategory(null)}
          >
            <Text style={[styles.categoryText, !selectedCategory && styles.categoryTextActive]}>Semua</Text>
          </TouchableOpacity>
          {categories?.map((cat) => (
            <TouchableOpacity 
              key={cat.id} 
              style={[styles.categoryChip, selectedCategory === cat.id && styles.categoryChipActive]}
              onPress={() => setSelectedCategory(cat.id)}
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

  return (
    <SafeAreaView style={styles.container}>
      {renderHeader()}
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
  }
});
