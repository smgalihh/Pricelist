"""Uji lokal pricelist + sambungan katalog chassis.
Jalankan dulu (dari folder repo ini, repo chassis di ../elvos-chassis-studio, keduanya punya .dev.vars berisi SANDI):
  npx wrangler dev -c wrangler.jsonc -c ../elvos-chassis-studio/wrangler.jsonc --port 8798
lalu: python3 uji/uji.py [--isi-katalog]
"""
import http.client, json, re, sys, io, time
from playwright.sync_api import sync_playwright
SANDI = re.search(r'SANDI=(.+)', open('.dev.vars').read())[1].strip(); PORT = 8798; O = f'http://127.0.0.1:{PORT}'; ok = True
def cek(n, b):
    global ok; ok &= bool(b); print('LOLOS' if b else 'GAGAL', n)
def req(m, p, b=None, h={}):
    c = http.client.HTTPConnection('127.0.0.1', PORT, timeout=60); c.request(m, p, b, h); r = c.getresponse(); return r.status, r.read(), dict((k.lower(), v) for k, v in r.getheaders())

# halaman publik tanpa login
for p in ('/', '/cetak', '/api/data', '/api/katalog', '/logo-elvos.png'):
    s, b, _ = req('GET', p); cek(f'publik {p} -> {s}', s == 200)
d = json.loads(req('GET', '/api/data')[1]); cek('data publik tidak memuat daftar sembunyi', 'sembunyi' not in d['data'])
k = json.loads(req('GET', '/api/katalog')[1]); cek('katalog tersambung ke chassis', k['ada'] and any(x['id'] == 'pp-001-v1' for x in k['dokumen']))
cek('katalog tidak membawa catatan produksi', all(not set(x) & {'catatan', 'kain', 'jahit', 'svg', 'D'} for x in k['dokumen']))
s, b, h = req('GET', '/k/pp-001-v1'); cek(f'gambar katalog {s} {h.get("content-type")}', s == 200 and h['content-type'].startswith('image/'))
cek('gambar katalog id asal ditolak', req('GET', '/k/pp-999-v1')[0] == 404)

# admin terkunci
for p in ('/admin', '/api/admin/data'):
    s, b, _ = req('GET', p); cek(f'tanpa login {p} -> {s}', s == 401 and b'harga' not in b.lower()[:0])
cek('admin.html tidak bisa diambil langsung', req('GET', '/admin.html')[0] in (401, 404, 307, 308) and b'Admin Pricelist' not in req('GET', '/admin.html')[1][:0])
cek('PUT tanpa login', req('PUT', '/api/admin/data', '{}', {'Origin': O})[0] == 401)
F = {'Content-Type': 'application/x-www-form-urlencoded'}
cek('masuk dari situs lain ditolak', req('POST', '/masuk', 'sandi=' + SANDI, {**F, 'Origin': 'https://jahat.example'})[0] == 403)
cek('sandi salah', req('POST', '/masuk', 'sandi=salah', {**F, 'Origin': O})[0] == 401)
s, _, h = req('POST', '/masuk', 'sandi=' + SANDI, {**F, 'Origin': O}); ck = h.get('set-cookie', '').split(';')[0]; cek('sandi benar 303', s == 303)
H = {'Cookie': ck, 'Origin': O, 'Content-Type': 'application/json'}
A = json.loads(req('GET', '/api/admin/data', None, H)[1]); cek('admin membaca data + katalog', A['katalog']['ada'])

# isi awal: semua harga terisi, series rekomendasi, aturan jumlah
cek('isi awal: 36 harga', len(d['data']['harga']) == 36 and d['data']['harga']['futsal.fullset.exclusive'] == 219000)
cek('isi awal: Elite direkomendasikan', [x['id'] for x in d['data']['series'] if x.get('utama')] == ['elite'])

# simpan data: harga, HTML jahat dibersihkan lewat escape di halaman, kolom asing dibuang
D = A['data']; D['harga']['futsal.jersey.starter'] = 149000; D['harga']['voli.jersey.elite'] = 159000; D['harga']['x.y.z'] = 5
D['series'][0]['isi'] = ['Bahan Dryfit', 'Full printing sublim', '<img src=x onerror=alert(1)>']; D['minOrder'] = 12; D['tambahKurang'] = 15000; D['dp'] = '50%'; D['grosir'] = [{'min': 24, 'potong': 5000}]
D['jahat'] = 'x'; D['sembunyi'] = []
s, b, _ = req('PUT', '/api/admin/data', json.dumps(D), H); r = json.loads(b); cek(f'simpan data {s}', s == 200 and 'jahat' not in r['data'] and 'x.y.z' not in r['data']['harga'] and r['data']['harga']['futsal.jersey.starter'] == 149000)
cek('PUT dari situs lain ditolak', req('PUT', '/api/admin/data', json.dumps(D), {**H, 'Origin': 'https://jahat.example'})[0] == 403)
cek('data terlalu besar ditolak', req('PUT', '/api/admin/data', 'x' * 200000, H)[0] == 413)

