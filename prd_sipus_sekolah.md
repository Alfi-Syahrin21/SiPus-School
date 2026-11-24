# PRODUCT REQUIREMENTS DOCUMENT (PRD)

## Sistem Informasi Perpustakaan Sekolah (SIPus-Sekolah)

| Informasi Dokumen | Detail | 
| ----- | ----- | 
| **Nama Produk** | SIPus-Sekolah (Sistem Informasi Perpustakaan Sekolah) | 
| **Kode Proyek** | `SIPUS-SCH-2026` | 
| **Versi Dokumen** | 1.3 (Updated: Tech Stack Versions, UI Layout & Admin Backup Access) | 
| **Author / Lead PM** | Alfi Syahrin (231402028) | 
| **Target Deployment** | Vercel (Web Application) & Supabase (Database + Storage) | 
| **Target Pengguna** | \~800 Siswa Aktif, Petugas Perpustakaan, dan Admin Sekolah | 

## 1. Executive Summary & Latar Belakang Masalah

### 1.1 Ringkasan Produk

**SIPus-Sekolah** adalah aplikasi manajemen perpustakaan sekolah berbasis web modern yang dirancang untuk mendigitalisasi seluruh alur sirkulasi peminjaman, pengembalian, pelacakan eksemplar fisik, reservasi buku mandiri, serta pencetakan kartu anggota berbasis QR Code (`CR-001`). Aplikasi ini dibangun menggunakan **Next.js** dan **PostgreSQL + Storage (Supabase)** untuk menjamin kecepatan akses, katalog visual yang menarik bagi siswa, keamanan berbasis peran (*Role-Based Access Control*), serta kemudahan *deployment*.

### 1.2 Pernyataan Masalah (Problem Statement)

Operasional perpustakaan sekolah saat ini masih bergantung pada pencatatan manual di buku besar kertas dan kartu pinjam terpisah, yang menimbulkan hambatan kritis:

1. **Antrean Panjang Saat Jam Wajib Baca:** Proses pencatatan manual memakan waktu **2–3 menit per transaksi**, sehingga untuk \~150 kunjungan harian menyita 300–450 menit waktu operasional dan memangkas jam baca siswa.

2. **Sulitnya Rekonsiliasi Buku Tertukar:** Ketika buku tertukar antar siswa, petugas membutuhkan waktu **lebih dari 10 menit per kasus** untuk menelusuri ribuan baris catatan fisik di buku besar.

3. **Risiko Kehilangan & Duplikasi Data:** Tidak ada pelacakan status ketersediaan buku secara *real-time*, buku besar fisik rentan rusak/hilang, dan akses data tidak terlindungi pembatasan peran.

### 1.3 Ruang Lingkup (Scope)

* **In-Scope (Termasuk):**

  * Autentikasi dan manajemen akun multi-peran (**Admin, Petugas, Siswa**) berbasis Username (Admin: `admin`, Petugas: `NIP`, Siswa: `NIM`).

  * Manajemen Katalog Master Buku (`books`) lengkap dengan **unggah foto sampul buku** (*Book Cover Image* via Supabase Storage) yang dipisahkan dari Manajemen Eksemplar Fisik (`book_copies`) per kode barcode unik, serta sistem lokasi rak hibrid (*default* di master buku, *override* opsional di eksemplar).

  * Modul Sirkulasi Kilat (Peminjaman dibawa pulang 7 hari, Pengembalian, Perpanjangan mandiri +3 hari) dengan dukungan *USB Barcode Scanner* maupun *input* manual.

  * Pelacakan Riwayat Eksemplar (*Exemplar Tracing*) untuk mendeteksi peminjam asli/terakhir pada kasus buku tertukar.

  * Kalkulasi denda otomatis (`Rp500 / hari` keterlambatan dengan batas maksimal **Rp100.000**) dan pencatatan status lunas tunai di tempat.

  * Portal Katalog Visual & Fitur Reservasi / *Booking* buku mandiri oleh Siswa.

  * Pencetakan Kartu Anggota Perpustakaan berbasis QR Code siap cetak ukuran ID Card (ekspor PDF per siswa) sesuai *Change Request* `CR-001`.

  * Konfigurasi sistem dinamis dan pencatatan *Audit Log* untuk Admin.

* **Out-of-Scope (Dikecualikan):**

  * Aplikasi *mobile native* (Android/iOS).

  * Pembayaran denda secara *online* via *payment gateway* / *e-wallet*.

  * Pembaca *e-book* digital (*full-text reader*).

  * Pencatatan aktivitas baca di tempat (*quick-borrow* / baca di ruang baca tanpa dibawa pulang).

  * Fitur *import* massal data lama via Excel/CSV pada antarmuka aplikasi.

## 2. Target Keberhasilan & Measurable Organizational Value (MOV)

| No | Parameter Indikator | Kondisi Eksisting (As-Is) | Target Sistem (To-Be / MOV) | 
| ----- | ----- | ----- | ----- | 
| **1** | **Waktu Transaksi Sirkulasi** | 2 – 3 menit per transaksi | **< 15 detik** per transaksi | 
| **2** | **Penelusuran Buku Tertukar** | \> 10 menit per kasus | **< 5 detik** per kode eksemplar | 
| **3** | **Reduksi Antrean Jam Sibuk** | Panjang & padat (\~150 siswa/hari) | Berkurang **> 70%** | 
| **4** | **Integritas & Ketersediaan** | Manual, tanpa *backup* | **100%** bebas duplikasi kode; *Uptime* **99,5%** | 
| **5** | **Tingkat Kepuasan Pengguna** | Belum terukur | **> 85%** dalam 3 bulan pasca *Go-Live* | 

## 3. Arsitektur Teknologi, Versi Framework & Deployment

### 3.1 Prasyarat Lingkungan Pengembangan (Development Environment)

