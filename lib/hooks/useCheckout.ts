import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { useAuthStore } from '../store/useAuthStore';
import { CartItem } from './useCart';

interface CheckoutParams {
  cartItems: CartItem[];
  totalPrice: number;
  deliveryAddress: string;
  latitude: number;
  longitude: number;
}

export const useCheckout = () => {
  const { session } = useAuthStore();
  const queryClient = useQueryClient();
  const userId = session?.user.id;

  return useMutation({
    mutationFn: async ({ cartItems, totalPrice, deliveryAddress, latitude, longitude }: CheckoutParams) => {
      if (!userId) throw new Error('Not authenticated');
      if (!cartItems.length) throw new Error('Cart is empty');

      // 1. Generate Order Code
      const date = new Date();
      const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
      const randomStr = Math.random().toString(36).substring(2, 6).toUpperCase();
      const orderCode = `ORD-${dateStr}-${randomStr}`;

      // 2. Insert Order
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .insert({
          order_code: orderCode,
          user_id: userId,
          status: 'pending_payment',
          total_price: totalPrice,
          delivery_address: deliveryAddress,
          delivery_latitude: latitude,
          delivery_longitude: longitude,
        })
        .select('id')
        .single();

      if (orderError) throw orderError;
      const orderId = orderData.id;

      // 3. Insert Order Items
      const orderItemsToInsert = cartItems.map(item => ({
        order_id: orderId,
        menu_item_id: item.menu_item_id,
        item_name: item.menu_items.name,
        item_price: item.menu_items.price,
        quantity: item.quantity,
        subtotal: item.quantity * item.menu_items.price,
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItemsToInsert);

      if (itemsError) throw itemsError;

      // 4. Insert Payment (unpaid)
      const { error: paymentError } = await supabase
        .from('payments')
        .insert({
          order_id: orderId,
          method: 'QRIS',
          amount: totalPrice,
          status: 'unpaid',
        });

      if (paymentError) throw paymentError;

      // 5. Clear Cart
      const { error: clearCartError } = await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', userId);

      if (clearCartError) throw clearCartError;

      return orderId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart', userId] });
      queryClient.invalidateQueries({ queryKey: ['orders', userId] });
    },
  });
};
