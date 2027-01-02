// Membuat gambar potongan dasar dan kerah dari mesin Chassis Studio, supaya bentuk dan namanya sama.
// Jalankan dari folder repo ini (repo chassis di ../elvos-chassis-studio): node alat/pilihan.js
// Hasil: public/pilihan/*.svg dan public/pilihan.json. Jalankan lagi kalau model atau kerah di chassis berubah.
require('../../elvos-chassis-studio/public/engine.js');
const C = globalThis.Chassis, fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../public/pilihan'), W = ['#ffffff', '#13294f', '#e5482b'];
const KET = {
  std: 'Jahitan lengan di ujung bahu', rg1: 'Lengan menyambung ke leher, garis punggung melengkung di bawah kerah', rg2: 'Lengan menyambung ke leher, garis punggung berakhir di kerah',
  rg3: 'Lengan menyambung ke leher, garis punggung melengkung ganda', tl: 'Tanpa lengan, bahu lebar', bsk: 'Tanpa lengan, lubang lengan lebih dalam', sgl: 'Bahu sempit, ringan untuk lari'
};
const gambar = (m, jenis, kerah, blok, bayang = 1) => {
  const D = C.lengkap({ model: m, jenis, arah: { t: 'simetris' }, bahu: { t: C.MODEL[m].D.arm ? 'normal' : 'raglan' }, sisi: { t: 'normal' }, hem: { t: 'rata' }, manset: { t: 'lipat', n: 0 }, kerah: { t: kerah, d: 0, n: 0 }, blok: { t: blok, ker: 2 } });
  let s = C.svg(D, W, { R: C.bangun(D), berdamping: 1, bayang, jahit: 1 });
  if (/NaN|undefined|Infinity/.test(s)) throw new Error('gambar rusak: ' + m + ' ' + kerah);
  // punggung disamakan dengan depan supaya garis lengan terlihat; logo tidak perlu di gambar contoh
  return s.replace(/(<path id="B1_belakang" fill=")[^"]+/, '$1' + W[0]).replace(/<g id="LOGO">[\s\S]*?<\/g>/, '');
};
// kerah digambar garis saja (permintaan owner 2 Jan 2027): semua bidang putih, garis navy tebal
const garis = s => s.replace(/fill="#[0-9a-f]{3,6}"/gi, 'fill="#ffffff"').replace(/stroke="#[0-9a-f]{3,6}"/gi, `stroke="${W[1]}"`).replace(/stroke-width="\d+"/g, 'stroke-width="58"');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const jenisDari = (k, v) => Object.keys(C.JENIS).find(j => C.JENIS[j][k].includes(v));
const model = Object.keys(C.MODEL).map(m => {
  const j = jenisDari('model', m); fs.writeFileSync(`${OUT}/m-${m}.svg`, gambar(m, j, m === 'bsk' || m === 'sgl' ? 'scoop' : 'bulat', 'b'));
  return { id: 'm-' + m, nama: C.MODEL[m].nama, ket: KET[m] || '' };
});
const kerah = Object.entries(C.BAGIAN.kerah.opsi).map(([k, nama]) => {
  const j = jenisDari('kerah', k), dalam = ['scoop', 'vdalam'].includes(k), s = garis(gambar(dalam ? 'bsk' : 'std', j, k, 'a', 0));
  fs.writeFileSync(`${OUT}/k-${k}.svg`, s.replace(/viewBox="[^"]+"/, 'viewBox="2250 980 6142 4300"').replace(/<g id="(PANEL_BELAKANG|JAHITAN)">[\s\S]*?\n(?=<g id=|<\/svg>)/g, ''));
  return { id: 'k-' + k, nama };
});
const olahraga = Object.fromEntries(Object.entries(C.JENIS).map(([j, J]) => [j, { model: J.model.map(m => 'm-' + m), kerah: J.kerah.map(k => 'k-' + k) }]));
fs.writeFileSync(path.join(__dirname, '../public/pilihan.json'), JSON.stringify({ model, kerah, olahraga }, null, 1));
console.log(model.length + ' potongan, ' + kerah.length + ' kerah');