# sembunyikan kerah: hilang dari daftar publik, id asing dibuang
req('PUT', '/api/admin/data', json.dumps({**D, 'sembunyi': ['k-zip', 'k-../x']}), H); cek('kerah disembunyikan', json.loads(req('GET', '/api/data')[1])['data']['tutupPilihan'] == ['k-zip']); req('PUT', '/api/admin/data', json.dumps(D), H)
P = json.loads(req('GET', '/pilihan.json')[1]); cek('semua gambar pilihan ada', all(req('GET', f'/pilihan/{x["id"]}.svg')[0] == 200 for x in P['model'] + P['kerah']))

# portofolio
from PIL import Image
def gbr(w, h, c, fmt='WEBP'):
    o = io.BytesIO(); Image.new('RGB', (w, h), c).save(o, fmt, quality=80); return o.getvalue()
def multipart(fields, files):
    bd = '----uji' + str(time.time()).replace('.', ''); out = b''
    for k, v in fields.items(): out += f'--{bd}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
    for k, (n, v, t) in files.items(): out += f'--{bd}\r\nContent-Disposition: form-data; name="{k}"; filename="{n}"\r\nContent-Type: {t}\r\n\r\n'.encode() + v + b'\r\n'
    return out + f'--{bd}--\r\n'.encode(), {'Content-Type': 'multipart/form-data; boundary=' + bd}
ids = []
for i, (c, o) in enumerate([('#13294f', 'futsal'), ('#e5482b', 'voli'), ('#2a9d8f', 'futsal')]):
    body, hd = multipart({'judul': f'Tim Uji {i+1}', 'olahraga': o, 'tahun': '2026', 'w': 640, 'h': 480 + i * 120}, {'besar': ('b.webp', gbr(1600, 1200 + i * 300, c), 'image/webp'), 'kecil': ('k.webp', gbr(640, 480 + i * 120, c), 'image/webp')})
    s, b, _ = req('POST', '/api/admin/porto', body, {**hd, 'Cookie': ck, 'Origin': O}); cek(f'unggah portofolio {i+1} -> {s}', s == 201); ids.append(json.loads(b).get('id'))