* **Runtime:** Node.js **v20 LTS** atau **v22 LTS** (dengan `npm` v10+).

* **Version Control:** Git (terhubung ke GitHub untuk *CI/CD* Vercel).

* **Bahasa Pemrograman:** TypeScript **v5.x** (`strict mode` aktif).

### 3.2 Spesifikasi Detail Stack & Library

| Layer | Teknologi & Versi Spesifik | Package / Modul | Keterangan Implementasi | 
| ----- | ----- | ----- | ----- | 
| **Full-Stack Framework** | **Next.js v15.x / v16.x (App Router)** + **React v19** | `next`, `react`, `react-dom` | Menggunakan *Route Groups* untuk memisahkan layout Sidebar dan Top Navbar, *Server Actions* untuk transaksi cepat, serta `next/image` untuk optimasi sampul buku. | 
| **Styling & UI Kit** | **Tailwind CSS v4.x** + **shadcn/ui** + **Lucide Icons** | `tailwindcss`, `lucide-react`, `sonner` | Komponen *Sidebar*, *Data Table*, *Dialog*, *Badge*, dan *Toast Notification* untuk interaksi keyboard-first. | 
| **Database Engine** | **PostgreSQL v16 / v17 (Supabase)** | Managed Cloud PostgreSQL | Menggunakan **Transaction Pooler (Port `6543`)** untuk runtime Vercel (`DATABASE_URL`) dan **Direct Connection (Port `5432`)** untuk migrasi (`DIRECT_URL`). | 
| **ORM & Database Client** | **Prisma ORM v6.x** | `prisma`, `@prisma/client` | Manajemen skema relasional, *B-Tree Index* pada `copy_code` & `username`, serta `prisma/seed.ts` untuk data awal. | 
| **File & Image Storage** | **Supabase Storage v2.x** | `@supabase/supabase-js` | Bucket publik `book-covers` untuk menyimpan foto sampul buku (JPG/PNG/WebP, maks. 2 MB) yang terhubung ke `books.cover_url`. | 
| **Autentikasi & Keamanan** | **Auth.js (NextAuth v5)** + **Bcrypt** | `next-auth@beta`, `bcryptjs` | Strategi `CredentialsProvider` berbasis `username` (`admin` / `NIP` / `NIM`) + password ter-hash `bcrypt` (*salt rounds* 10) dengan sesi JWT HTTP-Only Cookie. | 
| **QR & PDF Generator** | **Node QRCode** + **React-PDF** | `qrcode`, `@react-pdf/renderer` | Menghasilkan QR Code dari `NIM` siswa dan merender dokumen PDF ukuran kartu ID standar CR80 (`85.6mm x 53.98mm`). | 
| **Barcode Scanner Input** | **HTML5 Auto-Focus Input** (+ Opsional `html5-qrcode`) | Native DOM / `html5-qrcode` | Mendukung *USB HID Barcode Scanner* (ketik otomatis + `Enter`) maupun *input* manual petugas. | 
| **Cloud Hosting** | **Vercel (Serverless Platform)** | Edge Middleware & Node Runtime | *Zero-config deployment*, SSL otomatis, dan proteksi rute berbasis peran lewat `src/middleware.ts`. | 

## 4. User Personas & Role-Based Access Control (RBAC)

### 4.1 Profil Pengguna & Mekanisme Autentikasi

1. **Admin (`role: 'ADMIN'`) — Tata Kelola Sistem & Superuser Cadangan**

   * **Akun Default (Seeder):** Username `admin`, Password default `admin123` (wajib dapat diganti di menu pengaturan).

   * **Tanggung Jawab Utama:** Mengelola akun Petugas & Siswa, mengatur parameter konfigurasi sistem (durasi pinjam, durasi perpanjangan, tarif denda harian, dan batas maksimal denda), serta memantau *Audit Log* seluruh aktivitas kritis.

   * **Hak Akses Cadangan (Superuser Mode):** Untuk kelancaran operasional sekolah apabila petugas piket berhalangan hadir atau untuk kebutuhan koreksi data/demonstrasi sistem, Admin juga memiliki akses cadangan ke seluruh modul operasional Petugas (katalog, sirkulasi, reservasi, dan cetak kartu QR) yang tetap tercatat atas identitas Admin di dalam *Audit Log*.

2. **Petugas Perpustakaan (`role: 'PETUGAS'`) — Operator Utama**

   * **Kredensial:** Dibuat oleh Admin menggunakan **NIP** (Nomor Induk Pegawai) sebagai `username`.

   * **Tanggung Jawab:** Operasional sirkulasi harian (pinjam/kembali), persetujuan perpanjangan/reservasi, pengelolaan master buku (termasuk unggah foto sampul buku) & stok eksemplar fisik, pelacakan buku tertukar, pembuatan akun Siswa, serta ekspor PDF Kartu Anggota QR Code.

3. **Siswa (`role: 'SISWA'`) — Pengguna Akhir (End-User)**

   * **Kredensial:** Dibuat oleh Petugas atau Admin menggunakan **NIM** (Nomor Induk Siswa/Mahasiswa) sebagai `username`.

   * **Tanggung Jawab:** Menjelajahi katalog buku bergambar & lokasi rak secara mandiri, melihat status ketersediaan eksemplar, melakukan *booking*/reservasi buku, memantau pinjaman aktif, mengajukan perpanjangan (+3 hari), mengecek estimasi denda, dan melihat kartu digital QR miliknya.

### 4.2 Matriks Hak Akses (RBAC Matrix)

