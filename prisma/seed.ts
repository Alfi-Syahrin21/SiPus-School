import { PrismaClient, Role, CopyStatus, CopyCondition } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Memulai proses seeding SIPus-Sekolah...');

  // 1. Seed Konfigurasi Sistem Default (sesuai PRD FR-7.1)
  const configs = [
    {
      key: 'loan_duration_days',
      value: '7',
      description: 'Durasi standar peminjaman buku (dalam hari)',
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
  ];

  for (const cfg of configs) {
    await prisma.systemConfig.upsert({
      where: { key: cfg.key },
      update: { description: cfg.description },
      create: cfg,
    });
  }
  console.log('✅ Konfigurasi sistem berhasil di-seed.');

  // 2. Seed Data Akun (Admin Default, Petugas Contoh, Siswa Contoh)
  const adminPassword = await bcrypt.hash('admin123', 10);
  const staffPassword = await bcrypt.hash('petugas123', 10);
  const studentPassword = await bcrypt.hash('siswa123', 10);

  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      passwordHash: adminPassword,
      fullName: 'Administrator Sistem',
      role: Role.ADMIN,
    },
  });

  const petugas = await prisma.user.upsert({
    where: { username: '198501012010011001' }, // Contoh NIP Petugas
    update: {},
    create: {
      username: '198501012010011001',
      passwordHash: staffPassword,
      fullName: 'Budi Santoso, S.Pust',
      role: Role.PETUGAS,
    },
  });

  const siswa = await prisma.user.upsert({
    where: { username: '231402028' }, // Contoh NIM Siswa
    update: {},
    create: {
      username: '231402028',
      passwordHash: studentPassword,
      fullName: 'Alfi Syahrin',
      role: Role.SISWA,
      className: 'XII IPA 1',
    },
  });
  console.log(
    `✅ Akun default siap (Admin: ${admin.username}, Petugas: ${petugas.username}, Siswa: ${siswa.username}).`
  );

  // 3. Seed Master Buku & Eksemplar Fisik (Format kode: 3 huruf - 4 angka, misal BKA-0001)
  const sampleBooks = [
    {
      isbn: '978-979-3062-79-2',
      title: 'Laskar Pelangi',
      author: 'Andrea Hirata',
      publisher: 'Bentang Pustaka',
      publishYear: 2005,
      category: 'Fiksi & Sastra',
      description:
        'Kisah perjuangan sepuluh anak Belitung menempuh pendidikan di sekolah dasar Muhammadiyah.',
      shelfLocation: 'Rak A-01 (Fiksi)',
      isTextbook: false,
      copies: [
        { copyCode: 'BKA-0001', status: CopyStatus.AVAILABLE, condition: CopyCondition.BAIK },
        { copyCode: 'BKA-0002', status: CopyStatus.AVAILABLE, condition: CopyCondition.BAIK },
        {
          copyCode: 'BKA-0003',
          status: CopyStatus.AVAILABLE,
          condition: CopyCondition.BAIK,
          customLocation: 'Rak Display Utama',
        },
      ],
    },
    {
      isbn: '978-602-427-115-2',
      title: 'Matematika Tingkat Lanjut Kelas XI',
      author: 'Kementerian Pendidikan dan Kebudayaan',
      publisher: 'Pusat Perbukuan Kemendikbudristek',
      publishYear: 2022,
      category: 'Buku Paket Belajar',
      description:
        'Buku teks utama mata pelajaran Matematika Tingkat Lanjut untuk jenjang SMA/MA Kelas XI.',
      shelfLocation: 'Rak B-03 (Buku Paket)',
      isTextbook: true,
      copies: [
        { copyCode: 'BKA-0004', status: CopyStatus.AVAILABLE, condition: CopyCondition.BAIK },
        { copyCode: 'BKA-0005', status: CopyStatus.AVAILABLE, condition: CopyCondition.BAIK },
      ],
    },
    {
      isbn: '978-602-03-3295-6',
      title: 'Bumi',
      author: 'Tere Liye',
      publisher: 'Gramedia Pustaka Utama',
      publishYear: 2014,
      category: 'Novel Remaja',
      description: 'Petualangan Raib, Seli, dan Ali menjelajahi dunia paralel.',
      shelfLocation: 'Rak A-02 (Novel)',
      isTextbook: false,
      copies: [
        { copyCode: 'BKA-0006', status: CopyStatus.AVAILABLE, condition: CopyCondition.BAIK },
        { copyCode: 'BKA-0007', status: CopyStatus.AVAILABLE, condition: CopyCondition.BAIK },
      ],
    },
  ];

  for (const bookData of sampleBooks) {
    const { copies, ...bookInfo } = bookData;
    const existingBook = await prisma.book.findFirst({
      where: { title: bookInfo.title },
    });

    if (!existingBook) {
      await prisma.book.create({
        data: {
          ...bookInfo,
          copies: {
            create: copies,
          },
        },
      });
    }
  }
  console.log('✅ Data contoh buku dan kode eksemplar (BKA-0001..BKA-0007) berhasil di-seed.');
}

main()
  .catch((e) => {
    console.error('❌ Terjadi kesalahan saat seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

