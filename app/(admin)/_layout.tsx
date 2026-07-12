import { Stack } from 'expo-router';
import { COLORS } from '../../constants/theme';

export default function AdminLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.surface },
        headerTintColor: COLORS.text,
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      <Stack.Screen name="dashboard" options={{ title: 'Dashboard Admin', headerShown: true }} />
      <Stack.Screen name="order-management" options={{ title: 'Kelola Pesanan' }} />
      <Stack.Screen name="category-management" options={{ title: 'Kelola Kategori' }} />
      <Stack.Screen name="menu-management" options={{ title: 'Kelola Menu' }} />
      <Stack.Screen name="outlet-settings" options={{ title: 'Pengaturan Outlet' }} />
    </Stack>
  );
}
