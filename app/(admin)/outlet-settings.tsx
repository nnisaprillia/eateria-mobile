import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator, Image, ScrollView, Alert } from 'react-native';
import { COLORS, SIZES } from '../../constants/theme';
import { useOutletSettings } from '../../lib/hooks/useOutlet';
import { supabase } from '../../lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { useQueryClient } from '@tanstack/react-query';

export default function OutletSettings() {
  const { data: outletData, isLoading } = useOutletSettings();
  const queryClient = useQueryClient();

  const [outletName, setOutletName] = useState('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [qrisImage, setQrisImage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (outletData) {
      setOutletName(outletData.outlet_name || '');
      setAddress(outletData.address || '');
      setLatitude(outletData.latitude?.toString() || '');
      setLongitude(outletData.longitude?.toString() || '');
      setQrisImage(outletData.qris_image_url || null);
    }
  }, [outletData]);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });

    if (!result.canceled) {
      setQrisImage(result.assets[0].uri);
    }
  };

  const uploadImage = async (uri: string) => {
    try {
      const ext = uri.substring(uri.lastIndexOf('.') + 1);
      const fileName = `qris_${Date.now()}.${ext}`;
      const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
      
      const { data, error } = await supabase.storage
        .from('qris')
        .upload(fileName, decode(base64), { contentType: `image/${ext}`, upsert: true });
        
      if (error) throw error;
      return fileName;
    } catch (error) {
      console.error('Error uploading image: ', error);
      return null;
    }
  };

  const decode = (base64: string) => {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      let finalQrisUrl = outletData?.qris_image_url;

      // If it's a local URI, upload
      if (qrisImage && !qrisImage.startsWith('http')) {
        const uploadedPath = await uploadImage(qrisImage);
        if (uploadedPath) finalQrisUrl = uploadedPath;
      }

      const payload = {
        outlet_name: outletName,
        address,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        qris_image_url: finalQrisUrl,
      };

      const { error } = await supabase
        .from('outlet_settings')
        .update(payload)
        .eq('id', outletData?.id);

      if (error) throw error;

      Alert.alert('Sukses', 'Pengaturan outlet berhasil disimpan');
      queryClient.invalidateQueries({ queryKey: ['outlet_settings'] });
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.sectionTitle}>Informasi Outlet</Text>
      
      <Text style={styles.label}>Nama Outlet</Text>
      <TextInput 
        style={styles.input} 
        value={outletName} 
        onChangeText={setOutletName} 
      />

      <Text style={styles.label}>Alamat Lengkap</Text>
      <TextInput 
        style={[styles.input, { height: 80 }]} 
        value={address} 
        onChangeText={setAddress} 
        multiline
      />

      <View style={styles.row}>
        <View style={{ flex: 1, marginRight: SIZES.sm }}>
          <Text style={styles.label}>Latitude</Text>
          <TextInput 
            style={styles.input} 
            value={latitude} 
            onChangeText={setLatitude}
            keyboardType="numeric" 
          />
        </View>
        <View style={{ flex: 1, marginLeft: SIZES.sm }}>
          <Text style={styles.label}>Longitude</Text>
          <TextInput 
            style={styles.input} 
            value={longitude} 
            onChangeText={setLongitude}
            keyboardType="numeric" 
          />
        </View>
      </View>

      <Text style={styles.sectionTitle}>QRIS Pembayaran</Text>
      <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
        {qrisImage ? (
          <Image source={{ uri: qrisImage }} style={styles.previewImage} resizeMode="contain" />
        ) : (
          <>
            <Ionicons name="qr-code-outline" size={40} color={COLORS.textLight} />
            <Text style={styles.imagePickerText}>Upload Gambar QRIS</Text>
          </>
        )}
      </TouchableOpacity>

      <TouchableOpacity 
        style={[styles.saveButton, isSaving && { opacity: 0.7 }]} 
        onPress={handleSave}
        disabled={isSaving}
      >
        {isSaving ? (
          <ActivityIndicator color={COLORS.surface} />
        ) : (
          <Text style={styles.saveButtonText}>Simpan Pengaturan</Text>
        )}
      </TouchableOpacity>
      
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: SIZES.lg,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SIZES.md,
    marginTop: SIZES.sm,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
    marginBottom: 8,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: SIZES.md,
    marginBottom: SIZES.lg,
    color: COLORS.text,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  imagePicker: {
    height: 300,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SIZES.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
  },
  imagePickerText: {
    color: COLORS.textLight,
    marginTop: 8,
  },
  previewImage: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    padding: SIZES.md,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonText: {
    color: COLORS.surface,
    fontWeight: 'bold',
    fontSize: 16,
  },
});
