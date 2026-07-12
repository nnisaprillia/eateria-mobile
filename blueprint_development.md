# 📱 Blueprint Development — Aplikasi Food Ordering
### React Native (Expo) + Supabase

> Dokumen ini adalah panduan teknis pengembangan aplikasi mulai dari database, arsitektur, hingga fase-fase development. Gunakan checkbox di setiap fase untuk menandai progress.

---

## 1. Ringkasan Proyek

Aplikasi mobile food ordering dengan 2 role:
- **Admin** — mengelola menu, pesanan, dan monitoring transaksi.
- **Customer** — melihat katalog, memesan, membayar via QRIS, tracking pesanan, dan upload bukti pesanan sudah sampai.

**Outlet Reference Location** (dari link yang diberikan):
- Nama: *Romaveza House*
- Latitude: `-6.4331392`
- Longitude: `106.7775768`

---

## 2. Tech Stack

| Layer | Teknologi |
|---|---|
| Mobile Framework | React Native (Expo — Managed Workflow / Dev Client) |
| Navigation | Expo Router / React Navigation |
| Backend & Auth | Supabase (Postgres, Auth, Storage, Realtime) |
| State Management | Zustand / React Query (TanStack Query) |
| Maps | `react-native-maps` + Google Maps API (Directions API untuk jarak & estimasi) |
| Kamera | `expo-camera` / `expo-image-picker` |
| Lokasi | `expo-location` |
| Storage Gambar | Supabase Storage (bucket: `menu-images`, `payment-proofs`, `qris`) |
| Form Handling | React Hook Form + Zod |
| Styling | NativeWind (Tailwind for RN) atau StyleSheet + design tokens |

**Paket penting yang perlu diinstall:**
```
expo install expo-camera expo-location expo-image-picker
npm install @supabase/supabase-js react-native-maps zustand @tanstack/react-query react-hook-form zod
```

---

## 3. Skema Database (Supabase / PostgreSQL)

### 3.1 Daftar Tabel

#### 🔹 `profiles`
Ekstensi dari `auth.users` bawaan Supabase (relasi 1-1).
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid (PK, FK → auth.users.id) | |
| role | enum(`admin`,`customer`) | default `customer` |
| full_name | text | |
| phone | text | |
| address | text | alamat default, dipakai saat checkout |
| latitude | float8 | koordinat alamat default customer |
| longitude | float8 | koordinat alamat default customer |
| avatar_url | text | nullable |
| created_at | timestamptz | default now() |

#### 🔹 `categories`
| Kolom | Tipe |
|---|---|
| id | uuid (PK) |
| name | text |
| icon | text (nullable) |
| created_at | timestamptz |

#### 🔹 `menu_items`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid (PK) | |
| category_id | uuid (FK → categories.id) | |
| name | text | |
| description | text | |
| price | numeric | |
| image_url | text | Supabase Storage |
| is_available | boolean | default true |
| created_at / updated_at | timestamptz | |

#### 🔹 `cart_items`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid (PK) | |
| user_id | uuid (FK → profiles.id) | |
| menu_item_id | uuid (FK → menu_items.id) | |
| quantity | int | |
| created_at / updated_at | timestamptz | |
| — | UNIQUE(user_id, menu_item_id) | 1 item hanya 1 baris per user |

#### 🔹 `orders`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid (PK) | |
| order_code | text (unique) | Kode transaksi, cth: `ORD-20260712-XXXX` |
| user_id | uuid (FK → profiles.id) | |
| status | enum(`pending_payment`,`paid`,`processing`,`on_delivery`,`delivered`,`cancelled`) | |
| total_price | numeric | |
| delivery_address | text | snapshot alamat saat order dibuat |
| delivery_latitude | float8 | |
| delivery_longitude | float8 | |
| created_at / updated_at | timestamptz | |

#### 🔹 `order_items`
Snapshot item saat transaksi (harga tidak berubah walau harga menu berubah di kemudian hari).
| Kolom | Tipe |
|---|---|
| id | uuid (PK) |
| order_id | uuid (FK → orders.id) |
| menu_item_id | uuid (FK → menu_items.id) |
| item_name | text |
| item_price | numeric |
| quantity | int |
| subtotal | numeric |

#### 🔹 `payments`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid (PK) | |
| order_id | uuid (FK → orders.id, unique) | 1-1 dengan orders |
| method | text | default `QRIS` |
| amount | numeric | |
| status | enum(`unpaid`,`paid`,`expired`) | |
| qris_image_url | text | gambar QRIS statis |
| paid_at | timestamptz | nullable, diisi admin saat konfirmasi manual |
| created_at | timestamptz | |

#### 🔹 `delivery_proofs`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid (PK) | |
| order_id | uuid (FK → orders.id, unique) | |
| photo_url | text | hasil kamera |
| latitude | float8 | lokasi saat foto diambil |
| longitude | float8 | |
| notes | text | nullable |
| created_at | timestamptz | |

#### 🔹 `outlet_settings`
Tabel konfigurasi single-row untuk data outlet (lokasi, QRIS default).
| Kolom | Tipe |
|---|---|
| id | uuid (PK) |
| outlet_name | text |
| address | text |
| latitude | float8 |
| longitude | float8 |
| qris_image_url | text |

