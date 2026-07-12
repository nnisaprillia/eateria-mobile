import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ActivityIndicator, Alert, Platform } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { supabase } from '../../lib/supabase';
import { COLORS, SIZES } from '../../constants/theme';

export default function CameraProofScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const router = useRouter();
  
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [locationCoords, setLocationCoords] = useState<{ latitude: number, longitude: number } | null>(null);

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Izin Ditolak', 'Lokasi dibutuhkan untuk memverifikasi lokasi penerimaan pesanan.');
        return;
      }

      let location = await Location.getCurrentPositionAsync({});
      setLocationCoords({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
    })();
  }, []);

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.message}>Kami membutuhkan izin kamera untuk mengambil bukti pesanan sampai.</Text>
        <TouchableOpacity style={styles.btn} onPress={requestPermission}>
          <Text style={styles.btnText}>Izinkan Kamera</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const takePicture = async () => {
    if (cameraRef.current) {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.5,
        base64: false,
      });
      setPhotoUri(photo?.uri || null);
    }
  };

  const handleRetake = () => {
    setPhotoUri(null);
  };

  const uploadPhoto = async () => {
    if (!photoUri || !locationCoords) {
      Alert.alert('Gagal', 'Foto atau lokasi belum tersedia.');
      return;
    }

    setIsUploading(true);
    try {
      // 1. Upload photo to Supabase Storage (payment-proofs bucket as per blueprint)
      const fileName = `delivery_${orderId}_${Date.now()}.jpg`;
      
      let fileData: any;
      if (Platform.OS === 'web') {
        const response = await fetch(photoUri);
        fileData = await response.blob();
      } else {
        const base64 = await FileSystem.readAsStringAsync(photoUri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        fileData = decode(base64);
      }

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('payment-proofs')
        .upload(fileName, fileData, {
          contentType: 'image/jpeg'
        });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from('payment-proofs')
        .getPublicUrl(fileName);

      const photoUrl = publicUrlData.publicUrl;

      // 2. Insert into delivery_proofs
      const { error: proofError } = await supabase
        .from('delivery_proofs')
        .insert({
          order_id: orderId,
          photo_url: photoUrl,
          latitude: locationCoords.latitude,
          longitude: locationCoords.longitude,
          notes: 'Diterima oleh customer',
        });

      if (proofError) throw proofError;

      // 3. Update order status to delivered
      const { error: updateError } = await supabase
        .from('orders')
        .update({ status: 'delivered' })
        .eq('id', orderId);

      if (updateError) throw updateError;

      Alert.alert('Berhasil', 'Bukti pengiriman berhasil diupload. Pesanan selesai!', [
        { text: 'OK', onPress: () => router.replace('/(customer)/home') }
      ]);
    } catch (error: any) {
      console.error(error);
      Alert.alert('Error', error.message || 'Gagal mengupload bukti pengiriman.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Bukti Pesanan Sampai', headerBackTitle: 'Batal' }} />
      
      {photoUri ? (
        <View style={styles.previewContainer}>
          <Image source={{ uri: photoUri }} style={styles.previewImage} />
          
          <View style={styles.actionRow}>
            <TouchableOpacity style={[styles.actionBtn, styles.retakeBtn]} onPress={handleRetake} disabled={isUploading}>
              <Text style={styles.retakeBtnText}>Foto Ulang</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={[styles.actionBtn, styles.uploadBtn]} onPress={uploadPhoto} disabled={isUploading}>
              {isUploading ? (
                <ActivityIndicator color={COLORS.surface} />
              ) : (
                <Text style={styles.uploadBtnText}>Kirim Bukti</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.cameraContainer}>
          <CameraView 
            ref={cameraRef}
            style={styles.camera} 
            facing="back"
          >
            <View style={styles.cameraOverlay}>
              <View style={styles.locationBadge}>
                {locationCoords ? (
                  <Text style={styles.locationText}>📍 Lokasi didapatkan</Text>
                ) : (
                  <Text style={styles.locationText}>Mencari lokasi...</Text>
                )}
              </View>
              
              <TouchableOpacity style={styles.captureBtn} onPress={takePicture}>
                <View style={styles.captureInnerBtn} />
              </TouchableOpacity>
            </View>
          </CameraView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.xl,
    backgroundColor: COLORS.background,
  },
  message: {
    textAlign: 'center',
    marginBottom: SIZES.lg,
    fontSize: 16,
    color: COLORS.text,
  },
  btn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SIZES.lg,
    paddingVertical: SIZES.sm,
    borderRadius: 8,
  },
  btnText: {
    color: COLORS.surface,
    fontWeight: 'bold',
  },
  cameraContainer: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    flexDirection: 'column',
    justifyContent: 'space-between',
    padding: SIZES.xl,
    paddingBottom: SIZES.xl * 2,
  },
  locationBadge: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'center',
    marginTop: 20,
  },
  locationText: {
    color: 'white',
    fontSize: 12,
  },
  captureBtn: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
  },
  captureInnerBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'white',
  },
  previewContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  previewImage: {
    flex: 1,
    width: '100%',
  },
  actionRow: {
    flexDirection: 'row',
    padding: SIZES.lg,
    backgroundColor: COLORS.surface,
    justifyContent: 'space-between',
  },
  actionBtn: {
    flex: 1,
    padding: SIZES.md,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retakeBtn: {
    backgroundColor: COLORS.border,
    marginRight: SIZES.sm,
  },
  retakeBtnText: {
    color: COLORS.text,
    fontWeight: 'bold',
  },
  uploadBtn: {
    backgroundColor: COLORS.primary,
    marginLeft: SIZES.sm,
  },
  uploadBtnText: {
    color: COLORS.surface,
    fontWeight: 'bold',
  }
});
