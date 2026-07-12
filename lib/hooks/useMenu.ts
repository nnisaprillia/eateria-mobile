import { useQuery } from '@tanstack/react-query';
import { supabase } from '../supabase';

export interface Category {
  id: string;
  name: string;
  icon: string | null;
}

export interface MenuItem {
  id: string;
  category_id: string;
  name: string;
  description: string;
  price: number;
  image_url: string | null;
  is_available: boolean;
}

export const useCategories = () => {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data, error } = await supabase.from('categories').select('*').order('name');
      if (error) throw error;
      return data as Category[];
    },
  });
};

export const useMenuItems = (categoryId?: string | null) => {
  return useQuery({
    queryKey: ['menu_items', categoryId],
    queryFn: async () => {
      let query = supabase.from('menu_items').select('*').eq('is_available', true);
      if (categoryId) {
        query = query.eq('category_id', categoryId);
      }
      const { data, error } = await query.order('name');
      if (error) throw error;
      
      // If there's an image_url, resolve the public URL
      const items = data.map((item) => {
        if (item.image_url) {
          if (item.image_url.startsWith('http')) {
            return item;
          }
          const { data: publicUrlData } = supabase.storage
            .from('menu-images')
            .getPublicUrl(item.image_url);
          return { ...item, image_url: publicUrlData.publicUrl };
        }
        return item;
      });

      return items as MenuItem[];
    },
  });
};
