import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useAuthStore } from '../../lib/store/useAuthStore';
import { supabase } from '../../lib/supabase';
import { COLORS, SIZES } from '../../constants/theme';

export default function AdminDashboard() {
  const { profile, signOut } = useAuthStore();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    signOut();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Admin: {profile?.full_name}</Text>
      <Text style={styles.subtitle}>Ringkasan order dan menu akan tampil di sini.</Text>
      
      <TouchableOpacity style={styles.button} onPress={handleLogout}>
        <Text style={styles.buttonText}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: SIZES.lg,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SIZES.sm,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textLight,
    marginBottom: SIZES.xl,
  },
  button: {
    backgroundColor: COLORS.error,
    paddingHorizontal: SIZES.lg,
    paddingVertical: SIZES.md,
    borderRadius: 12,
  },
  buttonText: {
    color: COLORS.surface,
    fontWeight: 'bold',
  },
});
