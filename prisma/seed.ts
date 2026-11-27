import { PrismaClient, Role, CopyStatus, CopyCondition } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Memulai proses seeding ulang SIPus-Sekolah (30 Master Buku)...');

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

  // 3. Seed 30 Master Buku & Eksemplar Fisik (Format kode: BKA-0001 .. dst.)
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
    },
    {
      isbn: '978-979-461-889-9',
      title: 'Sejarah Nasional Indonesia Jilid 1',
      author: 'Marwati Djoened Poesponegoro',
      publisher: 'Balai Pustaka',
      publishYear: 2010,
      category: 'Sejarah & Sosial',
      description: 'Referensi lengkap prasejarah dan sejarah awal Nusantara.',
      shelfLocation: 'Rak C-01',
      isTextbook: false,
      copyCount: 2,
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
    },
    {
      isbn: '978-979-709-543-7',
      title: 'Habibie & Ainun',
      author: 'Bacharuddin Jusuf Habibie',
      publisher: 'THC Mandiri',
      publishYear: 2010,
      category: 'Biografi',
      description: 'Memoar perjuangan dan kisah inspiratif Presiden ke-3 RI.',
      shelfLocation: 'Rak C-02',
      isTextbook: false,
      copyCount: 2,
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
    },
    {
      isbn: '978-602-03-9901-0',
      title: 'Riwayat Sang Kala (A Brief History of Time)',
      author: 'Stephen Hawking',
      publisher: 'Gramedia Pustaka Utama',
      publishYear: 2018,
      category: 'Sains & Matematika',
      description: 'Penjelasan populer tentang lubang hitam, relativitas, dan asal-usul alam semesta.',
      shelfLocation: 'Rak D-01',
      isTextbook: false,
      copyCount: 2,
    },
    {
      isbn: '978-602-6232-91-2',
      title: 'Algoritma dan Pemrograman dalam Bahasa C & C++',
      author: 'Rinaldi Munir',
      publisher: 'Informatika Bandung',
      publishYear: 2016,
      category: 'Teknologi & Komputer',
      description: 'Buku pengantar algoritma, struktur kontrol, array, dan rekursi untuk pemula.',
      shelfLocation: 'Rak D-02',
      isTextbook: false,
      copyCount: 3,
    },
    {
      isbn: '978-623-7131-55-4',
      title: 'Belajar Dasar Pemrograman Web Modern',
      author: 'Eko Kurniawan Khannedy',
      publisher: 'Informatika',
      publishYear: 2023,
      category: 'Teknologi & Komputer',
      description: 'Panduan praktis HTML, CSS, JavaScript, dan pengembangan web modern.',
      shelfLocation: 'Rak D-02',
      isTextbook: false,
      copyCount: 3,
    },
    {
      isbn: '978-979-407-182-3',
      title: 'Kamus Besar Bahasa Indonesia (KBBI) Edisi V',
      author: 'Badan Pengembangan dan Pembinaan Bahasa',
      publisher: 'Balai Pustaka',
      publishYear: 2016,
      category: 'Referensi & Kamus',
      description: 'Kamus resmi acuan kosakata baku bahasa Indonesia.',
      shelfLocation: 'Rak Ref-01',
      isTextbook: false,
      copyCount: 2,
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
    },
  ];

  let copySeq = 1;

  for (const bookData of sampleBooks) {
    const { copyCount, ...bookInfo } = bookData;
    const existingBook = await prisma.book.findFirst({
      where: { title: bookInfo.title },
    });

    if (!existingBook) {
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
          copies: {
            create: copiesToCreate,
          },
        },
      });
    }
  }

  console.log(`✅ 30 master buku & ${copySeq - 1} eksemplar (BKA-0001..BKA-${String(copySeq - 1).padStart(4, '0')}) berhasil di-seed.`);
}

main()
  .catch((e) => {
    console.error('❌ Terjadi kesalahan saat seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