| Modul / Fitur | Admin (Superuser) | Petugas | Siswa | 
| ----- | ----- | ----- | ----- | 
| Kelola Akun Petugas (CRUD + Reset Password) | **Full** | \- | \- | 
| Kelola Akun Siswa (CRUD + Reset Password) | **Full** | **Full** | \- | 
| Konfigurasi Sistem (Durasi, Perpanjangan, Tarif & Max Denda) | **Full** | Read-Only | Read-Only | 
| Lihat Audit Log Sistem | **Full** | \- | \- | 
| Manajemen Master Judul Buku & Foto Sampul (`books`) | **Full (Cadangan)** | **Full** | View | 
| Manajemen Eksemplar Fisik & Kode Barcode (`book_copies`) | **Full (Cadangan)** | **Full** | View (Status) | 
| Transaksi Peminjaman & Pengembalian Sirkulasi | **Full (Cadangan)** | **Full** | \- | 
| Pelacakan Eksemplar / Buku Tertukar (*Tracing*) | **Full (Cadangan)** | **Full** | \- | 
| Manajemen Reservasi / Booking Buku | **Full (Cadangan)** | Approve/Cancel | Create/Cancel Own | 
| Pengajuan Perpanjangan Pinjaman (+3 Hari) | **Approve/Reject (Cadangan)** | Approve/Reject | Request Own | 
| Pencatatan Pelunasan Denda Tunai | **Full (Cadangan)** | **Full** | View Own | 
| Cetak Kartu Anggota QR Code (PDF Per Siswa) | **Full** | **Full** | View Digital QR | 

## 5. Aturan Bisnis Inti (Core Business Rules)

1. **Cakupan Peminjaman:** Sistem **hanya** mencatat peminjaman buku yang dibawa keluar perpustakaan. Aktivitas membaca langsung di tempat (*quick-borrow*) tidak dicatat dalam transaksi sistem.

2. **Kuota & Durasi Peminjaman:**

   * **Jumlah Maksimal Buku:** **Tidak dibatasi** (siswa dapat meminjam lebih dari 1 judul/eksemplar sekaligus selama tidak memiliki denda tertunggak atau sesuai kebijakan).

   * **Durasi Standar:** **7 hari kalender** sejak tanggal peminjaman disahkan petugas.

3. **Perpanjangan Mandiri (Extension):**

   * Siswa dapat mengajukan permintaan perpanjangan waktu melalui portal siswa sebanyak **1 kali per transaksi** untuk tambahan durasi **+3 hari** (total maksimal 10 hari).

   * Syarat perpanjangan: Status peminjaman masih aktif (`BORROWED`), belum melewati tanggal jatuh tempo (`due_date`), dan buku tersebut tidak sedang di-*booking* oleh siswa lain.

4. **Perhitungan & Batas Maksimal Denda:**

   * Jika buku dikembalikan melewati `due_date`, sistem menghitung keterlambatan secara otomatis dengan tarif **Rp500 per hari** dan batas maksimal (**cap**) sebesar **Rp100.000** per item peminjaman:

     $$
     \text{Total Denda} = \min(\text{Jumlah Hari Terlambat} \times \text{Rp500},\ \text{Rp100.000})
     $$

   * Nominal denda berhenti bertambah setelah menyentuh angka **Rp100.000** (setara keterlambatan $\ge 200$ hari).

   * **Pembayaran Denda:** Dilakukan secara **tunai di luar aplikasi** kepada Petugas. Petugas kemudian menekan tombol *"Tandai Denda Lunas"* pada aplikasi untuk mencatat riwayat penyelesaian denda.

5. **Pemisahan Master Buku, Foto Sampul, Eksemplar Fisik & Lokasi Rak Hibrid:**

   * Data bibliografi dan **foto sampul buku (`cover_url`)** disimpan di tingkat master judul buku (`books`) agar tidak terjadi duplikasi file gambar untuk judul yang sama. Jika petugas tidak mengunggah foto, sistem menampilkan gambar sampul bawaan (*default placeholder cover*).

   * Setiap buku fisik yang masuk perpustakaan wajib didaftarkan ke dalam tabel `book_copies` dengan `copy_code` (kode barcode eksemplar) yang **100% unik**.

   * **Lokasi Rak Hibrid:** Lokasi rak utama dicatat pada `books.shelf_location` (wajib). Apabila suatu eksemplar fisik diletakkan di rak terpisah (misalnya rak cadangan atau rak khusus), petugas dapat mengisi `book_copies.custom_location` (*nullable*). Sistem menampilkan lokasi efektif dengan logika `COALESCE(book_copies.custom_location, books.shelf_location)`.

6. **Reservasi / Booking Buku:**

   * Siswa dapat melakukan *booking* pada judul buku yang tersedia. Sistem akan mengunci 1 eksemplar fisik yang berstatus `AVAILABLE` menjadi `RESERVED` selama batas waktu pengambilan (24 jam) hingga siswa datang ke meja petugas untuk melakukan *scan* peminjaman.

## 6. Functional Requirements & User Stories

### Modul 1: Autentikasi & Manajemen Pengguna (`AUTH-USR`)

* **FR-1.1 (Unified Login):** Pengguna masuk melalui satu halaman *login* menggunakan `username` (`admin`, `NIP`, atau `NIM`) dan `password`. Sistem mengarahkan pengguna ke *dashboard* sesuai `role`.

* **FR-1.2 (Default Seeder Admin):** Saat inisialisasi database pertama kali, sistem otomatis membuat akun `admin` dengan password `admin123` dan status aktif.

* **FR-1.3 (Manajemen Akun Petugas oleh Admin):** Admin dapat menambah, mengubah, menonaktifkan, dan mereset password akun Petugas dengan NIP unik.

* **FR-1.4 (Manajemen Akun Siswa oleh Petugas/Admin):** Petugas dan Admin dapat mendaftarkan akun Siswa baru (NIM unik, Nama Lengkap, Kelas/Jurusan, Password awal) serta mereset password siswa jika lupa.

### Modul 2: Katalog Master Buku, Foto Sampul & Stok Eksemplar (`CAT-INV`)

