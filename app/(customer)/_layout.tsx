import { Stack } from 'expo-router';

export default function CustomerLayout() {
  return (
    <Stack>
      <Stack.Screen name="home" options={{ title: 'Menu Makanan', headerShown: true }} />
    </Stack>
  );
}
