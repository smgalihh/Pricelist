// Elvos Pricelist: halaman harga untuk customer (publik, hanya baca) + halaman admin (kata sandi).
// Data disimpan di Durable Object (SQLite). Katalog chassis dibaca dari Worker chassis lewat sambungan internal.
import { DurableObject } from 'cloudflare:workers';
import awal from './awal.js';
import adminHtml from './admin.html';

const MIN_SANDI = 10, HARI = 30, MAKS_DATA = 128 * 1024, MAKS_BESAR = 1600 * 1024, MAKS_KECIL = 320 * 1024, MAKS_PORTO = 300, enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function tanda(kunci, teks) { const k = await crypto.subtle.importKey('raw', enc.encode(kunci), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return hex(await crypto.subtle.sign('HMAC', k, enc.encode(teks))); }
const sama = (a, b) => { const x = enc.encode(a), y = enc.encode(b); return x.length === y.length && crypto.subtle.timingSafeEqual(x, y); };

export class Data extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    ctx.blockConcurrencyWhile(async () => {
      this.sql.exec('CREATE TABLE IF NOT EXISTS info (kunci TEXT PRIMARY KEY, nilai TEXT)');
      this.sql.exec('CREATE TABLE IF NOT EXISTS porto (id TEXT PRIMARY KEY, judul TEXT, olahraga TEXT, tahun TEXT, ket TEXT, urut INTEGER, w INTEGER, h INTEGER, besar BLOB, kecil BLOB)');
      this.sql.exec('CREATE TABLE IF NOT EXISTS gagal (waktu INTEGER NOT NULL, asal TEXT NOT NULL)');
      if (!this.sql.exec("SELECT 1 FROM info WHERE kunci = 'data'").toArray().length) this.sql.exec("INSERT INTO info VALUES ('data', ?)", JSON.stringify(awal));
      // selama admin belum pernah menyimpan (diperbarui kosong), isi mengikuti awal.js
      else if (!this.data().diperbarui) this.simpan(JSON.stringify(awal));
    });
  }
  data() { return JSON.parse(this.sql.exec("SELECT nilai FROM info WHERE kunci = 'data'").one().nilai); }
  simpan(teks) { this.sql.exec("UPDATE info SET nilai = ? WHERE kunci = 'data'", teks); }
  porto() { return this.sql.exec('SELECT id, judul, olahraga, tahun, ket, urut, w, h FROM porto ORDER BY urut DESC').toArray(); }
  gambarPorto(id, kecil) { const r = this.sql.exec(`SELECT ${kecil ? 'kecil' : 'besar'} b FROM porto WHERE id = ?`, id).toArray()[0]; return r ? r.b : null; }
  tambahPorto(p, besar, kecil) {
    if (this.sql.exec('SELECT COUNT(*) n FROM porto').one().n >= MAKS_PORTO) return false;
    this.sql.exec('INSERT INTO porto VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', p.id, p.judul, p.olahraga, p.tahun, p.ket, Date.now(), p.w, p.h, besar, kecil); return true;
  }
  ubahPorto(id, p) { return this.sql.exec('UPDATE porto SET judul = ?, olahraga = ?, tahun = ?, ket = ? WHERE id = ? RETURNING id', p.judul, p.olahraga, p.tahun, p.ket, id).toArray().length === 1; }
  hapusPorto(id) { return this.sql.exec('DELETE FROM porto WHERE id = ? RETURNING id', id).toArray().length === 1; }
  // 10 percobaan per alamat, 200 untuk semua, tiap 15 menit
  bolehCoba(asal) { this.sql.exec('DELETE FROM gagal WHERE waktu < ?', Date.now() - 15 * 60e3); const r = this.sql.exec('SELECT COUNT(*) semua, COALESCE(SUM(asal = ?), 0) sendiri FROM gagal', asal).one(); return r.sendiri < 10 && r.semua < 200; }
  catatGagal(asal) { this.sql.exec('INSERT INTO gagal VALUES (?, ?)', Date.now(), asal); }
}

