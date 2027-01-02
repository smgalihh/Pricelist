// Isi awal pricelist. Database mengikuti file ini selama admin belum pernah menyimpan; setelah simpan pertama di halaman admin, file ini tidak dipakai lagi.
// Harga 0 atau kosong = tampil "Hubungi kami". Harga, isi series, dan ketentuan order disetujui owner 2 Januari 2027.
const paketUmum = () => [
  { id: 'jersey', nama: 'Jersey Only', ket: 'Atasan jersey full printing' },
  { id: 'fullset', nama: 'Full Set', ket: 'Jersey + celana, desain senada' }
];
const jersey = { starter: 129000, elite: 149000, prime: 169000, exclusive: 189000 };
const fullset = { starter: 149000, elite: 169000, prime: 199000, exclusive: 219000 };
// harga sama untuk semua olahraga; running hanya punya paket jersey
const hargaSama = () => {
  const h = {};
  for (const o of ['futsal', 'voli', 'basket', 'padel', 'running']) for (const [p, L] of Object.entries({ jersey, fullset })) {
    if (o === 'running' && p === 'fullset') continue;
    for (const [s, v] of Object.entries(L)) h[`${o}.${p}.${s}`] = v;
  }
  return h;
};
export default {
  versi: 1,
  merek: {
    tagline: 'Custom jersey untuk tim, komunitas & event',
    intro: 'Desain dibuat khusus untuk tim kamu. Pilih olahraga dan series, cek estimasi harga, lalu konsultasi gratis lewat WhatsApp.'
  },
  olahraga: [
    { id: 'futsal', nama: 'Futsal / Sepak bola', pendek: 'Futsal', aktif: true, paket: paketUmum() },
    { id: 'voli', nama: 'Voli', pendek: 'Voli', aktif: true, paket: paketUmum() },
    { id: 'basket', nama: 'Basket', pendek: 'Basket', aktif: true, paket: [
      { id: 'jersey', nama: 'Jersey Basket', ket: 'Atasan tanpa lengan, potongan basket' },
      { id: 'fullset', nama: 'Full Set Basket', ket: 'Jersey + celana basket' }
    ] },
    { id: 'padel', nama: 'Padel / Tenis', pendek: 'Padel', aktif: true, paket: paketUmum() },
    { id: 'running', nama: 'Running', pendek: 'Running', aktif: true, paket: [
      { id: 'jersey', nama: 'Jersey / Singlet', ket: 'Jersey lari atau singlet' }
    ] }
  ],
  series: [
    { id: 'starter', nama: 'Starter', ket: '', utama: false, isi: ['Bahan Hole 4 atau Meshtrive', 'Full printing', 'Pola standar', 'Kerah O-neck atau V-neck', 'Logo tim printing'] },
    { id: 'elite', nama: 'Elite', ket: '', utama: true, isi: ['Bahan Airwalk, Brick, atau Puma', 'Full printing', 'Pecah pola', 'Kerah rib print', 'Logo tim printing'] },
    { id: 'prime', nama: 'Prime', ket: '', utama: false, isi: ['Bahan jacquard atau emboss', 'Full printing', 'Pecah pola', 'Kerah rib print', 'Logo tim bordir'] },
    { id: 'exclusive', nama: 'Exclusive', ket: '', utama: false, isi: ['Bahan jacquard premium', 'Full printing', 'Pola raglan', 'Kerah flat knit', 'Logo tim rubber 3D'] }
  ],
  // kunci: olahraga.paket.series
  harga: hargaSama(),
  tambahan: [
    { nama: 'Lengan panjang, 3/4, 7/8', biaya: 10000, jenis: 'lengan' },
    { nama: 'Ukuran 2XL – 3XL', biaya: 10000, jenis: 'u2' },
    { nama: 'Ukuran 4XL – 5XL', biaya: 20000, jenis: 'u4' },
    { nama: 'Ukuran 6XL ke atas / custom', biaya: 30000, jenis: 'u6' }
  ],
  // potongan per pcs mulai jumlah tertentu; kosong = tidak ada
  grosir: [{ min: 24, potong: 5000 }, { min: 50, potong: 10000 }, { min: 100, potong: 15000 }],
  ketentuan: [
    'Desain custom gratis, revisi sampai cocok',
    'Ukuran XS sampai 8XL, tersedia potongan Reguler, Boxy, Oversize, Women Fit',
    'Lengan pendek, panjang, 3/4, 7/8, tanpa lengan',
    'Produksi 10–14 hari kerja setelah desain, data ukuran, dan DP final',
    'Ongkir di luar Yogyakarta ditanggung pemesan',
    'Event 100 pcs ke atas: hubungi kami untuk harga khusus'
  ],
  // di bawah minOrder tetap bisa, dengan tambahan tambahKurang per pcs (0 = tidak ada tambahan)
  minOrder: 12,
  tambahKurang: 15000,
  dp: '50%',
  alur: [
    ['Konsultasi', 'Kirim brief, referensi, dan jumlah tim'],
    ['Desain', 'Tim desain membuat mockup, revisi sampai cocok'],
    ['Approval', 'Desain disetujui, data ukuran dikirim, DP dibayar'],
    ['Produksi', 'Printing dan penjahitan, 10–14 hari kerja'],
    ['QC & kirim', 'Dicek satu per satu, lalu dikirim ke alamat tim']
  ],
  kontak: {
    wa: '6285168882988',
    waTampil: '+62 851-6888-2988',
    ig: 'elvosofficial',
    email: 'elvosofficial@gmail.com',
    alamat: 'Jl. Gejayan Soropadan XII No.81, Kaliwaru, Condongcatur, Depok, Sleman, DI Yogyakarta 55282'
  },
  sembunyi: [],
  diperbarui: ''
};