* **FR-2.1 (CRUD Master Buku & Upload Foto Sampul):** Petugas (dan Admin cadangan) dapat mengelola data bibliografi buku: Judul, Penulis, Penerbit, Tahun Terbit, ISBN, Kategori, Deskripsi/Sinopsis singkat, Lokasi Rak Utama (`shelf_location`, misal: `Rak A-02`), serta **mengunggah foto sampul buku** (JPG, PNG, WebP maksimal 2 MB) ke **Supabase Storage** (`book-covers`) dengan fitur *image preview* sebelum disimpan dan penghapusan file lama otomatis saat foto diperbarui/dihapus.

* **FR-2.2 (CRUD Eksemplar Fisik & Lokasi Khusus):** Di dalam detail setiap buku, Petugas dapat menambahkan unit eksemplar fisik dengan `copy_code` unik (misal: `BKU-2026-0001`), kondisi buku (`BAIK`, `RUSAK_RINGAN`, `HILANG`), status sirkulasi (`AVAILABLE`, `BORROWED`, `RESERVED`), serta kolom opsional `custom_location` apabila eksemplar tersebut ditempatkan terpisah dari rak utama.

* **FR-2.3 (Validasi Anti-Duplikasi):** Sistem menolak penyimpanan jika `copy_code` sudah terdaftar di database untuk mencegah insiden duplikasi data lama.

### Modul 3: Sirkulasi Cepat & Barcode Scanner (`CIR-TRX`)

* **FR-3.1 (Hybrid Input Mode):** Kolom input kode anggota (`NIM` / QR) dan kode eksemplar (`copy_code`) dirancang dengan *auto-focus* dan pendengar *event* `Enter` sehingga mendukung **USB Barcode/QR Scanner** secara instan maupun **pengetikan manual** oleh petugas.

* **FR-3.2 (Transaksi Peminjaman < 15 Detik):**

  1. Petugas memindai/mengetik `NIM` siswa (atau scan QR kartu anggota) $\rightarrow$ profil siswa & status pinjaman aktif muncul instan.

  2. Petugas memindai/mengetik satu atau beberapa `copy_code` buku secara beruntun ke dalam keranjang pinjam (menampilkan thumbnail sampul & judul buku).

  3. Klik *"Proses Peminjaman"* $\rightarrow$ status eksemplar berubah menjadi `BORROWED`, `due_date` otomatis terisi `Tanggal Pinjam + 7 Hari`.

* **FR-3.3 (Transaksi Pengembalian & Denda Otomatis):**

  1. Petugas cukup memindai/mengetik `copy_code` buku yang dikembalikan (tanpa perlu meminta kartu siswa terlebih dahulu).

  2. Sistem langsung menampilkan identitas peminjam, foto & judul buku, tanggal pinjam, jatuh tempo, dan nominal denda (`Rp500/hari` dengan batas maksimal `Rp100.000` jika terlambat).

  3. Petugas mengonfirmasi pengembalian (dan konfirmasi pembayaran denda tunai jika ada) $\rightarrow$ status eksemplar kembali menjadi `AVAILABLE`.

### Modul 4: Pelacakan Buku Tertukar / Exemplar Tracing (`TRC-EXM`)

* **FR-4.1 (Pencarian Kilat < 5 Detik):** Tersedia kotak pencarian cepat (*Global Exemplar Lookup*) di *dashboard* Petugas.

* **FR-4.2 (Riwayat Jejak Eksemplar):** Saat Petugas memindai/mengetik `copy_code` dari buku yang tertukar atau ditemukan tanpa identitas, sistem dalam **< 5 detik** menampilkan:

  * Foto sampul, informasi buku, & lokasi rak efektifnya (`custom_location` jika ada, atau `shelf_location` utama).

  * Peminjam aktif saat ini (Nama, NIM, Kelas, Tanggal Pinjam).

  * 5 riwayat peminjam terakhir dari eksemplar fisik tersebut lengkap dengan waktu peminjaman dan pengembalian.

### Modul 5: Portal Mandiri Siswa & Reservasi (`STU-PRT`)

* **FR-5.1 (Katalog Visual, Pencarian & Lokasi Rak):** Siswa dapat menjelajahi katalog buku dalam tampilan kartu bergambar (*cover card grid*) lengkap dengan foto sampul buku, judul, penulis, kategori, jumlah eksemplar tersedia, dan kode lokasi rak penyimpanan (termasuk catatan jika ada eksemplar di rak khusus). Siswa dapat membuka modal/halaman detail buku untuk membaca sinopsis dan melihat rincian eksemplar.

* **FR-5.2 (Booking / Reservasi Buku):** Jika buku memiliki stok `AVAILABLE`, siswa dapat menekan tombol *"Booking Buku"*. Sistem mengubah status 1 eksemplar menjadi `RESERVED` untuk siswa tersebut. Petugas dapat melihat daftar *booking* aktif dan mengonversinya menjadi peminjaman saat siswa datang.

* **FR-5.3 (Monitor Pinjaman & Ajukan Perpanjangan):** Siswa melihat daftar buku yang sedang dipinjam (beserta thumbnail sampul), sisa hari jatuh tempo, estimasi denda berjalan (maksimal `Rp100.000`), serta tombol *"Ajukan Perpanjangan (+3 Hari)"* untuk menambah durasi pinjam.

### Modul 6: Cetak Kartu Anggota QR Code - CR-001 (`CRD-QRC`)

* **FR-6.1 (Pratinjau Kartu Anggota):** Petugas dan Admin dapat melihat pratinjau kartu anggota perpustakaan digital untuk setiap siswa yang memuat: Nama Sekolah, Nama Siswa, NIM, Kelas, Masa Berlaku, dan **QR Code** yang mengodekan `NIM` siswa.

* **FR-6.2 (Ekspor PDF Siap Cetak per Siswa):** Petugas dan Admin dapat mengunduh file `.pdf` berukuran standar kartu ID (**85,6 mm × 53,98 mm** / CR80) untuk masing-masing siswa guna dicetak dan dilaminasi.

