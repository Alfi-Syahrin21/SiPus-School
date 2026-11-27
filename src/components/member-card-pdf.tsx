import { Document, Image, Page, renderToBuffer, StyleSheet, Text, View } from '@react-pdf/renderer';

// Ukuran standar kartu ID CR80: 85.6mm x 53.98mm -> 242.65pt x 153.01pt
const CR80_WIDTH = 242.65;
const CR80_HEIGHT = 153.01;

const styles = StyleSheet.create({
  page: {
    width: CR80_WIDTH,
    height: CR80_HEIGHT,
    backgroundColor: '#ffffff',
    fontFamily: 'Helvetica',
    flexDirection: 'column',
  },
  header: {
    backgroundColor: '#0f172a',
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    letterSpacing: 0.4,
  },
  headerSub: {
    color: '#93c5fd',
    fontSize: 6.5,
    marginTop: 1,
  },
  accentBar: {
    height: 2.5,
    backgroundColor: '#1d4ed8',
  },
  body: {
    flex: 1,
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  infoCol: {
    flex: 1,
    paddingRight: 8,
  },
  label: {
    fontSize: 5.5,
    color: '#64748b',
    textTransform: 'uppercase',
    marginTop: 4,
  },
  valuePrimary: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
    marginTop: 1,
  },
  valueMono: {
    fontSize: 8.5,
    fontFamily: 'Courier-Bold',
    color: '#1d4ed8',
    marginTop: 1,
  },
  valueNormal: {
    fontSize: 7.5,
    color: '#1e293b',
    marginTop: 1,
  },
  statusBadge: {
    marginTop: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: '#d1fae5',
  },
  statusBadgeInactive: {
    backgroundColor: '#ffe4e6',
  },
  statusText: {
    fontSize: 6,
    fontFamily: 'Helvetica-Bold',
    color: '#065f46',
  },
  statusTextInactive: {
    color: '#9f1239',
  },
  qrCol: {
    width: 72,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 6,
    padding: 4,
    backgroundColor: '#ffffff',
  },
  qrImage: {
    width: 60,
    height: 60,
  },
  qrCaption: {
    fontSize: 5.5,
    color: '#475569',
    marginTop: 2,
    textAlign: 'center',
  },
  footer: {
    borderTopWidth: 0.5,
    borderTopColor: '#e2e8f0',
    paddingHorizontal: 12,
    paddingVertical: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
  },
  footerText: {
    fontSize: 5.5,
    color: '#64748b',
  },
});

export interface MemberCardPdfProps {
  fullName: string;
  username: string;
  className: string | null;
  isActive: boolean;
  qrDataUrl: string;
}

export function MemberCardPdfDocument({
  fullName,
  username,
  className,
  isActive,
  qrDataUrl,
}: MemberCardPdfProps) {
  return (
    <Document title={`Kartu Anggota - ${username}`}>
      <Page size={{ width: CR80_WIDTH, height: CR80_HEIGHT }} style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>KARTU ANGGOTA PERPUSTAKAAN</Text>
            <Text style={styles.headerSub}>Perpustakaan Sekolah • SIPus-Sekolah</Text>
          </View>
        </View>
        <View style={styles.accentBar} />

        <View style={styles.body}>
          <View style={styles.infoCol}>
            <Text style={[styles.label, { marginTop: 0 }]}>Nama Siswa</Text>
            <Text style={styles.valuePrimary}>{fullName}</Text>

            <Text style={styles.label}>ID Anggota</Text>
            <Text style={styles.valueMono}>{username}</Text>

            <Text style={styles.label}>Kelas</Text>
            <Text style={styles.valueNormal}>{className || '-'}</Text>

            <View
              style={
                isActive
                  ? styles.statusBadge
                  : [styles.statusBadge, styles.statusBadgeInactive]
              }
            >
              <Text
                style={
                  isActive
                    ? styles.statusText
                    : [styles.statusText, styles.statusTextInactive]
                }
              >
                {isActive ? 'ANGGOTA AKTIF' : 'NONAKTIF'}
              </Text>
            </View>
          </View>

          <View style={styles.qrCol}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image src={qrDataUrl} style={styles.qrImage} />
            <Text style={styles.qrCaption}>Scan saat pinjam</Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Berlaku selama menjadi siswa aktif</Text>
          <Text style={styles.footerText}>CR-001</Text>
        </View>
      </Page>
    </Document>
  );
}

export async function renderMemberCardPdfBuffer(props: MemberCardPdfProps): Promise<Buffer> {
  return renderToBuffer(<MemberCardPdfDocument {...props} />);
}
