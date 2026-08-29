# SmartFood AI - AI-Powered Food Delivery & Recommendation Platform

SmartFood AI adalah platform pemesanan dan pengantaran makanan modern yang mengintegrasikan kecerdasan buatan (Artificial Intelligence) untuk memberikan pengalaman personal kepada pelanggan dan wawasan bisnis berbasis AI kepada mitra restoran (Seller) serta pengelolaan penuh bagi Administrator.

Proyek ini terbagi menjadi dua bagian utama:
1. **Backend**: Diperkuat oleh Laravel 13, Laravel Sanctum (Autentikasi Token), MySQL, dan Google Gemini API (1.5 Flash).
2. **Frontend**: Aplikasi Single Page (SPA) responsif yang dibangun menggunakan React 19, Vite 6, TailwindCSS v4, dan Google OAuth Client.

---

## 🚀 Fitur Utama

### 1. Sistem Pengguna Multi-Role (3 Aktor Utama)
*   **Customer (Pelanggan)**:
    *   Registrasi & Login (Standard & Google OAuth).
    *   Penelusuran Restoran & Menu (Berdasarkan Kategori, Jarak, Koordinat).
    *   Keranjang Belanja (Cart) CRUD dengan kalkulasi otomatis jarak/ongkir.
    *   Penerapan Kode Promo (Diskon Flat atau Persentase).
    *   Wishlist (Menyimpan menu favorit).
    *   Checkout & Pemesanan (Pelacakan status order secara real-time).
    *   Pemberian Review/Rating untuk menu.
    *   Pusat Notifikasi (List notifikasi & tandai telah dibaca).
*   **Restaurant / Seller (Mitra Restoran)**:
    *   Pengaturan Toko (Buka/Tutup Toko, Detail Profil Restoran).
    *   Manajemen Kategori Menu & Item Menu (CRUD lengkap dengan ketersediaan porsi).
    *   Manajemen Promo Restoran (Kode Kupon, Diskon, validitas).
    *   Manajemen Flash Sale (Daftar item diskon kilat berbatas waktu).
    *   Manajemen Order (Melihat order masuk dan memperbarui status pemesanan).
*   **Administrator (Admin Platform)**:
    *   Dashboard Stats (Statistik penjualan, grafik pesanan, dan total pendapatan).
    *   Manajemen Pengguna / User Management (CRUD Pengguna, kelola role untuk Admin, Seller, Customer).
    *   Persetujuan Restoran & Moderasi Toko (Ubah status aktif & hapus toko).
    *   Manajemen Pelanggan & Hapus Akun Pelanggan.
    *   Manajemen Banner Promosi Global (CRUD Banner untuk promosi di homepage pelanggan).
    *   Manajemen Flash Sales Global (Approval & Moderasi program Flash Sale Restoran).

### 2. Fitur Kecerdasan Buatan (AI-Powered)
*   **AI Chatbot Assistant (US-015)**: Asisten AI interaktif berbahasa Indonesia di sisi Customer. Memahami pencarian kuliner berdasarkan selera (pedas, manis, sehat, dll.) dan merekomendasikan menu yang sesuai dari database secara cerdas.
*   **AI Sales Prediction (US-027)**: Memprediksi perkiraan total pendapatan dan jumlah pesanan restoran untuk keesokan hari berdasarkan riwayat penjualan 30 transaksi terakhir.
*   **AI Stock & Ingredient Advisor (US-028)**: Menganalisis sisa bahan makanan dan merekomendasikan estimasi jumlah bahan baku (seperti daging ayam, beras, keju) yang harus disediakan oleh dapur restoran untuk hari esok berdasarkan tren penjualan hidangan terlaris.
*   **AI Menu Recommendation (US-029)**: Memberikan rekomendasi 3 menu viral baru lengkap dengan estimasi harga jual dan alasan komersialnya agar restoran dapat mendiversifikasi menu mereka sesuai kategori pasar.

---

## 🛠️ Tech Stack & Dependensi