### Modul 7: Konfigurasi Sistem & Audit Log (`ADM-SYS`)

* **FR-7.1 (Pengaturan Dinamis):** Admin dapat mengubah nilai *default* tanpa mengubah kode program:

  * `loan_duration_days` (default: `7`)

  * `extension_days` (default: `3`)

  * `fine_per_day` (default: `500`)

  * `max_fine_amount` (default: `100000`)

  * `booking_expiry_hours` (default: `24`)

* **FR-7.2 (Audit Log):** Sistem mencatat setiap aktivitas penting (*Login*, tambah/hapus akun, perubahan konfigurasi, transaksi sirkulasi, unggah/hapus data buku, dan pelunasan denda) beserta `user_id`, `action`, `target_table`, `timestamp`, dan detail perubahan.

## 7. Rencana Desain Database (PostgreSQL / Supabase)

### 7.1 Entity Relationship Diagram (ERD Konseptual)

```
+----------------+       +-------------------+       +-----------------+
|     users      |1     *|   loan_headers    |1     *|   loan_items    |
|----------------|-------|-------------------|-------|-----------------|
| id (PK)        |       | id (PK)           |       | id (PK)         |
| username (UQ)  |       | loan_code (UQ)    |       | loan_id (FK)    |
| password_hash  |       | student_id (FK)   |       | copy_id (FK)    |---+
| full_name      |       | officer_id (FK)   |       | borrowed_at     |   |
| role           |       | status            |       | due_date        |   |
| class_name     |       +-------------------+       | extended_count  |   |
| is_active      |                                   | returned_at     |   |
+----------------+                                   | fine_amount     |   |
        | 1                                          | is_fine_paid    |   |
        |                                            +-----------------+   |
        | *                                                                |
+----------------+       +-------------------+       +-----------------+   |
|  reservations  |       |       books       |1     *|   book_copies   |---+
|----------------|       |-------------------|-------|-----------------|
| id (PK)        |       | id (PK)           |       | id (PK)         |
| student_id (FK)|       | isbn              |       | book_id (FK)    |
| book_id (FK)   |-------| title             |       | copy_code (UQ)  |
| copy_id (FK)   |       | author            |       | custom_location |
| status         |       | publisher         |       | condition       |
| expires_at     |       | publish_year      |       | status          |
+----------------+       | category          |       +-----------------+
                         | description       |
                         | shelf_location    |
                         | cover_url         |
+----------------+       +-------------------+       +-----------------+
|   audit_logs   |                                   | system_configs  |
|----------------|                                   |-----------------|
| id (PK)        |                                   | key (PK)        |
| actor_id (FK)  |                                   | value           |
| action         |                                   | description     |
| entity_type    |                                   +-----------------+
| entity_id      |
| details (JSONB)|
| created_at     |
+----------------+



```

### 7.2 Spesifikasi Tabel, Storage & Indexing

1. **`users`**

   * `id`: `UUID` (Primary Key, default `gen_random_uuid()`)

   * `username`: `VARCHAR(50)` (Unique, Not Null — berisi `'admin'`, `NIP`, atau `NIM`)

   * `password_hash`: `TEXT` (Not Null)

   * `full_name`: `VARCHAR(150)` (Not Null)

   * `role`: `VARCHAR(20)` (Check: `'ADMIN'`, `'PETUGAS'`, `'SISWA'`)

   * `class_name`: `VARCHAR(50)` (Nullable — khusus Siswa, misal: `'XI IPA 2'`)

   * `is_active`: `BOOLEAN` (Default: `true`)

   * `created_at`, `updated_at`: `TIMESTAMPTZ`

   * *Index:* `idx_users_username` pada `(username)`.

2. **`books` (Master Judul Buku)**

   * `id`: `UUID` (Primary Key)

   * `isbn`: `VARCHAR(20)` (Nullable)

   * `title`: `VARCHAR(255)` (Not Null)

   * `author`: `VARCHAR(150)` (Not Null)

   * `publisher`: `VARCHAR(150)` (Nullable)

   * `publish_year`: `INT` (Nullable)

   * `category`: `VARCHAR(100)` (Not Null)

   * `description`: `TEXT` (Nullable — ringkasan/sinopsis buku untuk ditampilkan di katalog siswa)

   * `shelf_location`: `VARCHAR(50)` (Not Null — lokasi rak utama default, contoh: `'Rak B-03'`)

   * `cover_url`: `TEXT` (Nullable — URL publik foto sampul buku dari Supabase Storage bucket `book-covers`)

   * `created_at`, `updated_at`: `TIMESTAMPTZ`

   * *Index:* `idx_books_title_author` (GIN / Full-Text Search untuk pencarian instan siswa).

   * *Supabase Storage Policy:* Bucket `book-covers` diset **Public Read** agar siswa dapat memuat gambar sampul dengan cepat via CDN, sedangkan **Write/Delete** hanya diizinkan melalui *Server Action* terautentikasi oleh peran `PETUGAS` atau `ADMIN`.

3. **`book_copies` (Eksemplar Fisik per Barcode)**

   * `id`: `UUID` (Primary Key)

   * `book_id`: `UUID` (Foreign Key $\rightarrow$ `books.id` ON DELETE CASCADE)

   * `copy_code`: `VARCHAR(50)` (Unique, Not Null — Kode Barcode Eksemplar)

   * `custom_location`: `VARCHAR(50)` (Nullable — lokasi rak khusus jika berbeda dari `books.shelf_location`)

   * `condition`: `VARCHAR(20)` (Default: `'BAIK'`, Check: `'BAIK'`, `'RUSAK_RINGAN'`, `'HILANG'`)

   * `status`: `VARCHAR(20)` (Default: `'AVAILABLE'`, Check: `'AVAILABLE'`, `'BORROWED'`, `'RESERVED'`)

   * `created_at`, `updated_at`: `TIMESTAMPTZ`

   * *Index:* `idx_book_copies_copy_code` (Unique B-Tree Index — **kunci pelacakan < 5 detik**).