---

### 3.2 Relasi Antar Tabel (ERD Ringkas)

```
auth.users (Supabase Auth)
   │ 1:1
   ▼
profiles ──────────────┐
   │ 1:N                │ 1:N
   ▼                    ▼
cart_items          orders ─────────────┐
   │ N:1                │ 1:N            │ 1:1        │ 1:1
   ▼                    ▼                ▼             ▼
menu_items ◄─────── order_items      payments   delivery_proofs
   │ N:1
   ▼
categories

outlet_settings (berdiri sendiri, dibaca semua role)
```

**Penjelasan relasi:**
- `profiles` 1—N `orders` : satu customer bisa punya banyak pesanan.
- `profiles` 1—N `cart_items` : satu customer punya banyak item di keranjang.
- `categories` 1—N `menu_items` : satu kategori punya banyak menu.
- `menu_items` 1—N `cart_items` & `order_items` : satu menu bisa muncul di banyak cart/order.
- `orders` 1—N `order_items` : satu order berisi banyak item (snapshot).
- `orders` 1—1 `payments` : satu order punya satu data pembayaran.
- `orders` 1—1 `delivery_proofs` : satu order punya satu bukti pengiriman (foto).

### 3.3 Row Level Security (RLS) — wajib diaktifkan
- `profiles`: user hanya bisa read/update baris miliknya sendiri; admin bisa read semua.
- `cart_items`: user hanya bisa CRUD cart miliknya sendiri.
- `orders` & `order_items` & `payments` & `delivery_proofs`: customer hanya bisa read/insert milik dirinya; admin bisa read/update semua (update status, konfirmasi bayar).
- `menu_items`, `categories`, `outlet_settings`: read untuk semua role terautentikasi, write hanya admin.

---

## 4. Struktur Folder (Expo App)

```
app/
 ├─ (auth)/
 │   ├─ login.tsx
 │   └─ register.tsx
 ├─ (customer)/
 │   ├─ home.tsx              # Katalog Makanan
 │   ├─ cart.tsx
 │   ├─ checkout.tsx
 │   ├─ payment.tsx
 │   ├─ order-history.tsx
 │   ├─ order-tracking.tsx    # Maps tracking
 │   ├─ camera-proof.tsx
 │   └─ profile.tsx
 ├─ (admin)/
 │   ├─ dashboard.tsx
 │   ├─ menu-management.tsx
 │   ├─ order-management.tsx
 │   └─ profile.tsx
 ├─ _layout.tsx
components/
 ├─ MenuCard.tsx
 ├─ CartItem.tsx
 ├─ StickyCartButton.tsx
 ├─ OrderStatusBadge.tsx
 └─ ...
lib/
 ├─ supabase.ts
 ├─ store/ (zustand)
 └─ hooks/ (react-query hooks)
constants/
 └─ theme.ts (colors, typography)
```

---

## 5. Fase Pengembangan

### 📌 Fase 0 — Persiapan & Setup Proyek
- [x] Setup project Expo (TypeScript template)
- [x] Setup Supabase project (buat organization & project)
- [x] Install & konfigurasi dependencies utama (navigation, supabase-js, dsb)
- [x] Setup environment variables (`.env` — SUPABASE_URL, SUPABASE_ANON_KEY, GOOGLE_MAPS_API_KEY)
- [x] Setup struktur folder project
- [x] Definisikan design tokens (warna, typography, spacing) sesuai UI/UX guideline
- [x] Setup ESLint + Prettier

### 📌 Fase 1 — Database & Backend Setup (Supabase)
- [x] Buat semua tabel sesuai skema di atas (`profiles`, `categories`, `menu_items`, `cart_items`, `orders`, `order_items`, `payments`, `delivery_proofs`, `outlet_settings`)
- [x] Buat enum types (`role`, `order_status`, `payment_status`)
- [x] Buat trigger: auto-insert `profiles` saat user baru register di `auth.users`
- [x] Setup Supabase Storage buckets (`menu-images`, `payment-proofs`, `qris`)
- [x] Aktifkan & konfigurasi Row Level Security (RLS) untuk semua tabel
- [x] Insert data awal `outlet_settings` (lokasi Romaveza House + gambar QRIS)
- [x] Insert seed data kategori & menu untuk testing

### 📌 Fase 2 — Autentikasi & Role Management
- [x] Halaman **Login** (email/password via Supabase Auth)
- [x] Halaman **Registrasi** (khusus customer) — termasuk input alamat default
- [x] Logic auto-redirect berdasarkan role (admin → dashboard admin, customer → katalog)
- [x] Session persistence (auto-login jika token masih valid)
- [x] Validasi form (React Hook Form + Zod)
- [x] Halaman lupa password (opsional)

