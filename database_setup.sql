-- ==========================================
-- 1. FUNGSI BANTUAN UNTUK RLS (ADMIN CHECK)
-- ==========================================
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ==========================================
-- 2. TRIGGER AUTO-INSERT PROFILE
-- ==========================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, role, full_name, phone)
  VALUES (
    new.id, 
    'customer', 
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'phone'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();


-- ==========================================
-- 3. SETUP STORAGE BUCKETS
-- ==========================================
INSERT INTO storage.buckets (id, name, public) VALUES ('menu-images', 'menu-images', true) ON CONFLICT DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('payment-proofs', 'payment-proofs', false) ON CONFLICT DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('qris', 'qris', true) ON CONFLICT DO NOTHING;


-- ==========================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ==========================================

-- Tabel: profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public profiles are viewable by admin" ON profiles FOR SELECT USING ( is_admin() );
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING ( auth.uid() = id );
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING ( auth.uid() = id );

-- Tabel: cart_items
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own cart" ON cart_items FOR ALL USING ( auth.uid() = user_id );

-- Tabel: orders
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers can manage own orders" ON orders FOR ALL USING ( auth.uid() = user_id );
CREATE POLICY "Admins can manage all orders" ON orders FOR ALL USING ( is_admin() );

-- Tabel: order_items
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers can manage own order_items" ON order_items FOR ALL USING (
  EXISTS (SELECT 1 FROM orders WHERE orders.id = order_items.order_id AND orders.user_id = auth.uid())
);
CREATE POLICY "Admins can manage all order_items" ON order_items FOR ALL USING ( is_admin() );

-- Tabel: payments
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers can manage own payments" ON payments FOR ALL USING (
  EXISTS (SELECT 1 FROM orders WHERE orders.id = payments.order_id AND orders.user_id = auth.uid())
);
CREATE POLICY "Admins can manage all payments" ON payments FOR ALL USING ( is_admin() );

-- Tabel: delivery_proofs
ALTER TABLE delivery_proofs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers can manage own delivery_proofs" ON delivery_proofs FOR ALL USING (
  EXISTS (SELECT 1 FROM orders WHERE orders.id = delivery_proofs.order_id AND orders.user_id = auth.uid())
);
CREATE POLICY "Admins can manage all delivery_proofs" ON delivery_proofs FOR ALL USING ( is_admin() );

-- Tabel: menu_items, categories, outlet_settings
ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view menu_items" ON menu_items FOR SELECT USING ( true );
CREATE POLICY "Admins can manage menu_items" ON menu_items FOR ALL USING ( is_admin() );

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view categories" ON categories FOR SELECT USING ( true );
CREATE POLICY "Admins can manage categories" ON categories FOR ALL USING ( is_admin() );

ALTER TABLE outlet_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view outlet_settings" ON outlet_settings FOR SELECT USING ( true );
CREATE POLICY "Admins can manage outlet_settings" ON outlet_settings FOR ALL USING ( is_admin() );


-- ==========================================
-- 5. SEED DATA AWAL (TESTING)
-- ==========================================
-- (Pastikan Anda sudah punya kolom yang sesuai di tabel Anda)
INSERT INTO outlet_settings (id, outlet_name, address, latitude, longitude, qris_image_url) 
VALUES (
  gen_random_uuid(), 
  'Romaveza House', 
  'Jl. Contoh Alamat No 123', 
  -6.4331392, 
  106.7775768, 
  'qris/sample-qris.jpg'
) 
ON CONFLICT DO NOTHING;

-- Seed Categories
WITH inserted_cats AS (
  INSERT INTO categories (id, name, icon) VALUES 
  (gen_random_uuid(), 'Makanan', 'fast-food'),
  (gen_random_uuid(), 'Minuman', 'beer')
  RETURNING id, name
)
-- Seed Menu Items using the inserted category ids
INSERT INTO menu_items (id, category_id, name, description, price, is_available)
SELECT 
  gen_random_uuid(),
  id,
  CASE WHEN name = 'Makanan' THEN 'Nasi Goreng Spesial' ELSE 'Es Teh Manis' END,
  CASE WHEN name = 'Makanan' THEN 'Nasi goreng lezat dengan telur' ELSE 'Es teh manis segar' END,
  CASE WHEN name = 'Makanan' THEN 25000 ELSE 5000 END,
  true
FROM inserted_cats;