/* ---------- pembersih data dari admin: hanya kolom yang dikenal, panjang dibatasi ---------- */
const teks = (v, n = 200) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const angka = (v, maks = 1e8) => { const x = Math.round(Number(String(v ?? '').replace(/[^\d]/g, ''))); return Number.isFinite(x) && x > 0 ? Math.min(x, maks) : 0; };
const kode = v => /^[a-z0-9][a-z0-9-]{0,23}$/.test(v) ? v : null;
const daftar = (v, n, f) => (Array.isArray(v) ? v : []).slice(0, n).map(f).filter(Boolean);
function bersihkan(d) {
  const olahraga = daftar(d.olahraga, 12, o => kode(o?.id) && { id: o.id, nama: teks(o.nama, 40) || o.id, pendek: teks(o.pendek, 16) || teks(o.nama, 16), aktif: o.aktif !== false,
    paket: daftar(o.paket, 6, p => kode(p?.id) && { id: p.id, nama: teks(p.nama, 40) || p.id, ket: teks(p.ket, 120) }) });
  const series = daftar(d.series, 6, s => kode(s?.id) && { id: s.id, nama: teks(s.nama, 30) || s.id, ket: teks(s.ket, 160), utama: s.utama === true, isi: daftar(s.isi, 12, x => teks(x, 100)) });
  const harga = {};
  for (const o of olahraga) for (const p of o.paket) for (const s of series) { const k = `${o.id}.${p.id}.${s.id}`, v = angka(d.harga?.[k], 1e7); if (v) harga[k] = v; }
  const k = d.kontak || {};
  return {
    versi: 1,
    merek: { tagline: teks(d.merek?.tagline, 80), intro: teks(d.merek?.intro, 300) },
    olahraga, series, harga,
    tambahan: daftar(d.tambahan, 10, t => teks(t?.nama, 60) && { nama: teks(t.nama, 60), biaya: angka(t.biaya, 1e7), jenis: ['lengan', 'u2', 'u4', 'u6', 'lain'].includes(t.jenis) ? t.jenis : 'lain' }),
    grosir: daftar(d.grosir, 6, g => angka(g?.min, 1e5) && angka(g?.potong, 1e6) && { min: angka(g.min, 1e5), potong: angka(g.potong, 1e6) }).sort((a, b) => a.min - b.min),
    ketentuan: daftar(d.ketentuan, 15, x => teks(x, 160)),
    minOrder: angka(d.minOrder, 1e4), tambahKurang: angka(d.tambahKurang, 1e6), dp: teks(d.dp, 40),
    alur: daftar(d.alur, 8, a => Array.isArray(a) && teks(a[0], 30) && [teks(a[0], 30), teks(a[1], 120)]),
    kontak: { wa: String(k.wa ?? '').replace(/\D/g, '').slice(0, 15), waTampil: teks(k.waTampil, 24), ig: teks(k.ig, 30).replace(/^@/, ''), email: teks(k.email, 60), alamat: teks(k.alamat, 200) },
    sembunyi: daftar(d.sembunyi, 500, x => /^(pp-\d{3,6}-v\d{1,4}|[mk]-[a-z0-9]{2,12})$/.test(x) && x),
    diperbarui: new Date().toISOString()
  };
}

/* ---------- katalog chassis ---------- */
async function katalog(env) {
  if (!env.CHASSIS) return { ada: false, dokumen: [] };
  try { const L = await env.CHASSIS.katalog(); return { ada: true, dokumen: Array.isArray(L) ? L : [] }; } catch (e) { return { ada: false, dokumen: [], salah: String(e?.message || e).slice(0, 120) }; }
}

