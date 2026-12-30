# Elvos Pricelist

Pricelist custom jersey Elvos untuk customer (publik, hanya baca) dengan halaman admin untuk owner.

## Isi
- `public/index.html`: halaman customer. Harga per olahraga dan series, biaya tambahan, kalkulator estimasi + tombol WhatsApp, katalog chassis, portofolio, cara order.
- `public/cetak.html` (dibuka di `/cetak`): versi A4 untuk disimpan sebagai PDF, satu halaman per olahraga + halaman katalog.
- `src/admin.html` (dibuka di `/admin`, wajib login): ubah harga, olahraga & paket, series, biaya tambahan, grosir, ketentuan, kontak, sembunyikan desain katalog, unggah portofolio. Disimpan di `src/` supaya tidak bisa diambil tanpa login.
- `src/worker.js`: API, login admin, database (Durable Object SQLite: data pricelist + foto portofolio). `src/awal.js`: isi awal, hanya dipakai sekali saat database pertama dibuat.
- `public/font/archivo.woff2`: font Archivo (lisensi OFL, `public/font/OFL.txt`), dipasang sendiri supaya tidak bergantung Google Fonts.

## Katalog chassis (otomatis)
- Dibaca dari Worker `elvos-chassis-studio` lewat service binding `CHASSIS` (entrypoint `Publik` di repo Elvos-Chassis-Studio). Sambungan ini internal, tidak lewat internet dan tidak butuh sandi chassis.
- Yang tampil: versi terbaru tiap kode, hanya kode, nama, model, jenis olahraga, tanggal, dan gambar. Catatan produksi, kain, dan tingkat jahit tidak pernah dikirim.
- Desain baru di Chassis Studio langsung muncul (cache daftar 2 menit, gambar 1 hari). Admin bisa menyembunyikan desain tertentu.
- Worker `elvos-chassis-studio` harus sudah di-deploy dengan entrypoint `Publik` sebelum pricelist di-deploy.

## Cloudflare
- Nama Worker: `elvos-pricelist` (sama dengan `name` di `wrangler.jsonc`). Deploy command: `npx wrangler deploy`, tanpa build command. Jangan ganti nama ini: data pricelist dan portofolio tersimpan di Worker ini.
- Alamat publik: https://pricelist.elvosofficial.workers.dev, dilayani Worker kecil `pricelist` di folder `alamat/` (import repo ini sekali lagi dengan Root directory `alamat`). Worker itu hanya meneruskan semua kunjungan ke `elvos-pricelist` lewat service binding. Alamat workers.dev milik `elvos-pricelist` sendiri dimatikan (`workers_dev: false`).
- Kata sandi admin: Settings > Variables and Secrets > Add, tipe **Secret**, nama `SANDI`, minimal 10 karakter. Halaman customer tetap jalan walau sandi belum diisi; hanya admin yang terkunci.
- Jangan menulis sandi di repo atau di chat. `.dev.vars` hanya untuk uji lokal dan tidak ikut commit.
- Jangan menghapus baris `migrations` atau mengganti nama kelas `Data`: isi pricelist dan portofolio bisa hilang.

## Aturan data
- Kunci harga: `olahraga.paket.series` (mis. `futsal.fullset.elite`). Harga kosong tampil "Hubungi kami".
- Semua teks dari admin dibersihkan di server (`bersihkan()`) dan di-escape saat ditampilkan.
- Foto portofolio diperkecil di browser admin (1600 px + 640 px, WebP/JPG), maks. 300 foto. Hanya JPG/WebP yang diterima.

## Menjalankan tes
1. Repo chassis di `../elvos-chassis-studio`. Isi `.dev.vars` di kedua repo: `SANDI=uji-lokal-saja-123`. Hapus `.wrangler` di keduanya supaya data uji kosong.
2. `setsid npx wrangler dev -c alamat/wrangler.jsonc -c wrangler.jsonc -c ../elvos-chassis-studio/wrangler.jsonc --port 8798 --ip 127.0.0.1 >/tmp/pl.log 2>&1 </dev/null &`
3. `python3 uji/uji.py` harus berakhir `SEMUA LOLOS` (butuh `playwright`, `Pillow`, dan Google Chrome). Setelah selesai matikan wrangler.