4. **`loan_headers` (Header Transaksi Peminjaman)**

   * `id`: `UUID` (Primary Key)

   * `loan_code`: `VARCHAR(30)` (Unique, Not Null — misal: `'TRX-20261124-001'`)

   * `student_id`: `UUID` (Foreign Key $\rightarrow$ `users.id`)

   * `officer_id`: `UUID` (Foreign Key $\rightarrow$ `users.id` — mencatat Petugas maupun Admin cadangan yang memproses transaksi)

   * `created_at`: `TIMESTAMPTZ` (Waktu transaksi)

5. **`loan_items` (Detail Eksemplar yang Dipinjam)**

   * `id`: `UUID` (Primary Key)

   * `loan_id`: `UUID` (Foreign Key $\rightarrow$ `loan_headers.id` ON DELETE CASCADE)

   * `copy_id`: `UUID` (Foreign Key $\rightarrow$ `book_copies.id`)

   * `borrowed_at`: `TIMESTAMPTZ` (Default: `NOW()`)

   * `due_date`: `TIMESTAMPTZ` (Default: `NOW() + INTERVAL '7 days'`)

   * `extended_count`: `INT` (Default: `0`, Max: `1` — jika `1`, `due_date` bertambah `+3 days`)

   * `extension_status`: `VARCHAR(20)` (Default: `'NONE'`, Check: `'NONE'`, `'REQUESTED'`, `'APPROVED'`, `'REJECTED'`)

   * `returned_at`: `TIMESTAMPTZ` (Nullable — terisi saat buku dikembalikan)

   * `fine_amount`: `INT` (Default: `0` — terisi $\min(\text{hari\_terlambat} \times 500,\ 100000)$)

   * `is_fine_paid`: `BOOLEAN` (Default: `false` — dikonfirmasi tunai oleh petugas)

   * *Index:* `idx_loan_items_copy_id` pada `(copy_id, borrowed_at DESC)` untuk riwayat peminjam terakhir secara instan.

6. **`reservations` (Booking Buku oleh Siswa)**

   * `id`: `UUID` (Primary Key)

   * `student_id`: `UUID` (Foreign Key $\rightarrow$ `users.id`)

   * `book_id`: `UUID` (Foreign Key $\rightarrow$ `books.id`)

   * `copy_id`: `UUID` (Foreign Key $\rightarrow$ `book_copies.id` — eksemplar yang dikunci)

   * `status`: `VARCHAR(20)` (Default: `'ACTIVE'`, Check: `'ACTIVE'`, `'FULFILLED'`, `'CANCELLED'`, `'EXPIRED'`)

   * `reserved_at`: `TIMESTAMPTZ` (Default: `NOW()`)

   * `expires_at`: `TIMESTAMPTZ` (Batas ambil buku, misal `+24 hours`)

7. **`system_configs` (Pengaturan Dinamis)**

   * `key`: `VARCHAR(50)` (Primary Key — `'loan_duration_days'`, `'extension_days'`, `'fine_per_day'`, `'max_fine_amount'`, `'booking_expiry_hours'`)

   * `value`: `VARCHAR(100)` (Not Null — `'7'`, `'3'`, `'500'`, `'100000'`, `'24'`)

   * `description`: `TEXT`

8. **`audit_logs` (Log Aktivitas Sistem)**

   * `id`: `UUID` (Primary Key)

   * `actor_id`: `UUID` (Foreign Key $\rightarrow$ `users.id`)

   * `action`: `VARCHAR(100)` (Not Null — e.g., `'CREATE_LOAN'`, `'RETURN_BOOK'`, `'UPDATE_CONFIG'`)

   * `entity_type`: `VARCHAR(50)`

   * `entity_id`: `VARCHAR(50)`

   * `details`: `JSONB`

   * `created_at`: `TIMESTAMPTZ` (Default: `NOW()`)

## 8. Rencana Tampilan & Wireframe Blueprint (UI/UX)

Desain antarmuka memisahkan pola tata letak berdasarkan konteks kerja pengguna:

* **Internal Workspace (Admin & Petugas) $\rightarrow$ Sidebar Layout (Desktop-First):** Memaksimalkan kecepatan navigasi operasional meja perpustakaan dengan prinsip *Low-Click & Keyboard-First* (< 15 detik transaksi). Pada *sidebar* Admin, menu utama berupa tata kelola sistem (*Dashboard Admin, Manajemen Akun, Konfigurasi Sistem, Audit Log*) disertai grup menu *collapsible* **"Operasional Cadangan"** yang memuat menu Petugas.

* **Portal Siswa $\rightarrow$ Top Navbar Layout (Mobile & Desktop Responsive):** Memberikan area layar yang lega untuk tampilan **Katalog Buku Visual Bergambar** (*cover card grid*) dan nyaman diakses langsung melalui ponsel pintar maupun komputer siswa.

### 8.1 Struktur Navigasi (Sitemap per Role)

* `/login` — Halaman masuk tunggal (`Username` + `Password`).

