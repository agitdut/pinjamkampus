# BUILD-STATUS — PinjamKampus (Cosmo Hacks 2026)

Update 20 Des 2026 (sesi build pertama, atas "gas cosmo" user).

## Selesai sesi ini — MVP lokal lengkap, bukan cuma kerangka

- `index.html`, `styles.css`, `seed.js`, `logic.js`, `app.js` — vanilla,
  tanpa build step/CDN/backend/API berbayar. UI Inggris, konteks kampus
  Indonesia, jam demo tetap 21 Des 2026 (deterministik).
- Catalog: 12 barang, filter cari/kategori/zona, pemilih rentang tanggal,
  label Booked + rentang bentrok, pending count, skor kepercayaan pemilik.
- Item detail: kalender ketersediaan 14 hari + form request; penolakan
  bentrok menyebut rentang + peminjam yang bentrok.
- My Loans: timeline Requested→Approved→Picked up→Returned, banner
  due-soon/overdue, input kode pickup, kode return sekali pakai.
- Owner view: approve/decline permintaan masuk (HDMI), daftar overdue
  (power bank Bima telat 2 hari), Demo owner simulation untuk request
  sendiri agar alur penuh bisa didemo satu perangkat.
- Kode sekali pakai 6 karakter (hash di state, replay ditolak, kode
  pickup tidak bisa jadi kode return, kode salah tidak menghabiskan).
- Skor kepercayaan rumus plan (80 +2 tepat waktu maks +20, −8/hari telat
  maks −40/pinjaman, clamp 0–100) + panel "How trust works" berisi
  rumus dan tabel semua pengguna.
- Persistensi localStorage + tombol Reset demo ke seed persis.
- README lengkap + disclosure AI + batas prototipe jujur.

## Verifikasi

- `node --test tests/logic.test.js` — **9/9 lulus** (bentrok, state
  machine, kode sekali pakai, skor, konsistensi seed/adegan demo).
- E2E headless Chromium (CDP) alur demo penuh: katalog 12 kartu →
  request tripod 22 Des ditolak bentrok (pesan menyebut booking Sari) →
  request 21 Des terkirim → approve di simulasi → kode pickup muncul →
  kode salah ditolak → pickup sukses → kode pickup sebagai return
  ditolak → return sukses tepat waktu → trust 88→90 → Reset kembali 88.
- Screenshot QA desktop + mobile + item detail + My Loans + Owner view
  di `screenshots/`. Bug modal kosong (hidden kalah display:grid)
  ditemukan dari screenshot dan diperbaiki.

## Belum dilakukan (menunggu persetujuan user / sesi berikutnya)

- Repo GitHub publik + push (wajib untuk submit, commit di dalam window).
- Deploy hosting statis (opsional, untuk link demo Devpost).
- Video demo 2–3 menit, sebut College/University di awal (naskah di
  BUILD-PLAN §4; target rekam 13–17 Jan setelah jeda Bittensor).
- Isi Devpost draft (deskripsi Inggris, screenshot, link repo/video),
  tampilkan isi persis ke user sebelum submit final.
- Submit sebelum 19 Jan 2027 05:00 WIB, target internal 18 Jan malam.
- Workshop bonus hanya bila rekaman tersedia dan tidak mengganggu.

Catatan: registrasi Devpost solo College/Indonesia + join Discord sudah
selesai 18 Des 2026 (BRIEF/CHECKLIST lama yang menyebut pending sudah
tidak berlaku).
