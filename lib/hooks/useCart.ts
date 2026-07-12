import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { useAuthStore } from '../store/useAuthStore';
import { MenuItem } from './useMenu';

export interface CartItem {
  id: string;
  user_id: string;
  menu_item_id: string;
  quantity: number;
  menu_items: MenuItem; // joined data
}

export const useCart = () => {
  const { session } = useAuthStore();
  const userId = session?.user.id;

  return useQuery({
    queryKey: ['cart', userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from('cart_items')
        .select(`
          id, 
          user_id, 
          menu_item_id, 
          quantity,
          menu_items (*)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      // Resolve images
      return data.map((item: any) => {
        if (item.menu_items?.image_url && !item.menu_items.image_url.startsWith('http')) {
          const { data: publicUrlData } = supabase.storage
            .from('menu-images')
            .getPublicUrl(item.menu_items.image_url);
          item.menu_items.image_url = publicUrlData.publicUrl;
        }
        return item as CartItem;
      });
    },
    enabled: !!userId,
  });
};

export const useAddToCart = () => {
  const queryClient = useQueryClient();
  const { session } = useAuthStore();
  const userId = session?.user.id;

  return useMutation({
    mutationFn: async ({ menuItemId, quantity = 1 }: { menuItemId: string, quantity?: number }) => {
      if (!userId) throw new Error('Not authenticated');

      // Check if item exists in cart
      const { data: existing } = await supabase
        .from('cart_items')
        .select('*')
        .eq('user_id', userId)
        .eq('menu_item_id', menuItemId)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from('cart_items')
          .update({ quantity: existing.quantity + quantity })
          .eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('cart_items')
          .insert({ user_id: userId, menu_item_id: menuItemId, quantity });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart', userId] });
    },
  });
};

export const useUpdateCartQuantity = () => {
  const queryClient = useQueryClient();
  const { session } = useAuthStore();
  const userId = session?.user.id;

  return useMutation({
    mutationFn: async ({ cartItemId, quantity }: { cartItemId: string, quantity: number }) => {
      if (quantity <= 0) {
        const { error } = await supabase.from('cart_items').delete().eq('id', cartItemId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('cart_items').update({ quantity }).eq('id', cartItemId);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart', userId] });
    },
  });
};

export const useRemoveFromCart = () => {
  const queryClient = useQueryClient();
  const { session } = useAuthStore();
  const userId = session?.user.id;

  return useMutation({
    mutationFn: async (cartItemId: string) => {
      const { error } = await supabase.from('cart_items').delete().eq('id', cartItemId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart', userId] });
    },
  });
};
