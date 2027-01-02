# Elvos Pricelist

Pricelist custom jersey Elvos untuk customer (publik, hanya baca) dengan halaman admin untuk owner.

## Isi
- `public/index.html`: halaman customer. Harga per olahraga dan series, biaya tambahan, kalkulator estimasi + tombol WhatsApp, katalog chassis, portofolio, cara order.
- `public/cetak.html` (dibuka di `/cetak`): versi A4 untuk disimpan sebagai PDF, satu halaman per olahraga + halaman katalog.
- `src/admin.html` (dibuka di `/admin`, wajib login): ubah harga, olahraga & paket, series, biaya tambahan, grosir, ketentuan, kontak, sembunyikan desain katalog, unggah portofolio. Disimpan di `src/` supaya tidak bisa diambil tanpa login.
- `src/worker.js`: API, login admin, database (Durable Object SQLite: data pricelist + foto portofolio). `src/awal.js`: isi awal. Database mengikuti file ini sampai admin pertama kali menyimpan (`diperbarui` terisi); setelah itu file ini tidak berpengaruh.
- `public/font/archivo.woff2`: font Archivo (lisensi OFL, `public/font/OFL.txt`), dipasang sendiri supaya tidak bergantung Google Fonts.

## Katalog chassis (otomatis)
- Dibaca dari Worker `chassis` lewat service binding `CHASSIS` (entrypoint `Publik` di repo Elvos-Chassis-Studio). Sambungan ini internal, tidak lewat internet dan tidak butuh sandi chassis.
- Yang tampil: versi terbaru tiap kode, hanya kode, nama, model, jenis olahraga, tanggal, dan gambar. Catatan produksi, kain, dan tingkat jahit tidak pernah dikirim.
- Desain baru di Chassis Studio langsung muncul (cache daftar 2 menit, gambar 1 hari). Admin bisa menyembunyikan desain tertentu.
- Worker `chassis` harus sudah di-deploy dengan entrypoint `Publik` sebelum pricelist di-deploy.

## Potongan dasar & kerah
- `public/pilihan.json` dan `public/pilihan/*.svg` dibuat `node alat/pilihan.js` dari mesin Chassis Studio (`MODEL`, kerah, dan kecocokan per olahraga di `JENIS`). Jangan diedit manual; jalankan lagi skripnya kalau model atau kerah di chassis berubah.
- Kerah dengan `baru: true` berasal dari `REF` (acuan 26/27) di chassis dan tampil di kelompok sendiri. Gambarnya dari `gambarKerah()` (depan + belakang), dijadikan outline.
- Customer hanya melihat pilihan yang cocok untuk olahraga terpilih. Admin menyembunyikan model lewat tab Katalog & kerah (`sembunyi`, id `m-…` dan `k-…`; dikirim ke publik sebagai `tutupPilihan`).

## Cloudflare
- Nama Worker: `pricelist` (sama dengan `name` di `wrangler.jsonc`), alamat https://pricelist.elvosofficial.workers.dev. Deploy command: `npx wrangler deploy`, tanpa build command. Data pricelist dan portofolio tersimpan di Worker ini, jadi jangan ganti namanya setelah data diisi.
- Kata sandi admin: Settings > Variables and Secrets > Add, tipe **Secret**, nama `SANDI`, minimal 10 karakter. Halaman customer tetap jalan walau sandi belum diisi; hanya admin yang terkunci.
- Jangan menulis sandi di repo atau di chat. `.dev.vars` hanya untuk uji lokal dan tidak ikut commit.
- Jangan menghapus baris `migrations` atau mengganti nama kelas `Data`: isi pricelist dan portofolio bisa hilang.

## Aturan data
- Kunci harga: `olahraga.paket.series` (mis. `futsal.fullset.elite`). Harga kosong tampil "Hubungi kami".
- `minOrder` + `tambahKurang`: order di bawah minimal tetap bisa, dengan tambahan per pcs. Kalau `tambahKurang` 0, tampil "Minimal order".
- `series[].utama`: satu series yang diberi label "Rekomendasi".
- Semua teks dari admin dibersihkan di server (`bersihkan()`) dan di-escape saat ditampilkan.
- Foto portofolio diperkecil di browser admin (1600 px + 640 px, WebP/JPG), maks. 300 foto. Hanya JPG/WebP yang diterima.

## Menjalankan tes
1. Repo chassis di `../elvos-chassis-studio`. Isi `.dev.vars` di kedua repo: `SANDI=uji-lokal-saja-123`. Hapus `.wrangler` di keduanya supaya data uji kosong.
2. `setsid npx wrangler dev -c wrangler.jsonc -c ../elvos-chassis-studio/wrangler.jsonc --port 8798 --ip 127.0.0.1 >/tmp/pl.log 2>&1 </dev/null &`
3. `python3 uji/uji.py` harus berakhir `SEMUA LOLOS` (butuh `playwright`, `Pillow`, dan Google Chrome). Setelah selesai matikan wrangler.
