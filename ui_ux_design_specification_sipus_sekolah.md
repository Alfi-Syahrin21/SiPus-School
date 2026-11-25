# UI/UX DESIGN & ROUTING SPECIFICATION DOCUMENT

## Sistem Informasi Perpustakaan Sekolah (SIPus-Sekolah)

| Informasi Dokumen | Detail | 
| ----- | ----- | 
| **Referensi PRD** | `SIPUS-SCH-2026` (v1.4) | 
| **Versi Dokumen UI** | 2.1 (Synced with PRD v1.4 — Route Map & Screen-by-Screen UI Blueprint) | 
| **Design Stack** | Tailwind CSS v4.x, shadcn/ui, Lucide Icons, Next.js App Router | 
| **Target Resolusi** | Desktop-First (`1280px+`) untuk Workspace Staf; Mobile-First (`360px - 1440px`) untuk Portal Siswa | 

## 1. Design System & Token Visual

### 1.1 Palet Warna Fungsional (Semantic Color Palette)

Menggunakan skema warna netral yang bersih agar tidak melelahkan mata petugas saat bekerja berjam-jam, dipadukan dengan warna status yang kontras untuk pembacaan kilat (< 5 detik).

| Token Peran | Kelas Tailwind CSS | Kode Hex | Penggunaan Antarmuka | 
| ----- | ----- | ----- | ----- | 
| **Primary Brand** | `slate-900` / `blue-700` | `#0F172A` / `#1D4ED8` | Tombol aksi utama, header kartu anggota, *active navigation state*. | 
| **Surface / Background** | `slate-50` & `white` | `#F8FAFC` & `#FFFFFF` | Latar belakang kanvas aplikasi (`slate-50`) dan permukaan kartu/tabel (`white`). | 
| **Scanner Focus Ring** | `emerald-500` | `#10B981` | Indikator *auto-focus* aktif pada kolom input *USB Barcode/QR Scanner*. | 
| **Status: AVAILABLE** | `emerald-100` / `emerald-800` | `#D1FAE5` / `#065F46` | Badge stok buku tersedia di katalog siswa dan manajemen eksemplar. | 
| **Status: BORROWED** | `sky-100` / `sky-800` | `#E0F2FE` / `#075985` | Badge buku sedang dipinjam aktif. | 
| **Status: RESERVED** | `amber-100` / `amber-800` | `#FEF3C7` / `#92400E` | Badge buku di-*booking* siswa (terkunci 24 jam) & banner mode cadangan Admin. | 
| **Status: OVERDUE / FINE** | `rose-100` / `rose-800` | `#FFE4E6` / `#9F1239` | Peringatan keterlambatan, nominal denda aktif, dan kondisi buku `HILANG`/`RUSAK`. | 

### 1.2 Tipografi & Ergonomi

* **Font Utama (UI & Teks):** `Plus Jakarta Sans` atau `Inter`.

* **Font Monospace (Kode & Angka):** `JetBrains Mono` atau `Geist Mono` — **Wajib** digunakan untuk menampilkan `NIM`, `NIP`, `copy_code` (`BKA-0001`), kode transaksi (`TRX-...`), dan nominal denda agar digit mudah dibedakan (misal angka `0` dan huruf `O`).

* **Zero-Mouse & Audio Feedback:** Mendukung *USB Barcode/QR Scanner* (*auto-focus* + `Enter`), *shortcut* keyboard (`F2`, `Esc`), serta umpan balik suara via Web Audio API (*beep* tinggi saat sukses, *beep* ganda rendah saat gagal).

## 2. Peta Lengkap Route Aplikasi (Complete Route Map)

Aplikasi tidak menggunakan *landing page* publik. Begitu pengguna membuka domain aplikasi (`/`), sistem langsung mengarahkan ke halaman login atau ke *dashboard* sesuai sesi aktif.

```
/ (Root Entry)
├── [Belum Login] ──────────────────────────> /login
└── [Sudah Login]
    ├── role: ADMIN   ──────────────────────> /admin/dashboard
    ├── role: PETUGAS ──────────────────────> /petugas/dashboard
    └── role: SISWA   ──────────────────────> /siswa/katalog
```