### 📌 Fase 3 — Customer: Katalog Makanan & Cart
- [x] Tampilkan list kategori
- [x] Tampilkan list menu (card-based, dengan gambar, harga, deskripsi singkat)
- [x] Modal/detail menu saat item di-tap
- [x] Tombol **Add to Cart** (tanpa redirect, cukup update badge cart)
- [x] Tombol **Pesan Langsung** (add to cart + redirect otomatis ke checkout)
- [x] Sticky cart button menampilkan jumlah item & total sementara
- [x] Halaman Cart — update quantity, hapus item
- [x] Empty state untuk cart kosong & menu kosong
- [x] Loading state & skeleton saat fetch data

### 📌 Fase 4 — Checkout & Payment (QRIS)
- [x] Halaman Checkout: detail pesanan per item, harga per-item, harga total
- [x] Menampilkan alamat pengiriman default (dari data registrasi, bisa diedit sementara)
- [x] Generate kode transaksi unik (`order_code`)
- [x] Simpan order + order_items ke Supabase saat checkout dikonfirmasi
- [x] Halaman Payment: tampilkan gambar QRIS statis dari `outlet_settings`
- [x] Tombol "Saya sudah bayar" → update status payment (menunggu konfirmasi admin) atau upload bukti transfer (opsional)
- [x] Status order berubah otomatis: `pending_payment` → `paid` (setelah dikonfirmasi admin)

### 📌 Fase 5 — Fitur Kamera & Maps
- [x] Integrasi `expo-camera` untuk ambil foto bukti pesanan sampai (wajib sebelum status "delivered")
- [x] Upload foto ke Supabase Storage bucket `payment-proofs`
- [x] Simpan data ke tabel `delivery_proofs`
- [x] Integrasi `expo-location` untuk ambil koordinat customer
- [x] Integrasi `react-native-maps` menampilkan titik outlet & titik tujuan
- [x] Gambar garis rute (polyline) antara outlet → alamat customer (Directions API)
- [x] Hitung & tampilkan jarak (km) dan estimasi waktu sampai
- [x] Set lokasi outlet default sesuai koordinat Romaveza House

### 📌 Fase 6 — Histori Pemesanan & Profile
- [x] Halaman Histori Pemesanan (list semua order milik customer, terbaru di atas)
- [x] Detail per transaksi (item, harga, status, bukti foto jika ada)
- [x] Filter/sort berdasarkan status atau tanggal (opsional)
- [x] Halaman Profile Customer (edit nama, no. telp, alamat, avatar)
- [x] Halaman Profile Admin (edit data akun admin)
- [x] Fitur Logout

### 📌 Fase 7 — Dashboard Admin
- [x] Dashboard ringkasan (jumlah order hari ini, pending payment, revenue, dll)
- [x] CRUD Menu Makanan (tambah/edit/hapus, upload gambar ke storage)
- [x] CRUD Kategori
- [x] Kelola Pesanan Masuk: lihat detail, ubah status order (`paid` → `processing` → `on_delivery` → `delivered`)
- [x] Konfirmasi pembayaran QRIS manual (tandai `paid`)
- [x] Lihat bukti foto pengiriman per order
- [x] Kelola pengaturan outlet (`outlet_settings`) — lokasi & gambar QRIS

### 📌 Fase 8 — UI/UX Polish & Optimisasi
- [x] Terapkan color scheme (warm: orange/red/brown) & typography konsisten di semua screen
- [x] Tambahkan animasi/transisi halus (misalnya `react-native-reanimated` atau `LayoutAnimation`)
- [x] Optimasi gambar (compress sebelum upload, lazy loading list)
- [x] Cek aksesibilitas (kontras warna, ukuran font, accessibility labels)
- [x] Konsisten-kan loading state & empty state di semua screen
- [x] Responsive check di berbagai ukuran layar smartphone

### 📌 Fase 9 — Testing
- [ ] Testing alur registrasi & login (admin & customer)
- [ ] Testing alur add to cart vs pesan langsung
- [ ] Testing alur checkout → payment → konfirmasi admin
- [ ] Testing upload foto kamera & penyimpanan ke storage
- [ ] Testing akurasi maps (jarak, estimasi, polyline)
- [ ] Testing RLS Supabase (pastikan customer tidak bisa akses data customer lain)
- [ ] User Acceptance Testing (UAT) dengan calon pengguna nyata

### 📌 Fase 10 — Deployment
- [ ] Build APK/AAB via EAS Build (Android)
- [ ] Build IPA via EAS Build (iOS, jika diperlukan)
- [ ] Setup production Supabase project (pisah dari dev/staging)
- [ ] Submit ke Google Play Store / TestFlight (opsional)
- [ ] Dokumentasi akhir & handover

---

## 6. Catatan Tambahan
- Gunakan **Supabase Realtime** pada tabel `orders` agar admin dashboard bisa update status pesanan secara live tanpa refresh.
- Gunakan **snapshot data** (nama & harga item) di `order_items` agar histori transaksi tidak berubah walau menu diedit di kemudian hari.
- Untuk foto bukti pengiriman, pastikan permission kamera & lokasi diminta dengan jelas (dengan penjelasan mengapa dibutuhkan) agar lolos review Play Store/App Store.
- QRIS bersifat gambar statis — pastikan proses konfirmasi pembayaran tetap melalui verifikasi admin manual karena tidak ada payment gateway otomatis yang terhubung.