### Backend
*   **Framework**: Laravel 13.x
*   **Bahasa Pemrograman**: PHP ^8.3
*   **Autentikasi**: Laravel Sanctum (Token Bearer)
*   **Integrasi Pihak Ketiga**:
    *   `google/apiclient` ^2.19 (Integrasi verifikasi token Google Sign-In)
    *   `google-gemini-api` (Menggunakan HTTP Client Laravel untuk memanggil Endpoint Resmi Google Generative AI - Gemini 1.5 Flash)
*   **Database**: MySQL / MariaDB (Mendukung pengujian otomatis menggunakan SQLite In-Memory)
*   **Pengujian**: PHPUnit 12.x / Laravel Test Runner

### Frontend
*   **Framework**: React 19.x & Vite 6.x
*   **Bahasa Pemrograman**: JavaScript (ES6+)
*   **Styling**: TailwindCSS v4 (Gaya modern, cepat, dan responsif)
*   **Routing**: React Router Dom v7
*   **HTTP Client**: Axios (dilengkapi dengan Interceptor Request untuk token JWT/Sanctum & Interceptor Response untuk penanganan otomatis error 401)
*   **Autentikasi**: `@react-oauth/google` ^0.13.5 (Google Identity Services)
*   **Icons**: Lucide React

---

## 📁 Struktur Direktori Penting

### Backend (`/backend`)
*   `app/Http/Controllers/Api/`: Controller API untuk seluruh entitas (Auth, Cart, Order, AI Advisor, Chatbot, dll).
*   `app/Models/`: Model Eloquent (`User`, `Restaurant`, `MenuItem`, `Order`, `OrderItem`, `Review`, `Promo`, `FlashSale`, `Banner`, `Notification`, `Category`).
*   `database/migrations/`: File migrasi skema tabel database MySQL (21 migrasi terstruktur).
*   `database/seeders/`: Seeder untuk mengisi data awal mitra restoran, kategori, menu item, dan dummy order.
*   `routes/api.php`: Semua routing API yang terbagi menjadi rute publik, terproteksi token Sanctum, dan rute spesifik role (`role:admin` & `role:restaurant`).
*   `tests/Feature/`: 15 file test suite terotomatisasi mencakup seluruh fungsionalitas sistem.

### Frontend (`/frontend`)
*   `src/api/axios.js`: Konfigurasi Axios Client dengan base URL, Header Default JSON, dan Interceptor JWT.
*   `src/context/AuthContext.jsx`: Context provider React untuk state manajemen login, registrasi, Google login, pembaruan profil, dan logout.
*   `src/pages/`: Halaman utama aplikasi:
    *   `Login.jsx` & `Register.jsx`: Halaman autentikasi.
    *   `Dashboard.jsx`: Portal utama Customer (Rekomendasi makanan, keranjang belanja, checkout, peta mini jarak, pencarian, review, rating, chatbot panel, notifikasi).
    *   `RestaurantDashboard.jsx`: Panel administrasi Seller (Kelola menu, promosi, orderan masuk, dan visualisasi AI Advisor).
    *   `AdminDashboard.jsx`: Dashboard Administrator (Manajemen user, statistik bisnis, moderasi toko, global banner & flash sale).

---

## ⚙️ Cara Instalasi & Konfigurasi Lokal

### Prasyarat
Pastikan Anda sudah menginstal alat-alat berikut di komputer Anda:
*   PHP >= 8.3
*   Composer (Dependency manager PHP)
*   Node.js (versi 18+) & NPM
*   Laragon / XAMPP (untuk Web Server lokal & MySQL)

---

### Langkah 1: Setup Backend (Laravel)

1.  Buka terminal baru dan masuk ke direktori backend:
    ```bash
    cd backend
    ```

2.  Instal dependensi PHP via Composer:
    ```bash
    composer install
    ```

3.  Duplikat file `.env.example` menjadi `.env`:
    ```bash
    cp .env.example .env
    ```