### Tabel Daftar Seluruh Route & Hak Akses

| Route URL | Route Group | Akses Role | Nama Halaman & Fungsi Utama | 
| ----- | ----- | ----- | ----- | 
| `/` | Root | Publik | *Auto-Redirect* ke `/login` (jika belum login) atau *dashboard* sesuai role. | 
| `/login` | `(auth)` | Publik | **Halaman Login Tunggal** (menggunakan `admin`, `NIP`, atau `NIM`). | 
| `/admin/dashboard` | `(dashboard)` | `ADMIN` | **Dashboard Tata Kelola Admin** (KPI sistem, tren sirkulasi, audit terbaru). | 
| `/admin/users` | `(dashboard)` | `ADMIN` | **Manajemen Akun Petugas & Siswa** (CRUD akun, aktif/nonaktif, reset password). | 
| `/admin/settings` | `(dashboard)` | `ADMIN` | **Konfigurasi Kebijakan Sistem** (durasi pinjam, perpanjangan, tarif & maks denda). | 
| `/admin/audit-logs` | `(dashboard)` | `ADMIN` | **Audit Log Sistem** (riwayat aktivitas kritis + inspeksi detail JSON). | 
| `/petugas/dashboard` | `(dashboard)` | `PETUGAS`, `ADMIN` | **Dashboard Operasional Harian** (ringkasan sirkulasi hari ini & *Quick Trace*). | 
| `/petugas/sirkulasi` | `(dashboard)` | `PETUGAS`, `ADMIN` | **POS Sirkulasi Kilat** (Peminjaman < 15 detik, Pengembalian, Perpanjangan/Booking). | 
| `/petugas/tracing` | `(dashboard)` | `PETUGAS`, `ADMIN` | **Pelacakan Buku Tertukar** (*Exemplar Lookup* < 5 detik & riwayat peminjam). | 
| `/petugas/katalog` | `(dashboard)` | `PETUGAS`, `ADMIN` | **Manajemen Master Buku** (daftar judul, pencarian, tambah/edit buku + upload sampul). | 
| `/petugas/katalog/[bookId]` | `(dashboard)` | `PETUGAS`, `ADMIN` | **Detail Buku & Kelola Eksemplar Fisik** (CRUD `copy_code`, kondisi, rak khusus). | 
| `/petugas/anggota` | `(dashboard)` | `PETUGAS`, `ADMIN` | **Data Anggota Siswa & Cetak Kartu QR** (CRUD siswa & ekspor PDF CR80). | 
| `/siswa/katalog` | `(portal)` | `SISWA` | **Katalog Visual Buku** (grid bergambar, filter kategori, stok & lokasi rak). | 
| `/siswa/katalog/[bookId]` | `(portal)` | `SISWA` | **Detail Buku & Ketersediaan Unit** (sinopsis lengkap, tabel unit, tombol *Booking*). | 
| `/siswa/pinjaman-saya` | `(portal)` | `SISWA` | **Pinjaman Aktif, Riwayat & Denda** (hitung mundur tempo & ajukan perpanjangan +3 hari). | 
| `/siswa/booking-saya` | `(portal)` | `SISWA` | **Daftar Reservasi / Booking** (status unit terkunci & hitung mundur batas ambil 24 jam). | 
| `/siswa/kartu-digital` | `(portal)` | `SISWA` | **Kartu Anggota Digital QR** (QR Code NIM layar penuh untuk di-scan di meja petugas). | 

## 3. Rincian Tampilan Per Route

### 3.1 Route: `/login` — Halaman Login Langsung

* **Tujuan:** Pintu masuk tunggal yang langsung muncul saat aplikasi dibuka.

* **Tata Letak:** *Split-Screen* 50:50 pada layar Desktop (`>= 1024px`). Pada layar Tablet/Mobile (`< 1024px`), panel kiri disembunyikan sehingga langsung menampilkan kartu form login di tengah layar dengan latar `slate-50`.

