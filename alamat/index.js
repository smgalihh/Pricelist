// Meneruskan permintaan apa adanya (alamat, header, cookie, isi) ke Worker aplikasi.
export default { fetch: (req, env) => env.APP.fetch(req) };
