// Isi awal pricelist. Hanya dipakai sekali saat database pertama dibuat; setelah itu semua diubah dari halaman admin.
// Harga 0 atau kosong = tampil "Hubungi kami". Angka di sini hanya yang sudah tercatat di sistem Elvos.
const paketUmum = () => [
  { id: 'jersey', nama: 'Jersey Only', ket: 'Atasan jersey full printing' },
  { id: 'fullset', nama: 'Full Set', ket: 'Jersey + celana, desain senada' }
];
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
    { id: 'starter', nama: 'Starter', ket: '', isi: [] },
    { id: 'elite', nama: 'Elite', ket: '', isi: [] },
    { id: 'exclusive', nama: 'Exclusive', ket: '', isi: [] },
    { id: 'prime', nama: 'Prime', ket: '', isi: [] }
  ],
  // kunci: olahraga.paket.series
  harga: { 'futsal.fullset.elite': 169000, 'futsal.fullset.prime': 199000 },
  tambahan: [
    { nama: 'Lengan panjang, 3/4, 7/8', biaya: 10000, jenis: 'lengan' },
    { nama: 'Ukuran 2XL – 3XL', biaya: 10000, jenis: 'u2' },
    { nama: 'Ukuran 4XL – 5XL', biaya: 20000, jenis: 'u4' },
    { nama: 'Ukuran 6XL ke atas / custom', biaya: 30000, jenis: 'u6' }
  ],
  // potongan per pcs mulai jumlah tertentu; kosong = tidak ada
  grosir: [],
  ketentuan: [
    'Desain custom gratis, revisi sampai cocok',
    'Ukuran XS sampai 8XL, tersedia potongan Reguler, Boxy, Oversize, Women Fit',
    'Lengan pendek, panjang, 3/4, 7/8, tanpa lengan',
    'Produksi 10–14 hari kerja setelah desain, data ukuran, dan DP final',
    'Ongkir di luar Yogyakarta ditanggung pemesan'
  ],
  minOrder: 0,
  dp: '',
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