* **Komponen Detail:**

  * **Panel Kiri (Branding & Info Sekolah — Desktop Only):** Latar gradien gelap (`slate-900` ke `blue-950`), Logo Sekolah, judul *"SIPus-Sekolah"*, ringkasan jam operasional perpustakaan, dan panduan singkat format kredensial (*Siswa: gunakan NIM • Petugas: gunakan NIP*).

  * **Panel Kanan (Form Autentikasi):**

    * Header: *"Selamat Datang Kembali"* & subteks *"Masuk ke akun perpustakaan Anda"*.

    * Field `Username`: Input *auto-focus* dengan ikon `User` dan placeholder `"Contoh: 231402099 (NIM) atau NIP"`.

    * Field `Password`: Input password dengan ikon `Lock` dan tombol `Eye / EyeOff` di sisi kanan.

    * Tombol Submit: Lebar penuh (`w-full`), teks `"Masuk ke Sistem"`, berubah menjadi spinner `"Memverifikasi..."` saat proses autentikasi berlangsung.

    * Alert Error: Kotak merah lembut (`rose-50`) di atas tombol jika username/password salah atau akun berstatus nonaktif.

```
+---------------------------------------+---------------------------------------+
|  [PANEL KIRI - DESKTOP ONLY]          |  [PANEL KANAN - FORM LOGIN]           |
|  Bg: Slate-900 / Academic Blue        |  Bg: White                            |
|                                       |                                       |
|  [LOGO SEKOLAH]                       |        [ICON BUKU]                    |
|  SIPus-Sekolah                        |        Masuk ke SIPus-Sekolah         |
|  Sistem Informasi Perpustakaan        |        Gunakan NIM, NIP, atau Admin   |
|                                       |                                       |
|  "Membaca adalah jembatan ilmu."      |  Username                             |
|                                       |  +---------------------------------+  |
|  Panduan Login:                       |  | [User] Masukkan NIM / NIP...    |  |
|  • Siswa   : Gunakan NIM              |  +---------------------------------+  |
|  • Petugas : Gunakan NIP              |                                       |
|  • Admin   : Gunakan Username Admin   |  Password                             |
|                                       |  +---------------------------------+  |
|                                       |  | [Lock] ••••••••           [Eye] |  |
|                                       |  +---------------------------------+  |
|                                       |                                       |
|                                       |  +---------------------------------+  |
|                                       |  |       MASUK KE SISTEM  ->       |  |
|                                       |  +---------------------------------+  |
+---------------------------------------+---------------------------------------+

```

### 3.2 Shell Layout `(dashboard)` — Bingkai Kerja Admin & Petugas

Semua route di bawah `/admin/*` dan `/petugas/*` dibungkus oleh shell *Sidebar* ini:

* **Top Alert Banner (Khusus `role === 'ADMIN'`):** Pita tipis berwarna kuning amber (`bg-amber-100 text-amber-900 border-b border-amber-300`) di bagian paling atas layar bertuliskan: *"Mode Superuser Cadangan Aktif — Setiap transaksi operasional akan dicatat atas nama Admin di Audit Log."*

* **Sidebar Kiri (Lebar `260px`, bisa di-*collapse* menjadi `72px`):**

  * Bagian Atas: Logo & Nama Sekolah.

  * Grup Menu Utama (`Operasional`): Dashboard, Sirkulasi (POS), Pelacakan Buku, Katalog & Stok, Data Siswa & QR.

  * Grup Menu Admin (`Tata Kelola` — *Accordion Collapsible*, hanya muncul jika `role === 'ADMIN'`): Dashboard Admin, Akun Pengguna, Konfigurasi Sistem, Audit Log.

  * Bagian Bawah (*Footer Sidebar*): Kartu profil ringkas pengguna yang sedang login (`Nama`, `Role Badge`, `NIP/Username`) + tombol **Keluar (`Logout`)**.

