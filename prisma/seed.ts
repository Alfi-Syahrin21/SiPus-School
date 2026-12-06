import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient, Role, CopyStatus, CopyCondition } from '@prisma/client';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const BOOK_COVERS_BUCKET = 'book-covers';

function getMimeType(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  return 'image/jpeg';
}

function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

async function uploadSeedCover(
  supabase: SupabaseClient | null,
  coverFile: string | undefined,
  title: string
): Promise<string | null> {
  if (!supabase || !coverFile) return null;

  const fullPath = path.join(process.cwd(), 'Cover', coverFile);
  if (!fs.existsSync(fullPath)) {
    console.warn(`⚠️ File sampul tidak ditemukan: ${fullPath}`);
    return null;
  }

  const ext = path.extname(coverFile).toLowerCase() || '.jpg';
  const storagePath = `covers/seed-${slugifyTitle(title)}${ext}`;
  const buffer = fs.readFileSync(fullPath);

  const { error } = await supabase.storage
    .from(BOOK_COVERS_BUCKET)
    .upload(storagePath, buffer, {
      contentType: getMimeType(coverFile),
      upsert: true,
    });

  if (error) {
    console.warn(`⚠️ Gagal upload sampul "${coverFile}": ${error.message}`);
    return null;
  }

  const { data } = supabase.storage.from(BOOK_COVERS_BUCKET).getPublicUrl(storagePath);
  return data.publicUrl;
}