* **Internal Workspace — Sidebar Layout (`(dashboard)`)**

  * **Menu Khusus Admin (`/admin/...`)**

    * `/admin/dashboard` — Ringkasan metrik sistem, total akun, aktivitas terbaru.

    * `/admin/users` — Manajemen akun Petugas (`NIP`) & Siswa (`NIM`).

    * `/admin/settings` — Pengaturan durasi pinjam (7 hari), perpanjangan (3 hari), denda (`Rp500/hari`), dan maksimal denda (`Rp100.000`).

    * `/admin/audit-logs` — Tabel log aktivitas sistem dengan filter tanggal & aktor.

  * **Menu Operasional Petugas & Cadangan Admin (`/petugas/...`)**

    * `/petugas/dashboard` — Statistik sirkulasi hari ini, buku jatuh tempo, dan widget *Quick Exemplar Trace*.

    * `/petugas/sirkulasi` — **Layar Utama POS Sirkulasi** (Tab: *Peminjaman Cepat*, *Pengembalian Cepat*, *Permintaan Perpanjangan & Booking*).

    * `/petugas/tracing` — Halaman khusus Pelacakan Buku Tertukar (*Scan/Input Kode Eksemplar*).

    * `/petugas/katalog` — Manajemen Master Buku (form upload foto sampul + preview) & Kelola Eksemplar Fisik (`copy_code` + `custom_location`).

    * `/petugas/anggota` — Kelola akun Siswa & tombol **Cetak Kartu Anggota QR (PDF)**.

* **Portal Siswa — Top Navbar Layout (`(portal)`)**

  * `/siswa/katalog` — Beranda katalog visual bergambar (*cover grid*), pencarian buku, filter kategori, indikator stok & lokasi rak efektif, modal detail buku, dan tombol *Booking*.

  * `/siswa/pinjaman-saya` — Daftar buku yang sedang dipinjam, hitung mundur jatuh tempo, tombol *Ajukan Perpanjangan (+3 Hari)*, riwayat pinjam, dan rincian denda.

  * `/siswa/booking-saya` — Status reservasi buku aktif & batas waktu pengambilan.

  * `/siswa/kartu-digital` — Informasi profil siswa & tampilan QR Code anggota digital.

### 8.2 Wireframe Layar Utama 1: POS Sirkulasi Cepat (`/petugas/sirkulasi` — Sidebar Layout)

```
+-------------------+---------------------------------------------------------------+
|  SIPus-Sekolah    |  [ TAB: PEMINJAMAN ]  [ TAB: PENGEMBALIAN ]  [ PERPANJANGAN ] |
|  (Petugas/Admin)  +---------------------------------------------------------------+
|                   |  LANGKAH 1: IDENTITAS PEMINJAM (Auto-Focus)                   |
|  > Dashboard      |  +-------------------------------------------+ +------------+ |
|  > Sirkulasi *    |  | Scan QR Kartu / Ketik NIM Siswa... [Enter]| | Cari Nama  | |
|  > Pelacakan      |  +-------------------------------------------+ +------------+ |
|  > Katalog Buku   |  Siswa: BUDI SANTOSO (NIM: 231402099 | XII IPA 1) | Denda: Rp0|
|  > Data Siswa     +---------------------------------------------------------------+
|                   |  LANGKAH 2: SCAN / INPUT EKSEMPLAR BUKU (Tanpa batas jumlah)  |
|  ---------------- |  +-------------------------------------------+                |
|  [Menu Admin]     |  | Scan Barcode Eksemplar / Ketik Kode[Enter]|                |
|  - Akun Pengguna  |  +-------------------------------------------+                |
|  - Konfigurasi    |  Keranjang Peminjaman (2 Item):                               |
|  - Audit Log      |  1. BKU-2026-0041 | [Img] Laskar Pelangi     | Tempo: 01 Des  |
|                   |  2. BKU-2026-0118 | [Img] Algoritma Dasar    | Tempo: 01 Des  |
|                   |                                                               |
|                   |                        [ BATAL ]   [ SIMPAN PEMINJAMAN (F2) ] |
+-------------------+---------------------------------------------------------------+



```

### 8.3 Wireframe Layar Utama 2: Pelacakan Buku Tertukar (`/petugas/tracing`)

```
+-------------------+---------------------------------------------------------------+
|  SIPus-Sekolah    |  PELACAKAN & REKONSILIASI EKSEMPLAR BUKU (< 5 Detik)          |
|                   +---------------------------------------------------------------+
|  > Dashboard      |  +-----------------------------------------------+            |
|  > Sirkulasi      |  | Scan / Masukkan Kode Eksemplar Fisik...       | [LACAK]    |
|  > Pelacakan *    |  +-----------------------------------------------+            |
|  > Katalog Buku   |                                                               |
|  > Data Siswa     |  HASIL: BKU-2026-0041 — "Laskar Pelangi" (Rak: Rak A-02)      |
|                   |  +---------------------------------------------------------+  |
|                   |  | [FOTO]  STATUS: SEDANG DIPINJAM (BORROWED)              |  |
|                   |  | SAMPUL  Peminjam Asli : SITI AMINAH (231402045 | XI IPS)|  |
|                   |  |         Tgl Pinjam    : 18 Nov 2026 | Tempo: 25 Nov     |  |
|                   |  +---------------------------------------------------------+  |
|                   |  Riwayat 5 Peminjam Terakhir:                                 |
|                   |  1. Siti Aminah (231402045)   | 18 Nov 2026 - Belum Kembali   |
|                   |  2. Rizky Pratama (231402012) | 02 Nov 2026 - 08 Nov 2026     |
+-------------------+---------------------------------------------------------------+



```

### 8.4 Wireframe Layar Utama 3: Katalog Buku Visual Siswa (`/siswa/katalog` — Top Navbar)