* **Header Konten (Tinggi `64px`):** Menampilkan *Breadcrumb* halaman aktif di sisi kiri dan jam digital *real-time* di sisi kanan (berguna untuk referensi waktu transaksi meja petugas).

### 3.3 Rincian Route Khusus Admin (`/admin/...`)

#### A. Route: `/admin/dashboard`

* **Baris 1 (4 Kartu Statistik KPI):**

  1. *Total Judul & Eksemplar* (misal: `1.240 Judul` / `3.850 Eksemplar`).

  2. *Sedang Dipinjam* (misal: `142 Eksemplar`, `12 Terlambat`).

  3. *Pengguna Aktif* (misal: `812 Siswa`, `4 Petugas`).

  4. *Denda Terkumpul Bulan Ini* (misal: `Rp85.500`).

* **Baris 2 (2 Kolom Asimetris 65% : 35%):**

  * **Kiri (Grafik Batang Sirkulasi 7 Hari Terakhir):** Perbandingan jumlah peminjaman vs pengembalian harian.

  * **Kanan (Log Aktivitas Terbaru):** 5 baris *audit log* terakhir beserta tombol `"Lihat Semua Audit Log ->"` yang mengarah ke `/admin/audit-logs`.

#### B. Route: `/admin/users`

* **Header & Kontrol:** Tab filter peran (`Semua Akun`, `Petugas (NIP)`, `Siswa (NIM)`), kolom pencarian nama/username, dan tombol utama **"+ Tambah Akun Baru"**.

* **Tabel Pengguna:** Kolom `Nama Lengkap`, `Username (NIP/NIM)`, `Peran (Badge)`, `Kelas` (khusus siswa), `Status (Switch Aktif/Nonaktif)`, dan menu aksi (`Edit Profil`, `Reset Password`).

* **Modal Tambah/Edit Akun:** Form memilih peran (`PETUGAS` atau `SISWA`), input `NIP/NIM`, `Nama Lengkap`, `Kelas` (muncul dinamis jika peran = Siswa), dan `Password Awal`.

#### C. Route: `/admin/settings`

* **Tata Letak:** Form kartu terpusat (`max-w-3xl`) dibagi menjadi 2 bagian:

  1. **Kebijakan Peminjaman & Reservasi:** Input angka untuk `Durasi Pinjam Default (Hari)` (`7`), `Durasi Perpanjangan (Hari)` (`3`), dan `Batas Waktu Ambil Booking (Jam)` (`24`).

  2. **Kebijakan Denda Keterlambatan:** Input mata uang untuk `Tarif Denda per Hari (Rp)` (`500`) dan `Batas Maksimal Denda per Buku (Rp)` (`100000`).

* **Footer Form:** Tombol `"Simpan Konfigurasi"` yang memicu dialog konfirmasi karena perubahan akan langsung berdampak pada perhitungan transaksi berikutnya.

#### D. Route: `/admin/audit-logs`

* **Filter Bar:** *Date Range Picker* (Tanggal Mulai – Akhir), Dropdown `Aktor (Admin/Petugas)`, dan Dropdown `Jenis Aksi` (`CREATE_LOAN`, `RETURN_BOOK`, `UPDATE_CONFIG`, `CREATE_USER`, dll).

* **Tabel Kronologis:** Menampilkan `Waktu (WIB)`, `Nama Aktor & Role`, `Aksi (Badge)`, `Target Entitas`, dan tombol **"Detail JSON"** yang membuka *side-sheet/drawer* berisi payload `details (JSONB)` sebelum & sesudah perubahan.

### 3.4 Rincian Route Operasional Petugas & Admin (`/petugas/...`)

#### A. Route: `/petugas/dashboard`

* **Widget Pencarian Kilat (*Quick Exemplar Lookup*):** Kotak input besar di bagian atas dashboard untuk langsung melacak barcode buku tertukar dan meneruskannya ke `/petugas/tracing?code=...`.

* **3 Kartu Ringkasan Harian:** *Peminjaman Hari Ini*, *Pengembalian Hari Ini*, dan *Antrean Booking / Perpanjangan Menunggu*.