async function main() {
  console.log('🌱 Memulai proses seeding ulang SIPus-Sekolah (24 Master Buku + Sampul Supabase)...');

  // 1. Konfigurasi Sistem Default
  const configs = [
    {
      key: 'loan_duration_days',
      value: '7',
      description: 'Durasi standar peminjaman buku reguler (dalam hari)',
    },
    {
      key: 'extension_days',
      value: '3',
      description: 'Tambahan hari untuk 1x perpanjangan peminjaman',
    },
    {
      key: 'fine_per_day',
      value: '500',
      description: 'Tarif denda keterlambatan per hari (Rupiah)',
    },
    {
      key: 'max_fine_amount',
      value: '100000',
      description: 'Batas maksimal denda per item peminjaman (Rupiah)',
    },
    {
      key: 'booking_expiry_hours',
      value: '24',
      description: 'Batas waktu pengambilan buku hasil reservasi/booking (dalam jam)',
    },
    {
      key: 'max_active_bookings',
      value: '2',
      description: 'Batas maksimal booking buku aktif bersamaan per siswa',
    },
    {
      key: 'student_majors',
      value: 'MIPA,IPS',
      description: 'Daftar pilihan jurusan siswa (pisahkan dengan koma)',
    },
    {
      key: 'student_class_groups',
      value: '1,2,3,4,5,6,7,8',
      description: 'Daftar pilihan lokal kelas siswa (pisahkan dengan koma)',
    },
  ];

  for (const cfg of configs) {
    await prisma.systemConfig.upsert({
      where: { key: cfg.key },
      update: { description: cfg.description },
      create: cfg,
    });
  }
  console.log('✅ Konfigurasi sistem berhasil di-seed.');

  // 2. Seed Data Akun (Default password akun baru = username)
  const adminPassword = await bcrypt.hash('admin123', 10);
  const staffPassword = await bcrypt.hash('198501012010011001', 10);
  const student1Password = await bcrypt.hash('231402028', 10);
  const student2Password = await bcrypt.hash('231402029', 10);
  const student3Password = await bcrypt.hash('231402030', 10);

  await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      passwordHash: adminPassword,
      fullName: 'Administrator Sistem',
      role: Role.ADMIN,
    },
  });

  await prisma.user.upsert({
    where: { username: '198501012010011001' },
    update: {},
    create: {
      username: '198501012010011001',
      passwordHash: staffPassword,
      fullName: 'Budi Santoso, S.Pust',
      role: Role.PETUGAS,
    },
  });

  await prisma.user.upsert({
    where: { username: '231402028' },
    update: { entryYear: 2024, major: 'MIPA', classGroup: '1', className: 'XII MIPA 1' },
    create: {
      username: '231402028',
      passwordHash: student1Password,
      fullName: 'Alfi Syahrin',
      role: Role.SISWA,
      entryYear: 2024,
      major: 'MIPA',
      classGroup: '1',
      className: 'XII MIPA 1',
    },
  });

  await prisma.user.upsert({
    where: { username: '231402029' },
    update: { entryYear: 2025, major: 'IPS', classGroup: '2', className: 'XI IPS 2' },
    create: {
      username: '231402029',
      passwordHash: student2Password,
      fullName: 'Siti Aminah',
      role: Role.SISWA,
      entryYear: 2025,
      major: 'IPS',
      classGroup: '2',
      className: 'XI IPS 2',
    },
  });

  await prisma.user.upsert({
    where: { username: '231402030' },
    update: { entryYear: 2026, major: 'MIPA', classGroup: '4', className: 'X MIPA 4' },
    create: {
      username: '231402030',
      passwordHash: student3Password,
      fullName: 'Rizky Pratama',
      role: Role.SISWA,
      entryYear: 2026,
      major: 'MIPA',
      classGroup: '4',
      className: 'X MIPA 4',
    },
  });
  console.log('✅ Akun default & sampel siswa siap.');

  // 3. Hapus 6 master buku yang dikecualikan (jika ada di DB & belum memiliki riwayat peminjaman)
  const removedTitles = [
    'Sejarah Nasional Indonesia Jilid 1',
    'Riwayat Sang Kala (A Brief History of Time)',
    'Algoritma dan Pemrograman dalam Bahasa C & C++',
    'Belajar Dasar Pemrograman Web Modern',
    'Kamus Besar Bahasa Indonesia (KBBI) Edisi V',
    'Habibie & Ainun',
  ];

  for (const title of removedTitles) {
    const target = await prisma.book.findFirst({
      where: { title },
      include: {
        copies: {
          include: {
            _count: { select: { loanItems: true, reservations: true } },
          },
        },
      },
    });
    if (!target) continue;

    const hasTransactions = target.copies.some(
      (c) => c._count.loanItems > 0 || c._count.reservations > 0
    );
    if (hasTransactions) {
      console.warn(`⚠️ Buku "${title}" memiliki riwayat transaksi sehingga tidak dihapus otomatis.`);
      continue;
    }

    await prisma.book.delete({ where: { id: target.id } });
    console.log(`🗑️ Menghapus master buku lama: ${title}`);
  }

  // 4. Seed 24 Master Buku, Sampul Supabase Storage, & Eksemplar Fisik (Format kode: BKA-0001 .. dst.)
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    console.warn('⚠️ Supabase Storage env tidak ditemukan; sampul tidak diunggah.');
  }

  const sampleBooks: {
    isbn: string;
    title: string;
    author: string;
    publisher: string;
    publishYear: number;
    category: string;
    description: string;
    shelfLocation: string;
    isTextbook: boolean;
    copyCount: number;
    coverFile?: string;
  }[] = [
    {
      isbn: '978-979-3062-79-2',
      title: 'Laskar Pelangi',
      author: 'Andrea Hirata',
      publisher: 'Bentang Pustaka',
      publishYear: 2005,
      category: 'Fiksi & Sastra',
      description: 'Kisah perjuangan sepuluh anak Belitung menempuh pendidikan di sekolah dasar Muhammadiyah.',
      shelfLocation: 'Rak A-01',
      isTextbook: false,
      copyCount: 3,
      coverFile: 'Laskar_pelangi_sampul.jpg',
    },
    {
      isbn: '978-602-03-3295-6',
      title: 'Bumi',
      author: 'Tere Liye',
      publisher: 'Gramedia Pustaka Utama',
      publishYear: 2014,
      category: 'Novel Remaja',
      description: 'Petualangan Raib, Seli, dan Ali menjelajahi dunia paralel.',
      shelfLocation: 'Rak A-02',
      isTextbook: false,
      copyCount: 3,
      coverFile: 'bumi.jpg',
    },
    {
      isbn: '978-602-427-115-2',
      title: 'Matematika Tingkat Lanjut Kelas XI',
      author: 'Kemendikbudristek',
      publisher: 'Pusat Perbukuan',
      publishYear: 2022,
      category: 'Buku Paket Belajar',
      description: 'Buku teks utama mata pelajaran Matematika Tingkat Lanjut SMA/MA Kelas XI.',
      shelfLocation: 'Rak Paket-01',
      isTextbook: true,
      copyCount: 4,
      coverFile: 'matematika tingkat lanjut.png',
    },
    {
      isbn: '978-602-244-662-0',
      title: 'Matematika SMA/MA Kelas X',
      author: 'Dicky Susanto, dkk.',
      publisher: 'Pusat Perbukuan',
      publishYear: 2021,
      category: 'Buku Paket Belajar',
      description: 'Buku paket pembelajaran Matematika Kurikulum Merdeka untuk kelas X.',
      shelfLocation: 'Rak Paket-01',
      isTextbook: true,
      copyCount: 4,
      coverFile: 'matematika kelas x.jpg',
    },
    {
      isbn: '978-602-244-789-4',
      title: 'Fisika SMA/MA Kelas XI',
      author: 'Marianna Magdalena Radjawane, dkk.',
      publisher: 'Pusat Perbukuan',
      publishYear: 2022,
      category: 'Buku Paket Belajar',
      description: 'Buku paket utama Fisika kelas XI jenjang SMA/MA.',
      shelfLocation: 'Rak Paket-02',
      isTextbook: true,
      copyCount: 4,
      coverFile: 'fisika kelas xi.jpg',
    },
    {
      isbn: '978-602-244-791-7',
      title: 'Kimia SMA/MA Kelas XI',
      author: 'Munasprianto Ramli, dkk.',
      publisher: 'Pusat Perbukuan',
      publishYear: 2022,
      category: 'Buku Paket Belajar',
      description: 'Materi struktur atom, ikatan kimia, termokimia, dan kesetimbangan kelas XI.',
      shelfLocation: 'Rak Paket-02',
      isTextbook: true,
      copyCount: 4,
      coverFile: 'kimia kelas xi.webp',
    },
    {
      isbn: '978-602-244-793-1',
      title: 'Biologi SMA/MA Kelas XII',
      author: 'Shilvyana, dkk.',
      publisher: 'Pusat Perbukuan',
      publishYear: 2023,
      category: 'Buku Paket Belajar',
      description: 'Buku teks pelajaran Biologi membahas metabolisme, genetika, dan evolusi.',
      shelfLocation: 'Rak Paket-03',
      isTextbook: true,
      copyCount: 4,
      coverFile: 'biologi kelas xii.png',
    },
    {
      isbn: '978-602-244-795-5',
      title: 'Bahasa Indonesia SMA/MA Kelas X',
      author: 'Fadillah Tri Aulia, dkk.',
      publisher: 'Pusat Perbukuan',
      publishYear: 2021,
      category: 'Buku Paket Belajar',
      description: 'Buku paket Bahasa Indonesia kelas X untuk keterampilan literasi dan menulis.',
      shelfLocation: 'Rak Paket-04',
      isTextbook: true,
      copyCount: 4,
      coverFile: 'bahasa indo kelas x.webp',
    },
    {
      isbn: '978-602-244-797-9',
      title: 'Bahasa Inggris: Work in Progress Kelas X',
      author: 'Budi Hermawan, dkk.',
      publisher: 'Pusat Perbukuan',
      publishYear: 2022,
      category: 'Buku Paket Belajar',
      description: 'Buku paket pembelajaran Bahasa Inggris untuk siswa kelas X SMA/MA.',
      shelfLocation: 'Rak Paket-04',
      isTextbook: true,
      copyCount: 4,
      coverFile: 'bahasa inggris kelas x.jpg',
    },
    {
      isbn: '978-602-244-799-3',
      title: 'Ekonomi SMA/MA Kelas XI',
      author: 'Yeni Fitriani & Aisyah Nurjanah',
      publisher: 'Pusat Perbukuan',
      publishYear: 2022,
      category: 'Buku Paket Belajar',
      description: 'Membahas badan usaha, pendapatan nasional, inflasi, dan kebijakan moneter.',
      shelfLocation: 'Rak Paket-05',
      isTextbook: true,
      copyCount: 4,
      coverFile: 'ekonomi kelas xi.png',
    },
    {
      isbn: '978-602-244-801-3',
      title: 'Sejarah Indonesia SMA/MA Kelas XII',
      author: 'Martina Safitry, dkk.',
      publisher: 'Pusat Perbukuan',
      publishYear: 2023,
      category: 'Buku Paket Belajar',
      description: 'Buku paket Sejarah kelas XII dari masa perjuangan kemerdekaan hingga reformasi.',
      shelfLocation: 'Rak Paket-05',
      isTextbook: true,
      copyCount: 4,
      coverFile: 'sejarah xii.jpg',
    },
    {
      isbn: '978-979-9731-23-4',
      title: 'Bumi Manusia',
      author: 'Pramoedya Ananta Toer',
      publisher: 'Lentera Dipantara',
      publishYear: 2005,
      category: 'Fiksi & Sastra',
      description: 'Roman sejarah Tetralogi Buru yang mengisahkan Minke di era kolonial.',
      shelfLocation: 'Rak A-01',
      isTextbook: false,
      copyCount: 2,
      coverFile: 'bumi manusia.jpg',
    },
    {
      isbn: '978-979-22-4861-6',
      title: 'Negeri 5 Menara',
      author: 'Ahmad Fuadi',
      publisher: 'Gramedia Pustaka Utama',
      publishYear: 2009,
      category: 'Fiksi & Sastra',
      description: 'Kisah enam sahabat santri dengan mantra man jadda wajada.',
      shelfLocation: 'Rak A-01',
      isTextbook: false,
      copyCount: 3,
      coverFile: 'negeri 5 negara.jpg',
    },
    {
      isbn: '978-602-291-662-8',
      title: 'Sang Pemimpi',
      author: 'Andrea Hirata',
      publisher: 'Bentang Pustaka',
      publishYear: 2006,
      category: 'Fiksi & Sastra',
      description: 'Sekuel Laskar Pelangi tentang Ikal, Arai, dan Jimbron mengejar mimpi ke Eropa.',
      shelfLocation: 'Rak A-01',
      isTextbook: false,
      copyCount: 2,
      coverFile: 'Sang_Pemimpi.jpg',
    },
    {
      isbn: '978-602-03-8259-3',
      title: 'Bulan',
      author: 'Tere Liye',
      publisher: 'Gramedia Pustaka Utama',
      publishYear: 2015,
      category: 'Novel Remaja',
      description: 'Kelanjutan serial Bumi di Klan Matahari.',
      shelfLocation: 'Rak A-02',
      isTextbook: false,
      copyCount: 2,
      coverFile: 'bulan.jpg',
    },
    {
      isbn: '978-602-03-8591-4',
      title: 'Hujan',
      author: 'Tere Liye',
      publisher: 'Gramedia Pustaka Utama',
      publishYear: 2016,
      category: 'Novel Remaja',
      description: 'Kisah tentang persahabatan, cinta, perpisahan, dan melupakan di masa depan.',
      shelfLocation: 'Rak A-02',
      isTextbook: false,
      copyCount: 2,
      coverFile: 'hujan.webp',
    },
    {
      isbn: '978-602-424-694-5',
      title: 'Laut Bercerita',
      author: 'Leila S. Chudori',
      publisher: 'Kepustakaan Populer Gramedia',
      publishYear: 2017,
      category: 'Fiksi & Sastra',
      description: 'Novel fiksi sejarah tentang aktivis mahasiswa pada masa Orde Baru.',
      shelfLocation: 'Rak A-03',
      isTextbook: false,
      copyCount: 2,
      coverFile: 'laut bercerita.jpg',
    },
    {
      isbn: '978-602-03-3211-6',
      title: 'Perahu Kertas',
      author: 'Dee Lestari',
      publisher: 'Bentang Pustaka',
      publishYear: 2009,
      category: 'Novel Remaja',
      description: 'Kisah Kugy dan Keenan menemukan jalan antara impian dan hati.',
      shelfLocation: 'Rak A-02',
      isTextbook: false,
      copyCount: 2,
      coverFile: 'perahu kertas.webp',
    },
    {
      isbn: '978-602-424-142-1',
      title: 'Filosofi Teras',
      author: 'Henry Manampiring',
      publisher: 'Kompas Media Nusantara',
      publishYear: 2018,
      category: 'Pengembangan Diri',
      description: 'Pengantar filsafat Stoa kuno untuk mental tangguh di era modern.',
      shelfLocation: 'Rak B-01',
      isTextbook: false,
      copyCount: 3,
      coverFile: 'filosofi teras.jpg',
    },
    {
      isbn: '978-602-06-3317-6',
      title: 'Atomic Habits (Edisi Indonesia)',
      author: 'James Clear',
      publisher: 'Gramedia Pustaka Utama',
      publishYear: 2019,
      category: 'Pengembangan Diri',
      description: 'Cara membangun kebiasaan baik dan menghilangkan kebiasaan buruk lewat perubahan kecil.',
      shelfLocation: 'Rak B-01',
      isTextbook: false,
      copyCount: 3,
      coverFile: 'atomic habits.jpg',
    },
    {
      isbn: '978-602-424-821-5',
      title: 'Sapiens: Riwayat Singkat Umat Manusia',
      author: 'Yuval Noah Harari',
      publisher: 'Kepustakaan Populer Gramedia',
      publishYear: 2017,
      category: 'Sejarah & Sosial',
      description: 'Penelusuran sejarah evolusi manusia dari zaman batu hingga abad ke-21.',
      shelfLocation: 'Rak C-01',
      isTextbook: false,
      copyCount: 2,
      coverFile: 'sapiens.jpg',
    },
    {
      isbn: '978-602-481-123-5',
      title: 'Tan Malaka: Dari Penjara ke Penjara',
      author: 'Tan Malaka',
      publisher: 'Narasi',
      publishYear: 2014,
      category: 'Biografi',
      description: 'Autobiografi tokoh pergerakan kemerdekaan Indonesia.',
      shelfLocation: 'Rak C-02',
      isTextbook: false,
      copyCount: 2,
      coverFile: 'tan malaka.webp',
    },
    {
      isbn: '978-602-424-311-1',
      title: 'Kosmos',
      author: 'Carl Sagan',
      publisher: 'Kepustakaan Populer Gramedia',
      publishYear: 2016,
      category: 'Sains & Matematika',
      description: 'Eksplorasi alam semesta, bintang, galaksi, dan sejarah sains.',
      shelfLocation: 'Rak D-01',
      isTextbook: false,
      copyCount: 2,
      coverFile: 'cosmos.jpg',
    },
    {
      isbn: '978-0-19-957112-3',
      title: 'Oxford Advanced Learner Dictionary',
      author: 'A.S. Hornby',
      publisher: 'Oxford University Press',
      publishYear: 2020,
      category: 'Referensi & Kamus',
      description: 'Kamus bahasa Inggris komprehensif untuk pelajar tingkat menengah dan lanjut.',
      shelfLocation: 'Rak Ref-01',
      isTextbook: false,
      copyCount: 2,
      coverFile: 'oxford advanced learner directory.jpg',
    },
  ];

  const existingCopies = await prisma.bookCopy.findMany({
    where: { copyCode: { startsWith: 'BKA-' } },
    select: { copyCode: true },
  });
  let maxSeq = 0;
  for (const c of existingCopies) {
    const n = Number.parseInt(c.copyCode.replace('BKA-', ''), 10);
    if (!Number.isNaN(n) && n > maxSeq) maxSeq = n;
  }
  let copySeq = maxSeq + 1;
  let uploadedCount = 0;

  for (const bookData of sampleBooks) {
    const { copyCount, coverFile, ...bookInfo } = bookData;
    const uploadedCoverUrl = await uploadSeedCover(supabase, coverFile, bookInfo.title);
    if (uploadedCoverUrl) uploadedCount += 1;

    const existingBook = await prisma.book.findFirst({
      where: { title: bookInfo.title },
    });

    if (existingBook) {
      await prisma.book.update({
        where: { id: existingBook.id },
        data: {
          ...bookInfo,
          ...(uploadedCoverUrl ? { coverUrl: uploadedCoverUrl } : {}),
        },
      });
    } else {
      const copiesToCreate = Array.from({ length: copyCount }, () => {
        const code = `BKA-${String(copySeq).padStart(4, '0')}`;
        copySeq += 1;
        return {
          copyCode: code,
          status: CopyStatus.AVAILABLE,
          condition: CopyCondition.BAIK,
        };
      });

      await prisma.book.create({
        data: {
          ...bookInfo,
          coverUrl: uploadedCoverUrl,
          copies: {
            create: copiesToCreate,
          },
        },
      });
    }
  }

  const totalBooks = await prisma.book.count();
  const totalCopies = await prisma.bookCopy.count();
  console.log(
    `✅ Seeding selesai: ${totalBooks} master buku, ${totalCopies} eksemplar, & ${uploadedCount} sampul berhasil diunggah ke Supabase Storage.`
  );
}

main()
  .catch((e) => {
    console.error('❌ Terjadi kesalahan saat seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
