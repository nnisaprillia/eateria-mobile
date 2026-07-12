import { useQuery } from '@tanstack/react-query';
import { supabase } from '../supabase';

export interface OutletSettings {
  id: string;
  outlet_name: string;
  address: string;
  latitude: number;
  longitude: number;
  qris_image_url: string;
}

export const useOutletSettings = () => {
  return useQuery({
    queryKey: ['outlet_settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('outlet_settings')
        .select('*')
        .limit(1)
        .single();
      
      if (error) throw error;
      
      // Resolve QRIS public url
      if (data.qris_image_url) {
        if (!data.qris_image_url.startsWith('http')) {
          const { data: publicUrlData } = supabase.storage
            .from('qris')
            .getPublicUrl(data.qris_image_url);
          data.qris_image_url = publicUrlData.publicUrl;
        }
      }
      
      return data as OutletSettings;
    },
  });
};