```
+-----------------------------------------------------------------------------------+
|  SIPus-Sekolah (Portal Siswa)   |  [Katalog Buku*]  [Pinjaman Saya]  [Booking]    |
+-----------------------------------------------------------------------------------+
|  [ Cari judul buku, penulis, atau ISBN...          ]  [ Kategori: Semua v ] [Cari]|
+-----------------------------------------------------------------------------------+
|  +-----------------------+  +-----------------------+  +-----------------------+  |
|  |   [  FOTO SAMPUL  ]   |  |   [  FOTO SAMPUL  ]   |  |   [  FOTO SAMPUL  ]   |  |
|  |   (Rasio 3:4 Cover)   |  |   (Rasio 3:4 Cover)   |  |   (Rasio 3:4 Cover)   |  |
|  +-----------------------+  +-----------------------+  +-----------------------+  |
|  | Laskar Pelangi        |  | Bumi Manusia          |  | Algoritma Pemrograman |  |
|  | Andrea Hirata         |  | Pramoedya Ananta Toer |  | Rinaldi Munir         |  |
|  | Rak: Rak A-02         |  | Rak: Rak A-05         |  | Rak: Rak C-01         |  |
|  | Stok: 3 Tersedia      |  | Stok: 1 Tersedia      |  | Stok: 0 (Habis)       |  |
|  | [Detail]  [Booking]   |  | [Detail]  [Booking]   |  | [Detail]  [Habis]     |  |
|  +-----------------------+  +-----------------------+  +-----------------------+  |
+-----------------------------------------------------------------------------------+



```

### 8.5 Desain Kartu Anggota QR Code (`CR-001` — Ekspor PDF Ukuran 85.6mm × 53.98mm)

```
+-------------------------------------------------------+
|  [LOGO SEKOLAH]   KARTU ANGGOTA PERPUSTAKAAN          |
|                   SIPus-Sekolah                       |
+-----------------------------------+-------------------+
|  Nama   : BUDI SANTOSO            |                   |
|  NIM    : 231402099               |    [ QR CODE ]    |
|  Kelas  : XII IPA 1               |   (231402099)     |
|  Status : Anggota Aktif           |                   |
|                                   |  Scan saat pinjam |
+-----------------------------------+-------------------+



```

## 9. Non-Functional Requirements (NFR)

1. **Performance (Kecepatan Respon):**

   * *Query* pencarian kode eksemplar (`copy_code`) dan pencarian NIM wajib dieksekusi di bawah **300 ms** di sisi server (menggunakan *B-Tree Index* PostgreSQL) agar total alur interaksi UI memenuhi target **< 5 detik** (pelacakan) dan **< 15 detik** (transaksi sirkulasi).

   * Gambar sampul buku dioptimalkan dengan format modern (`WebP`/kompresi klien maksimal 2 MB) dan *lazy loading* agar katalog siswa tetap ringan dimuat.

2. **Security (Keamanan Data):**

   * Password tidak pernah disimpan dalam *plain-text* (wajib menggunakan `bcryptjs` dengan *salt rounds* minimal 10).

   * Perlindungan rute menggunakan **Next.js Middleware** (`src/middleware.ts`) yang memvalidasi token sesi Auth.js v5 dan `role` pada setiap permintaan halaman maupun *Server Action*.

   * Validasi tipe MIME (`image/jpeg`, `image/png`, `image/webp`) dan ukuran file pada saat unggah foto sampul buku ke Supabase Storage.

   * Mencegah *SQL Injection* melalui parameterized queries dari **Prisma ORM v6**.

3. **Reliability & Availability:**

   * Target ketersediaan sistem **99,5%** selama jam operasional sekolah (07.00 – 16.00 WIB), didukung oleh infrastruktur *serverless* Vercel dan *automated daily backup* dari Supabase.

4. **Usability & Ergonomics:**

   * Semua aksi transaksi utama pada layar Petugas dapat diselesaikan tanpa harus berpindah tangan dari *barcode scanner* ke *mouse* (mendukung navigasi `Enter` dan *shortcut* keyboard).

## 10. Rencana Struktur Folder Proyek Next.js (Implementation Blueprint)

```
sipus-sekolah/
├── prisma/
│   ├── schema.prisma              # Definisi tabel PostgreSQL v16/17 (Supabase)
│   └── seed.ts                    # Seeder akun default admin (admin / admin123) & system_configs
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   └── login/page.tsx     # Halaman login tunggal (admin / NIP / NIM)
│   │   ├── (dashboard)/           # ROUTE GROUP: SIDEBAR LAYOUT (Admin & Petugas)
│   │   │   ├── layout.tsx         # Komponen Sidebar dinamis (Menu Admin + Cadangan Petugas)
│   │   │   ├── admin/             # Dashboard Admin, manajemen akun, config denda, audit logs
│   │   │   └── petugas/           # POS Sirkulasi, tracing eksemplar, katalog + upload cover, cetak kartu QR
│   │   ├── (portal)/              # ROUTE GROUP: TOP NAVBAR LAYOUT (Khusus Siswa)
│   │   │   ├── layout.tsx         # Komponen Top Navbar responsif
│   │   │   └── siswa/             # Katalog visual bergambar, pinjaman saya, perpanjangan, booking
│   │   └── api/
│   │       ├── auth/[...nextauth]/route.ts # Handler Auth.js v5
│   │       └── cards/[nim]/route.ts        # Generator PDF Kartu Anggota QR Code (CR-001)
│   ├── actions/                   # Next.js Server Actions (sirkulasi, buku, akun, reservasi)
│   ├── components/
│   │   ├── ui/                    # Komponen dasar shadcn/ui (Sidebar, Button, Input, Table, Dialog)
│   │   ├── barcode-input.tsx      # Komponen input khusus auto-focus barcode scanner
│   │   ├── cover-upload.tsx       # Komponen upload & preview foto sampul ke Supabase Storage
│   │   └── member-card-pdf.tsx    # Template dokumen PDF ukuran kartu ID CR80
│   ├── lib/
│   │   ├── prisma.ts              # Singleton client Prisma ORM v6
│   │   ├── supabase.ts            # Client Supabase Storage v2 (bucket: book-covers)
│   │   ├── auth.ts                # Konfigurasi Auth.js v5 & helper RBAC
│   │   ├── fine-calculator.ts     # Logika kalkulasi denda Rp500/hari (Max Rp100.000)
│   │   └── audit.ts               # Helper pencatatan audit_logs otomatis
│   └── middleware.ts              # Proteksi rute berbasis role (ADMIN, PETUGAS, SISWA)
└── package.json



```