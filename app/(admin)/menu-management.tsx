import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Image, Modal, TextInput, ScrollView, Alert } from 'react-native';
import { COLORS, SIZES } from '../../constants/theme';
import { useMenuItems } from '../../lib/hooks/useMenu';
import { supabase } from '../../lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';

export default function MenuManagement() {
  const { data: menuItems, isLoading, refetch } = useMenuItems();
  
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Note: hardcode category_id for simplicity or fetch categories. 
  // Let's assume we fetch categories or just use the first one if we don't have category selector
  // Real implementation should have category selector.
  const handleOpenModal = (item?: any) => {
    if (item) {
      setEditingItem(item);
      setName(item.name);
      setDescription(item.description || '');
      setPrice(item.price.toString());
      setImage(item.image_url);
    } else {
      setEditingItem(null);
      setName('');
      setDescription('');
      setPrice('');
      setImage(null);
    }
    setModalVisible(true);
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const uploadImage = async (uri: string) => {
    try {
      const ext = uri.substring(uri.lastIndexOf('.') + 1);
      const fileName = `${Date.now()}.${ext}`;
      const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
      
      const { data, error } = await supabase.storage
        .from('menu-images')
        .upload(fileName, decode(base64), { contentType: `image/${ext}` });
        
      if (error) throw error;
      return fileName;
    } catch (error) {
      console.error('Error uploading image: ', error);
      return null;
    }
  };
  
  // Quick base64 decoder for React Native without polyfills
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
    if (!name || !price) {
      Alert.alert('Error', 'Nama dan Harga wajib diisi');
      return;
    }

    setIsSaving(true);
    try {
      let finalImageUrl = editingItem?.image_url;

      // If it's a local URI, we need to upload
      if (image && !image.startsWith('http')) {
        const uploadedPath = await uploadImage(image);
        if (uploadedPath) finalImageUrl = uploadedPath;
      }

      // We need a category. Let's fetch the first one if editingItem is null
      let categoryId = editingItem?.category_id;
      if (!categoryId) {
        const { data: cats } = await supabase.from('categories').select('id').limit(1);
        if (cats && cats.length > 0) categoryId = cats[0].id;
      }

      const payload = {
        name,
        description,
        price: Number(price),
        image_url: finalImageUrl,
        category_id: categoryId,
        is_available: true,
      };

      if (editingItem) {
        const { error } = await supabase.from('menu_items').update(payload).eq('id', editingItem.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('menu_items').insert([payload]);
        if (error) throw error;
      }

      setModalVisible(false);
      refetch();
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    Alert.alert('Konfirmasi', 'Hapus menu ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus', style: 'destructive', onPress: async () => {
          const { error } = await supabase.from('menu_items').delete().eq('id', id);
          if (error) Alert.alert('Error', error.message);
          else refetch();
        }
      }
    ]);
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.card}>
      {item.image_url ? (
        <Image source={{ uri: item.image_url }} style={styles.image} />
      ) : (
        <View style={styles.placeholderImage}>
          <Ionicons name="image-outline" size={24} color={COLORS.textLight} />
        </View>
      )}
      <View style={styles.info}>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.price}>Rp {item.price}</Text>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => handleOpenModal(item)}>
          <Ionicons name="create-outline" size={20} color={COLORS.primary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(item.id)}>
          <Ionicons name="trash-outline" size={20} color={COLORS.error} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Daftar Menu</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => handleOpenModal()}>
          <Ionicons name="add" size={20} color={COLORS.surface} />
          <Text style={styles.addButtonText}>Tambah</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={menuItems}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={10}
        />
      )}

      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingItem ? 'Edit Menu' : 'Tambah Menu'}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
                {image ? (
                  <Image source={{ uri: image }} style={styles.previewImage} />
                ) : (
                  <>
                    <Ionicons name="camera-outline" size={32} color={COLORS.textLight} />
                    <Text style={styles.imagePickerText}>Pilih Foto Menu</Text>
                  </>
                )}
              </TouchableOpacity>

              <Text style={styles.label}>Nama Menu</Text>
              <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Contoh: Nasi Goreng" />

              <Text style={styles.label}>Deskripsi</Text>
              <TextInput 
                style={[styles.input, { height: 80 }]} 
                value={description} 
                onChangeText={setDescription} 
                multiline 
                placeholder="Deskripsi singkat menu" 
              />

              <Text style={styles.label}>Harga (Rp)</Text>
              <TextInput 
                style={styles.input} 
                value={price} 
                onChangeText={setPrice} 
                keyboardType="numeric" 
                placeholder="Contoh: 25000" 
              />

              <TouchableOpacity 
                style={[styles.saveButton, isSaving && { opacity: 0.7 }]} 
                onPress={handleSave} 
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator color={COLORS.surface} />
                ) : (
                  <Text style={styles.saveButtonText}>Simpan</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SIZES.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: SIZES.md,
    paddingVertical: SIZES.sm,
    borderRadius: 8,
  },
  addButtonText: {
    color: COLORS.surface,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  loader: {
    marginTop: SIZES.xxl,
  },
  list: {
    padding: SIZES.md,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    padding: SIZES.sm,
    borderRadius: 12,
    marginBottom: SIZES.md,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  image: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  placeholderImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    marginLeft: SIZES.md,
  },
  name: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  price: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '500',
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
  },
  actionBtn: {
    padding: 8,
    marginLeft: 4,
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
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SIZES.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  modalBody: {
    padding: SIZES.lg,
  },
  imagePicker: {
    height: 150,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SIZES.lg,
    overflow: 'hidden',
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
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
    marginBottom: 8,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: SIZES.md,
    marginBottom: SIZES.lg,
    color: COLORS.text,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    padding: SIZES.md,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: SIZES.xxl,
  },
  saveButtonText: {
    color: COLORS.surface,
    fontWeight: 'bold',
    fontSize: 16,
  },
});