* **Tabel Daftar Jatuh Tempo Hari Ini & Terlambat:** Menampilkan daftar siswa yang bukunya jatuh tempo hari ini atau sudah melewati batas waktu agar petugas dapat melakukan tindak lanjut.

#### B. Route: `/petugas/sirkulasi` (Layar Utama POS)

* **Navigasi Tab Atas:** `[1. Peminjaman Cepat]` | `[2. Pengembalian]` | `[3. Booking & Perpanjangan (Badge)]`.

* **Tampilan Tab 1 (Peminjaman):**

  * Kolom Kiri (`40%`): Input *auto-focus* `NIM / Scan QR Siswa` dengan ring hijau (`emerald-500`). Setelah dipindai, muncul kartu profil siswa (Nama, NIM, Kelas, jumlah pinjaman aktif, dan status denda/keterlambatan — siswa yang punya tunggakan denda atau buku terlambat diblokir dari peminjaman buku reguler, kecuali **Buku Paket Belajar**).

  * Kolom Kanan (`60%`): Input *auto-focus* kedua `Scan Barcode Eksemplar`. Setiap buku yang di-scan masuk ke daftar keranjang (menampilkan thumbnail sampul, judul, `copy_code`, lokasi rak, dan tanggal jatuh tempo otomatis `+7 hari`). Tombol besar di bawah: **`[F2] SIMPAN PEMINJAMAN`**.

* **Tampilan Tab 2 (Pengembalian):**

  * Input tunggal besar di tengah atas: `Scan Barcode Eksemplar yang Dikembalikan`.

  * Muncul kartu detail peminjaman. Jika tepat waktu, tombol konfirmasi berwarna hijau (`"Konfirmasi Pengembalian"`). Jika terlambat, muncul panel merah berisi rincian keterlambatan (`hari × Rp500`, maks `Rp100.000`) dan *checkbox* wajib `"Denda tunai telah diterima"` sebelum tombol konfirmasi aktif.

* **Tampilan Tab 3 (Antrean Booking & Pantauan Perpanjangan):**

  * Terbagi 2 sub-tabel: Daftar *Booking* Aktif (menjalankan *lazy expiry check* 24 jam, tombol `"Proses Jadi Pinjaman"` yang otomatis mengisi form peminjaman, atau `"Batalkan"`) dan Daftar Pantauan Perpanjangan Otomatis `+3 Hari` (riwayat terbaru perpanjangan yang disetujui otomatis oleh sistem sesuai syarat).

#### C. Route: `/petugas/tracing`

* **Input Bar Utama:** Kolom scan/ketik `copy_code` (`BKA-XXXX`) dengan tombol `"Lacak (< 5 Detik)"`.

* **Panel Hasil (2 Kolom):**

  * **Kiri:** Foto sampul buku, judul, status sirkulasi saat ini (`AVAILABLE`/`BORROWED`/`RESERVED`), lokasi rak efektif (dengan penanda warna khusus jika menggunakan `custom_location`), serta kotak sorotan identitas **Peminjam Aktif Saat Ini**.

  * **Kanan:** *Vertical Timeline* berisi **5 riwayat peminjam terakhir** dari eksemplar fisik tersebut lengkap dengan waktu pinjam, waktu kembali, dan status penyelesaian.

#### D. Route: `/petugas/katalog`

* **Toolbar Atas:** Search bar (Judul/Penulis/ISBN), Filter Kategori, Filter Rak, dan tombol utama **"+ Tambah Master Buku"**.

* **Tabel Master Buku:** Kolom `Sampul` (`40x54px`), `Judul & Penulis`, `Kategori`, `Rak Utama`, `Ketersediaan` (misal badge hijau `3 dari 4 Tersedia`), dan tombol aksi:

  * `"Kelola Eksemplar"` $\rightarrow$ navigasi ke `/petugas/katalog/[bookId]`.

  * `"Edit"` $\rightarrow$ membuka Modal Edit Master Buku.

  * `"Hapus"` $\rightarrow$ dialog konfirmasi hapus buku.