4.  Konfigurasikan database pada file `.env`:
    ```env
    DB_CONNECTION=mysql
    DB_HOST=127.0.0.1
    DB_PORT=3306
    DB_DATABASE=smartfood_ai
    DB_USERNAME=root
    DB_PASSWORD=
    ```
    *(Buat database kosong bernama `smartfood_ai` di MySQL lokal Anda terlebih dahulu)*.

5.  Generate Application Key:
    ```bash
    php artisan key:generate
    ```

6.  Jalankan migrasi database dan pengisian data demo (Seeding):
    ```bash
    php artisan migrate --seed
    ```

7.  Dapatkan API Key Google Gemini (opsional, untuk mengaktifkan AI asli):
    *   Kunjungi [Google AI Studio](https://aistudio.google.com/) dan buat API Key.
    *   Masukkan ke dalam `.env` backend:
        ```env
        GEMINI_API_KEY=isi_dengan_api_key_gemini_anda
        ```
    *   *(Jika kosong, sistem secara otomatis mengaktifkan Heuristic Fallback Engine sehingga program tetap berjalan normal tanpa memanggil API Google)*.

8.  Masukkan Google Client ID untuk integrasi Google OAuth:
    ```env
    GOOGLE_CLIENT_ID=658151003144-hg2k7qc22vrsk8fbrba3fdq1h1eond34.apps.googleusercontent.com
    ```

9.  Jalankan server backend:
    ```bash
    php artisan serve
    ```
    *Backend akan berjalan di `http://127.0.0.1:8000`*

---

### Langkah 2: Setup Frontend (React)

1.  Buka terminal baru baru dan masuk ke direktori frontend:
    ```bash
    cd frontend
    ```

2.  Instal seluruh paket dependensi Node:
    ```bash
    npm install
    ```

3.  Buat file `.env` di dalam folder `/frontend`:
    ```bash
    echo VITE_GOOGLE_CLIENT_ID=658151003144-hg2k7qc22vrsk8fbrba3fdq1h1eond34.apps.googleusercontent.com > .env
    ```

4.  Jalankan server lokal frontend:
    ```bash
    npm run dev
    ```
    *Frontend React akan berjalan di `http://localhost:5173` (atau port terdekat yang tersedia).*

---

## 🤖 Mekanisme Fallback AI (Heuristic Engine)
Untuk memastikan aplikasi tetap berfungsi penuh di lingkungan offline atau tanpa API Key Gemini, kami telah merancang **Heuristic Fallback System**:
1.  **Chatbot Fallback**: Menggunakan kecocokan kata kunci lokal (Keyword Tagging) dalam pesan pengguna untuk mencari kategori makanan seperti pedas, sehat, manis, sushi, burger, dan mengembalikan data makanan dari database lokal yang paling cocok.
2.  **Sales Prediction Fallback**: Menggunakan kalkulasi rata-rata tertimbang dari transaksi 30 hari terakhir dikalikan dengan faktor hari (misal, weekend mendapatkan dorongan proyeksi penjualan +35%).
3.  **Stock Prediction Fallback**: Menganalisis menu restoran dan transaksi untuk menemukan *best seller item*, kemudian menghitung bahan baku dasar berdasarkan jenis kuliner restoran (Jepang, Italia, Barat, atau Indonesia).
4.  **Menu Recommendation Fallback**: Mengembalikan data menu kuliner baru yang telah ditentukan sebelumnya (predefined viral food trends) yang relevan dengan tipe kuliner restoran tersebut.

---

## 🧪 Menjalankan Automated Tests (Backend)

Backend dilengkapi dengan pengujian otomatis lengkap yang dapat dijalankan dengan perintah berikut:

```bash
# Jalankan test suite dari folder /backend
php artisan test
```

Daftar tes penting yang diuji:
*   `AuthTest.php`: Registrasi, Login, Google OAuth token exchange.
*   `RoleTest.php`: Memvalidasi pembatasan akses middleware terhadap admin dan seller.
*   `ChatbotTest.php`: Memastikan bot membalas dengan struktur JSON yang valid (baik via Gemini maupun fallback).
*   `FlashSaleTest.php`: Memastikan item flash sale terintegrasi dengan harga diskon dan waktu aktif.
*   `CartTest.php` & `OrderTest.php`: Menguji penambahan item, kalkulasi ongkir, dan flow pemesanan barang.
*   `PromoTest.php`: Menguji kupon diskon persentase/flat dan batas waktu kupon.

---

## 📈 Endpoint API Penting (Routes)

### Rute Publik (Authentication)
*   `POST /api/register` : Registrasi akun baru.
*   `POST /api/login` : Login user biasa.
*   `POST /api/auth/google` : Login / Registrasi otomatis lewat akun Google OAuth.

### Rute Terproteksi (Bearer Token Sanctum) - Customer
*   `GET /api/user` : Mendapatkan detail user yang sedang aktif.
*   `POST /api/user/profile` : Memperbarui data diri & mengunggah avatar.
*   `GET /api/restaurants` : Mengambil list semua mitra restoran yang aktif.
*   `GET /api/menu-items` : Mengambil list seluruh menu makanan.
*   `POST /api/wishlist/toggle` : Menambahkan/menghapus menu favorit dari wishlist.
*   `POST /api/cart` : CRUD item dalam keranjang belanja.
*   `POST /api/cart/apply-promo` : Menempelkan kupon promo ke pesanan di keranjang belanja.
*   `POST /api/orders` : Melakukan Checkout pesanan baru.
*   `POST /api/reviews` : Mengirim review & rating untuk menu.
*   `POST /api/chatbot` : Berinteraksi dengan Asisten AI Chatbot.
*   `GET /api/notifications` : Mengambil daftar notifikasi terbaru.

### Rute Khusus Restoran (Seller - `role:restaurant`)
*   `POST /api/restaurant/profile` : Mengubah profil, kategori, jarak, dan titik koordinat restoran.
*   `PUT /api/restaurant/status` : Buka / tutup toko secara real-time.
*   `POST /api/restaurant/menu-items` : CRUD menu makanan di restoran milik sendiri.
*   `POST /api/restaurant/promos` : Kelola kode kupon promo milik restoran.
*   `POST /api/restaurant/flash-sales` : Mendaftarkan diskon kilat ke sistem.
*   `GET /api/restaurant/ai/sales-prediction` : Mengambil prediksi penjualan harian berbasis AI.
*   `GET /api/restaurant/ai/stock-prediction` : Mengambil rekomendasi stok dapur berbasis AI.
*   `GET /api/restaurant/ai/menu-recommendations` : Mengambil ide menu viral berbasis AI.

### Rute Khusus Admin (`role:admin`)
*   `GET /api/admin/dashboard/stats` : Mengambil data rangkuman statistik global platform.
*   `GET /api/admin/users` : CRUD data pengguna platform (Admin Management).
*   `GET /api/admin/restaurants` : List restoran masuk & moderasi persetujuan toko.
*   `POST /api/admin/banners` : CRUD banner promo di beranda aplikasi utama.
*   `PUT /api/admin/flash-sales/{id}/status` : Menyetujui atau menolak flash sale yang didaftarkan seller.

---

## 🎨 Tampilan UI & Kualitas Desain
Aplikasi web didesain dengan konsep **Rich Aesthetics** dan **Dark Mode** modern:
*   Palet warna elegan: Latar belakang gelap premium (`#0b0c10`), warna aksen oranye menyala (`#ff5722` / `#fb923c`), serta detail kartu berdesain *glassmorphism*.
*   Responsif: Dapat diakses dengan nyaman di perangkat mobile maupun desktop.
*   Interaksi dinamis: Efek hover halus pada kartu makanan, micro-animations pada spin pemuatan data, dan visualisasi chart interaktif pada dashboard Admin & Seller.


## Dokumentasi

<img width="1919" height="857" alt="image" src="https://github.com/user-attachments/assets/bce160d4-45c3-4016-81c5-612b7039290e" />



<img width="1917" height="856" alt="image" src="https://github.com/user-attachments/assets/8eadfde4-f384-44c1-8397-2bbc8ce1281d" />