/* ---------- respon ---------- */
const KEPALA = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'SAMEORIGIN' };
const beri = (isi, status, tipe, lain = {}) => new Response(isi, { status, headers: { 'content-type': tipe, 'cache-control': 'no-store', ...KEPALA, ...lain } });
const json = (o, status = 200, lain) => beri(JSON.stringify(o), status, 'application/json; charset=utf-8', lain);
const PUB = s => ({ 'cache-control': `public, max-age=${s}` });
const halamanMasuk = (pesan, status) => beri(`<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Admin Pricelist Elvos</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#13294f;font:16px/1.5 "Helvetica Neue",Arial,sans-serif;color:#14181f}form{background:#fff;padding:32px;border-radius:12px;width:min(360px,92vw);display:grid;gap:14px}h1{margin:0;font-size:20px}label{display:grid;gap:6px;font-weight:600;font-size:14px}input{font:inherit;min-height:46px;padding:8px 12px;border:1px solid #c9ced6;border-radius:8px}button{font:inherit;min-height:46px;border:0;border-radius:8px;background:#13294f;color:#fff;font-weight:700;cursor:pointer}.s{color:#b42318;margin:0}a{color:#59616d;font-size:14px}</style></head><body><form method="post" action="/masuk"><h1>Admin Pricelist</h1>${pesan ? `<p class="s" role="alert">${pesan}</p>` : ''}<label>Kata sandi<input type="password" name="sandi" autocomplete="current-password" required autofocus></label><button>Masuk</button><a href="/">Kembali ke pricelist</a></form></body></html>`, status, 'text/html; charset=utf-8', { 'x-frame-options': 'DENY' });
const IDP = /^[a-z0-9]{12}$/;
function jenisGambar(b) { const u = new Uint8Array(b.slice(0, 12)); if (u[0] === 0xff && u[1] === 0xd8) return 'image/jpeg'; if (String.fromCharCode(...u.slice(0, 4)) === 'RIFF' && String.fromCharCode(...u.slice(8, 12)) === 'WEBP') return 'image/webp'; return null; }

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), p = url.pathname, db = env.DATA.get(env.DATA.idFromName('utama')), sandi = env.SANDI || '';
    if (!['GET', 'HEAD'].includes(req.method) && req.headers.get('origin') !== url.origin) return json({ salah: 'asal tidak dikenal' }, 403);

    /* ----- publik ----- */
    if (p === '/api/data' && req.method === 'GET') {
      const d = await db.data(); d.tutupPilihan = (d.sembunyi || []).filter(x => /^[mk]-/.test(x)); delete d.sembunyi;
      return json({ data: d, porto: await db.porto() }, 200, PUB(30));
    }
    if (p === '/api/katalog' && req.method === 'GET') {
      const kunci = new Request(url.origin + '/api/katalog?v=' + encodeURIComponent(url.searchParams.get('v') || ''), { method: 'GET' });
      const ada = await caches.default.match(kunci); if (ada) return ada;
      const [{ ada: nyambung, dokumen }, d] = await Promise.all([katalog(env), db.data()]), tutup = new Set(d.sembunyi || []);
      const r = json({ ada: nyambung, dokumen: dokumen.filter(x => !tutup.has(x.id)) }, 200, PUB(120));
      if (nyambung) ctx.waitUntil(caches.default.put(kunci, r.clone()));
      return r;
    }
    let m = p.match(/^\/k\/(pp-\d{3,6}-v\d{1,4})$/);
    if (m && req.method === 'GET') {
      const ada = await caches.default.match(new Request(url.origin + p)); if (ada) return ada;
      const [{ dokumen }, d] = await Promise.all([katalog(env), db.data()]);
      if (!dokumen.some(x => x.id === m[1]) || (d.sembunyi || []).includes(m[1])) return json({ salah: 'tidak ada' }, 404);
      let g; try { g = await env.CHASSIS.gambar(m[1]); } catch { g = null; }
      if (!g) return json({ salah: 'tidak ada' }, 404);
      const r = beri(g.isi, 200, g.tipe, { ...PUB(86400), 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:" });
      ctx.waitUntil(caches.default.put(new Request(url.origin + p), r.clone()));
      return r;
    }
    m = p.match(/^\/p\/([a-z0-9]{12})(-k)?\.(webp|jpg)$/);
    if (m && req.method === 'GET') {
      const b = await db.gambarPorto(m[1], !!m[2]); if (!b) return json({ salah: 'tidak ada' }, 404);
      return beri(b, 200, jenisGambar(b) || 'application/octet-stream', PUB(604800));
    }

    /* ----- admin ----- */
    const adminArea = p === '/admin' || p === '/admin/' || p.startsWith('/api/admin/') || p === '/masuk' || p === '/keluar';
    if (adminArea && sandi.length < MIN_SANDI) return beri(`<!DOCTYPE html><meta charset="utf-8"><p style="font:16px Arial;padding:24px">Halaman admin masih terkunci karena kata sandinya belum dipasang. Di Cloudflare, buka Worker <b>pricelist</b>, lalu Settings, Variables and Secrets, Add. Pilih tipe <b>Secret</b>, nama <b>SANDI</b>, isi minimal ${MIN_SANDI} karakter.</p>`, 503, 'text/html; charset=utf-8');
    if (p === '/masuk' && req.method === 'POST') {
      const asal = req.headers.get('cf-connecting-ip') || '-'; if (!(await db.bolehCoba(asal))) return halamanMasuk('Terlalu banyak percobaan. Coba lagi 15 menit lagi.', 429);
      const isi = String((await req.formData()).get('sandi') || '');
      if (!sama(await tanda('banding', isi), await tanda('banding', sandi))) { await db.catatGagal(asal); return halamanMasuk('Kata sandi salah.', 401); }
      const habis = Date.now() + HARI * 864e5;
      return beri(null, 303, 'text/plain', { location: '/admin', 'set-cookie': `sesi=${habis}.${await tanda(sandi, 'sesi|' + habis)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${HARI * 86400}` });
    }
    if (p === '/keluar' && req.method === 'POST') return beri(null, 303, 'text/plain', { location: '/', 'set-cookie': 'sesi=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0' });
    if (adminArea) {
      const c = (req.headers.get('cookie') || '').match(/(?:^|;\s*)sesi=(\d+)\.([0-9a-f]{64})(?:;|$)/);
      const masuk = c && +c[1] > Date.now() && sama(c[2], await tanda(sandi, 'sesi|' + c[1]));
      if (!masuk) return p.startsWith('/api/') ? json({ salah: 'belum masuk' }, 401) : halamanMasuk('', 401);
      if (p === '/admin' || p === '/admin/') return beri(adminHtml, 200, 'text/html; charset=utf-8', { 'x-frame-options': 'DENY', 'x-robots-tag': 'noindex' });
      if (p === '/api/admin/data' && req.method === 'GET') { const [d, k] = await Promise.all([db.data(), katalog(env)]); return json({ data: d, porto: await db.porto(), katalog: k }); }
      if (p === '/api/admin/data' && req.method === 'PUT') {
        const t = await req.text(); if (enc.encode(t).length > MAKS_DATA) return json({ salah: 'terlalu besar' }, 413);
        let d; try { d = JSON.parse(t); } catch { return json({ salah: 'bukan JSON' }, 400); }
        const b = bersihkan(d); if (!b.olahraga.length || !b.series.length) return json({ salah: 'minimal 1 olahraga dan 1 series' }, 400);
        await db.simpan(JSON.stringify(b)); return json({ ok: true, data: b });
      }
      if (p === '/api/admin/porto' && req.method === 'POST') {
        let f; try { f = await req.formData(); } catch { return json({ salah: 'isi tidak terbaca' }, 400); }
        const besar = f.get('besar'), kecil = f.get('kecil');
        if (!(besar instanceof File) || !(kecil instanceof File)) return json({ salah: 'gambar tidak ada' }, 400);
        if (besar.size > MAKS_BESAR || kecil.size > MAKS_KECIL) return json({ salah: 'gambar terlalu besar' }, 413);
        const B = await besar.arrayBuffer(), K = await kecil.arrayBuffer();
        if (!jenisGambar(B) || !jenisGambar(K)) return json({ salah: 'hanya JPG atau WebP' }, 400);
        const id = hex(crypto.getRandomValues(new Uint8Array(6)));
        const ok = await db.tambahPorto({ id, judul: teks(f.get('judul'), 80), olahraga: kode(String(f.get('olahraga') || '')) || '', tahun: teks(f.get('tahun'), 10), ket: teks(f.get('ket'), 160), w: angka(f.get('w'), 1e4), h: angka(f.get('h'), 1e4) }, B, K);
        return ok ? json({ ok: true, id }, 201) : json({ salah: `maksimal ${MAKS_PORTO} foto` }, 409);
      }
      m = p.match(/^\/api\/admin\/porto\/([a-z0-9]{12})$/);
      if (m && req.method === 'PATCH') { let d; try { d = await req.json(); } catch { return json({ salah: 'bukan JSON' }, 400); } return (await db.ubahPorto(m[1], { judul: teks(d.judul, 80), olahraga: kode(String(d.olahraga || '')) || '', tahun: teks(d.tahun, 10), ket: teks(d.ket, 160) })) ? json({ ok: true }) : json({ salah: 'tidak ada' }, 404); }
      if (m && req.method === 'DELETE') return (await db.hapusPorto(m[1])) ? json({ ok: true }) : json({ salah: 'tidak ada' }, 404);
      return json({ salah: 'tidak ada' }, 404);
    }
    if (p.startsWith('/api/')) return json({ salah: 'tidak ada' }, 404);

    /* ----- file halaman ----- */
    const r = await env.ASSETS.fetch(req), h = new Headers(r.headers);
    for (const [k, v] of Object.entries(KEPALA)) h.set(k, v);
    if (!h.has('cache-control') || /html/.test(h.get('content-type') || '')) h.set('cache-control', 'public, max-age=60');
    return new Response(r.body, { status: r.status, headers: h });
  }
};
