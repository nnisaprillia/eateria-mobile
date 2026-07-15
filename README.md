# Eateria Mobile

## 📖 Ringkasan (Summary)
Eateria Mobile adalah sebuah aplikasi *food ordering* berbasis mobile yang dirancang untuk dua jenis pengguna, yaitu Admin dan Customer. Aplikasi ini memungkinkan customer untuk melihat katalog makanan, memesan, melakukan pembayaran melalui QRIS, melacak status pesanan beserta rute pengiriman, hingga mengunggah foto bukti pesanan telah diterima. Di sisi lain, admin memiliki kontrol penuh untuk mengelola daftar menu, memonitor pesanan masuk, memvalidasi pembayaran QRIS secara manual, serta memperbarui status pesanan secara *real-time*.

## 🛠️ Stack & Teknis
- **Bahasa Pemrograman / Framework:** TypeScript dengan React Native (menggunakan Expo)
- **State Management & Data Fetching:** Zustand & TanStack React Query
- **Routing / Navigasi:** Expo Router
- **Maps & Location:** `react-native-maps`, `expo-location`, dan Google Maps Directions API
- **Kamera / File:** `expo-camera`, `expo-image-picker`
- **Form Handling:** React Hook Form & Zod

## 🤖 AI Recommendation (API)
Saat ini proyek belum memiliki implementasi API kecerdasan buatan. Berikut adalah rekomendasi penggunaan AI (seperti OpenAI) untuk pengembangan selanjutnya:
- **OpenAI (Text/Chat):** Pembuatan *Chatbot Customer Service* cerdas di dalam aplikasi untuk membantu pelanggan bertanya tentang menu, status operasional, atau keluhan.
- **OpenAI (Vision) / AI Computer Vision:** Deteksi dan validasi otomatis foto bukti pengiriman (memastikan kurir memotret makanan di lokasi yang relevan, bukan foto kosong/hitam).
- **AI Recommendation Engine:** Sistem rekomendasi menu yang dipersonalisasi berdasarkan riwayat belanja masing-masing *customer*.

## 🗄️ Database & Backend API
- **Provider:** Supabase (menggunakan PostgreSQL)
- **Fitur / API Supabase yang Digunakan:**
  - **Supabase Auth:** Autentikasi dan manajemen akses *role* (Admin & Customer).
  - **Database (PostgreSQL):** Penyimpanan data transaksional yang dilindungi oleh *Row Level Security* (RLS).
  - **Supabase Storage:** *Bucket* penyimpanan untuk foto menu, gambar QRIS outlet, dan bukti foto pengiriman.
  - **Supabase Realtime:** Sinkronisasi pembaruan status pesanan secara langsung ke perangkat admin/customer tanpa perlu dimuat ulang (*refresh*).

## 🔄 Flow Aplikasi (Garis Besar)
1. **Autentikasi:** Pengguna login; sistem langsung mengarahkan tampilan berdasarkan *role* (Admin atau Customer).
2. **Sisi Customer:**
   - Menjelajahi katalog menu dan menambahkan produk ke keranjang (*Cart*).
   - *Checkout* pesanan dengan menentukan alamat pengiriman (estimasi jarak dan waktu akan dihitung).
   - Melakukan pembayaran dengan memindai kode QRIS statis yang tampil di layar, lalu menekan tombol konfirmasi bayar.
   - Memantau rute pengiriman lewat peta (berbasis titik koordinat toko dan pelanggan).
   - Mengambil dan mengunggah foto bukti bahwa makanan telah sampai menggunakan fitur kamera bawaan aplikasi.
3. **Sisi Admin:**
   - Memeriksa pesanan baru di halaman Dashboard.
   - Memvalidasi uang masuk secara manual dan mengubah status pembayaran dari `unpaid` menjadi `paid`.
   - Mengubah status operasional pesanan (`processing` -> `on_delivery` -> `delivered`).
   - Menambahkan, mengedit, atau menghapus item pada daftar produk/menu dan kategori.