* **Modal Tambah/Edit Master Buku:** Terdiri dari area unggah foto sampul (*drag & drop* JPG/PNG/WebP maks. 2 MB dengan *live preview* rasio `3:4`, *fallback* placeholder abu-abu jika kosong) dan form metadata lengkap (`Judul`, `Penulis`, `Penerbit`, `Tahun Terbit`, `ISBN`, `Kategori`, *checkbox* `Buku Paket Belajar (Dikecualikan dari blokir denda)`, `Lokasi Rak Utama`, `Sinopsis`).

#### E. Route: `/petugas/katalog/[bookId]` (Detail Master Buku & Eksemplar Fisik)

* **Header Buku:** Kartu ringkasan informasi master buku (sampul ukuran sedang, judul, penulis, ISBN, rak utama, badge `Buku Paket` jika aktif, dan tombol `"<- Kembali ke Katalog"`).

* **Bagian Manajemen Eksemplar Fisik (`book_copies`):**

  * Tombol **"+ Tambah Unit Eksemplar Baru"** (membuka modal input `copy_code` unik format `BKA-0001` lengkap dengan tombol **"Generate Kode Otomatis"**, kondisi `BAIK/RUSAK_RINGAN/HILANG`, dan input opsional `custom_location` untuk rak khusus) serta tombol **"Cetak Label Barcode"** untuk mencetak stiker kode eksemplar siap tempel.

  * **Tabel Daftar Eksemplar:** Menampilkan semua unit fisik untuk judul buku ini beserta `Kode Barcode (Monospace)`, `Lokasi Efektif` (menampilkan badge `Rak Khusus` jika `custom_location` terisi), `Kondisi Fisik`, `Status Sirkulasi`, dan tombol `"Lacak Riwayat"` (mengarah ke `/petugas/tracing?code=...`) serta `"Edit Unit"`.

#### F. Route: `/petugas/anggota`

* **Toolbar Atas:** Filter `Kelas/Jurusan`, Search bar `Nama / NIM`, dan tombol **"+ Daftarkan Siswa Baru"**.

* **Tabel Siswa:** Kolom `NIM (Monospace)`, `Nama Lengkap`, `Kelas`, `Status Pinjaman` (misal: `2 Buku Aktif`), dan kolom aksi:

  * **Tombol `[QR] Kartu Anggota`:** Membuka modal pratinjau kartu ID standar CR80 (`85.6mm × 53.98mm`) beridentitas **"Perpustakaan Sekolah"** yang memuat Nama Siswa, NIM, Kelas, dan QR Code `NIM`, disertai tombol **"Unduh PDF Siap Cetak"**.

  * **Tombol `Reset Password` & `Edit`**.

### 3.5 Shell Layout `(portal)` — Bingkai Portal Mandiri Siswa

Semua route di bawah `/siswa/*` menggunakan tata letak responsif berikut:

* **Top Navbar (Sticky Top):**

  * Kiri: Logo & nama `"SIPus-Sekolah"`.

  * Tengah (Desktop): Menu navigasi `Katalog Buku`, `Pinjaman Saya` (dengan badge jumlah pinjaman aktif), `Booking Saya`.

  * Kanan: Tombol ikon cepat **`[QR] Kartu Digital`** (membuka modal QR Code instan di layar mana pun), profil singkat siswa (`Nama • Kelas`), dan tombol `Keluar`.

* **Bottom Navigation Bar (Mobile `< 768px`):** Navigasi 4 tab tetap di bagian bawah layar (`Katalog`, `Pinjaman`, `Booking`, `Kartu QR`) agar mudah dijangkau ibu jari.

### 3.6 Rincian Route Portal Siswa (`/siswa/...`)

#### A. Route: `/siswa/katalog`

* **Area Pencarian & Filter:** Input pencarian lebar penuh (`"Cari judul buku, penulis, atau kata kunci..."`), barisan *chip/pill* kategori yang bisa digeser horizontal (`Semua`, `Fiksi`, `Sains`, `Sejarah`, `Teknologi`, `Biografi`), dan *toggle switch* `"Tampilkan hanya stok tersedia"`.