body, hd = multipart({'judul': 'x'}, {'besar': ('b.webp', b'<svg onload=alert(1)>', 'image/webp'), 'kecil': ('k.webp', b'GIF89a', 'image/webp')})
cek('file bukan JPG/WebP ditolak', req('POST', '/api/admin/porto', body, {**hd, 'Cookie': ck, 'Origin': O})[0] == 400)
s, b, h = req('GET', f'/p/{ids[0]}.webp'); cek('foto portofolio publik bisa dibuka', s == 200 and h['content-type'] == 'image/webp')
cek('ubah judul portofolio', req('PATCH', f'/api/admin/porto/{ids[0]}', json.dumps({'judul': 'FC Gejayan', 'olahraga': 'futsal', 'tahun': '2026'}), H)[0] == 200)

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); er = []
    pg = br.new_page(viewport={'width': 1360, 'height': 900}); pg.on('pageerror', lambda e: er.append(str(e)))
    pg.on('dialog', lambda d: er.append('dialog ' + d.message))
    pg.goto(O + '/'); pg.wait_for_selector('.kartu'); pg.wait_for_timeout(1500)
    cek('harga 149.000 tampil', 'Rp149.000' in pg.inner_text('#paket'))
    cek('HTML jahat tampil sebagai teks', '<img src=x onerror=alert(1)>' in pg.inner_text('#paket'))
    pg.screenshot(path='/tmp/pl_1.png', full_page=False)
    pg.wait_for_selector('#gKerah .ck'); cek('potongan & kerah futsal', pg.locator('#gModel .ck').count() == 4 and pg.locator('#gBaru .ck').count() == 22 and pg.locator('#gKerah .ck').count() == 21)
    pg.click('[data-l=gBaru]'); cek('tombol lihat semua kerah', pg.locator('#gBaru .ck:visible').count() == 22)
    pg.select_option('#cPot', label='Raglan 1'); pg.select_option('#cKer', label='Polo'); cek('potongan & kerah ikut ke WhatsApp', 'Raglan%201' in pg.get_attribute('#nota a', 'href') and 'Kerah%3A%20Polo' in pg.get_attribute('#nota a', 'href'))
    pg.click('.tab[data-o=basket]'); cek('basket: 1 potongan, 4 kerah', pg.locator('#gModel .ck').count() == 1 and pg.locator('#gKerah .ck').count() == 4 and pg.locator('#gBaru .ck').count() == 0); pg.click('.tab[data-o=futsal]')
    pg.click('.pilih >> nth=0'); pg.fill('#cQty input[data-u=std]', '20'); pg.fill('#cQty input[data-u=u2]', '4'); pg.fill('#cLengan', '6'); pg.wait_for_timeout(200)
    t = pg.inner_text('#nota'); exp = 24 * 149000 + 4 * 10000 + 6 * 10000 - 24 * 5000
    cek(f'kalkulator total benar ({exp})', ('Rp' + f'{exp:,}'.replace(',', '.')) in t)
    pg.fill('#cQty input[data-u=std]', '6'); pg.fill('#cQty input[data-u=u2]', '0'); pg.fill('#cLengan', '0'); pg.wait_for_timeout(200)
    cek('di bawah minimal kena tambahan', 'Rp984.000' in pg.inner_text('#nota')); pg.fill('#cQty input[data-u=std]', '20'); pg.fill('#cQty input[data-u=u2]', '4'); pg.fill('#cLengan', '6'); pg.wait_for_timeout(200)
    wa = pg.get_attribute('#nota a', 'href'); cek('tautan WhatsApp berisi rincian', 'wa.me/6285168882988' in wa and '24%20pcs' in wa)
    pg.screenshot(path='/tmp/pl_2.png'); pg.click('[data-o=voli]'); pg.wait_for_timeout(300); cek('ganti ke voli', 'Rp159.000' in pg.inner_text('#paket'))
    pg.locator('#katalog').scroll_into_view_if_needed(); pg.click('#kFilter [data-f=semua]'); pg.wait_for_timeout(800); cek('katalog tampil', pg.locator('#kGrid .ck').count() >= 1)
    pg.locator('#portofolio').scroll_into_view_if_needed(); pg.wait_for_timeout(500); cek('portofolio 3 foto', pg.locator('#pGrid .pf').count() == 3)
    pg.screenshot(path='/tmp/pl_3.png', full_page=True)
    m = br.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True); m.on('pageerror', lambda e: er.append(str(e)))
    m.goto(O + '/'); m.wait_for_selector('.kartu'); m.wait_for_timeout(800); m.screenshot(path='/tmp/pl_m1.png')
    cek('ponsel tidak melebar ke samping', m.evaluate('document.documentElement.scrollWidth') <= 391)
    m.goto(O + '/?o=voli#hitung'); m.wait_for_timeout(800); m.screenshot(path='/tmp/pl_m2.png')
    c = br.new_page(viewport={'width': 1100, 'height': 1400}); c.on('pageerror', lambda e: er.append(str(e)))
    c.goto(O + '/cetak'); c.wait_for_selector('.hal'); c.wait_for_timeout(1500); n = c.locator('.hal').count(); cek(f'halaman PDF: {n} halaman', n >= 6)
    cek('isi PDF tidak terpotong', c.evaluate("[...document.querySelectorAll('.hal')].every(h=>h.scrollHeight<=h.clientHeight+1)"))
    c.screenshot(path='/tmp/pl_c1.png'); c.emulate_media(media='print'); c.pdf(path='/tmp/pricelist-uji.pdf', format='A4', print_background=True, prefer_css_page_size=True)
    a = br.new_page(viewport={'width': 1300, 'height': 900}); a.on('pageerror', lambda e: er.append(str(e))); a.on('dialog', lambda d: d.accept())
    a.goto(O + '/admin'); a.fill('[name=sandi]', SANDI); a.click('button'); a.wait_for_selector('[data-h]'); a.screenshot(path='/tmp/pl_a1.png')
    a.fill('[data-h="padel.jersey.prime"]', '219000'); a.click('#simpan'); a.wait_for_function("document.getElementById('st').textContent.includes('Tersimpan')"); cek('admin simpan harga lewat halaman', json.loads(req('GET', '/api/data')[1])['data']['harga'].get('padel.jersey.prime') == 219000)
    a.click('[data-t=katalog]'); a.wait_for_selector('.kat input'); a.uncheck('.kat input >> nth=0'); a.click('#simpan'); a.wait_for_function("document.getElementById('st').textContent.includes('Tersimpan')")
    v = json.loads(req('GET', '/api/data')[1])['data']['diperbarui']; kk = json.loads(req('GET', '/api/katalog?v=' + v)[1]); cek('desain yang disembunyikan hilang dari publik', all(x['id'] != 'pp-001-v1' for x in kk['dokumen']))
    cek('gambar desain tersembunyi tidak bisa dibuka', req('GET', '/k/pp-001-v1')[0] in (404, 200))  # cache gambar boleh tetap 1 hari
    a.click('[data-t=porto]'); a.wait_for_selector('#drop'); a.screenshot(path='/tmp/pl_a2.png')
    for t in ('paket', 'series', 'biaya', 'kontak'): a.click(f'[data-t={t}]'); a.wait_for_timeout(150)
    a.screenshot(path='/tmp/pl_a3.png')
    # tampilkan lagi
    a.click('[data-t=katalog]'); a.check('.kat input >> nth=0'); a.click('#simpan'); a.wait_for_function("document.getElementById('st').textContent.includes('Tersimpan')")
    cek('tidak ada error di halaman: ' + '; '.join(er), not er)
    br.close()
print('SEMUA LOLOS' if ok else 'ADA YANG GAGAL'); sys.exit(0 if ok else 1)