* **Grid Katalog Visual:** Grid kartu (`2 kolom` di Mobile, `3 kolom` di Tablet, `4 kolom` di Desktop).

  * Setiap kartu menampilkan: Foto sampul rasio `3:4` (atau placeholder abu-abu bawaan jika kosong), badge stok di pojok gambar (`Tersedia: 3` hijau atau `Stok Habis` abu-abu) serta badge `Buku Paket` jika berlaku, Judul (maks. 2 baris), Penulis, kode lokasi rak (`Rak A-02`), serta dua tombol: **`Detail`** (ke `/siswa/katalog/[bookId]`) dan **`Booking`** (membuka dialog konfirmasi reservasi cepat — diblokir jika siswa punya denda/terlambat, kecuali Buku Paket Belajar).

#### B. Route: `/siswa/katalog/[bookId]`

* **Tata Letak:** 2 kolom pada desktop (Kiri: Sampul buku resolusi penuh + badge lokasi rak utama; Kanan: Judul, Penulis, Penerbit, Tahun, ISBN, Sinopsis lengkap, dan tombol utama **"Booking Buku Ini (Kunci 24 Jam)"**).

* **Tabel Ketersediaan Eksemplar:** Menampilkan daftar setiap unit fisik beserta lokasi rak masing-masing (misal: `Unit #1 - Rak A-02 - Tersedia`, `Unit #2 - Rak Cadangan - Dipinjam`).

#### C. Route: `/siswa/pinjaman-saya`

* **Tab 1: Sedang Dipinjam:**

  * Daftar kartu buku yang sedang dipinjam siswa. Tiap kartu memuat thumbnail sampul, tanggal pinjam, tanggal jatuh tempo, dan **indikator visual sisa waktu**:

    * *Hijau:* Sisa > 2 hari.

    * *Kuning:* Sisa 1–2 hari (pengingat segera kembali).

    * *Merah:* Terlambat — menampilkan nominal denda berjalan (`Hari × Rp500`, maks. `Rp100.000`) dengan catatan *"Bayar tunai di meja petugas saat pengembalian"*.

  * **Tombol Aksi Perpanjangan:** Tombol `"Perpanjang (+3 Hari)"` aktif jika belum pernah diperpanjang (`extended_count === 0`), belum jatuh tempo, dan tidak sedang di-*booking* siswa lain — langsung disetujui otomatis saat ditekan.

* **Tab 2: Riwayat Peminjaman:** Daftar buku yang pernah dipinjam dan sudah dikembalikan beserta status pelunasan denda (jika pernah terlambat).

#### D. Route: `/siswa/booking-saya`

* **Daftar Reservasi Aktif:** Menampilkan buku yang sedang di-*booking* oleh siswa, kode unit eksemplar yang dikunci (`copy_code`), lokasi rak buku tersebut, serta **hitung mundur sisa waktu pengambilan** (dari batas 24 jam).

* **Aksi:** Tombol `"Batalkan Booking"` jika siswa batal meminjam, serta instruksi: *"Tunjukkan Kartu Digital QR Anda kepada petugas perpustakaan sebelum batas waktu habis."*

#### E. Route: `/siswa/kartu-digital`

* **Tampilan Khusus Pemindaian Cepat:** Kartu anggota digital beridentitas **"Perpustakaan Sekolah"** dengan kontras tinggi (latar putih murni di sekitar QR Code) yang memuat Nama Siswa, NIM, Kelas, Status Keanggotaan Aktif, dan **QR Code `NIM` berukuran besar (`220px × 220px`)**.

* **Fitur Pendukung:** Tombol **"Unduh PDF Kartu (CR80)"** agar siswa dapat mengunduh dan mencetak kartunya sendiri, serta keterangan instruksi di bawah QR Code agar siswa menaikkan kecerahan layar ponsel saat memindai di meja sirkulasi.
