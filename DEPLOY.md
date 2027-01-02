# Deploy Karira ke InfinityFree (domain .page.gd)

Panduan langkah demi langkah. Karira adalah situs statis (HTML/CSS/JS) + satu file
PHP untuk cloud database, jadi yang di-upload cuma isi folder `dist/`.

**Hasil akhir:** situs live di `https://NAMAANDA.page.gd`, dan tombol
**Save to cloud / Load from cloud** di Admin → Data & backup menyimpan seluruh
data — termasuk foto yang di-upload — ke database MySQL hosting.

---

## 0. Build dulu (di komputer)

```powershell
npm run build
```

Hasilnya folder `dist/` yang sudah berisi:

| File | Fungsi |
| --- | --- |
| `index.html` + `assets/` | Aplikasi React (sudah termasuk boot splash & routing) |
| `api.php` | API cloud sync (meta / load / save) — bikin tabel otomatis |
| `config.php` | Kredensial MySQL — **diedit di server**, bukan di sini |
| `.htaccess` | Rewrite SPA (URL seperti `/jobs/xxx` tetap jalan) + blokir `config.php` |

> `config.php` di `dist/` masih versi template. Jangan khawatir — nilai
> placeholder-nya tidak dipakai sampai Anda mengeditnya di panel hosting.

---

## 1. Daftar akun InfinityFree

1. Buka <https://www.infinityfree.com> → **Sign Up** (gratis, tanpa kartu kredit).
2. Verifikasi email, lalu login ke client area.
3. Klik **Hosting** → **Create Account**.
4. Pilih domain: masukkan nama yang diinginkan (mis. `karira`) lalu pilih
   ekstensi **`.page.gd`** (domain gratis milik InfinityFree — langsung aktif,
   tanpa setup DNS).
   - Jika `page.gd` tidak muncul di daftar, cek tab **Free Subdomain** /
     opsi domain gratis lain saat pembuatan.
5. Tunggu status account **Active** (biasanya beberapa menit, maksimal beberapa
   jam untuk akun baru).

---

## 2. Buat database MySQL

1. Di panel hosting → menu **MySQL Databases**.
2. **Create New Database** → beri nama (mis. `karira`), submit.
3. **Create New User** → isi username + password, submit. Centang semua
   permission untuk user tadi.
4. **Add User To Database** → pilih user + database → **Add** → pilih
   **All Privileges** → Go.
5. Catat 4 nilai ini (tertera di halaman database):

   ```
   Host:     sqlXXX.epizy.com   (bukan localhost!)
   Database: epiz_XXXXXX_karira
   Username: epiz_XXXXXX_karira
   Password: (yang tadi dibuat)
   ```

Tabel **tidak perlu dibuat** — `api.php` otomatis membuat tabel
`karira_workspace` pada save/load pertama.

---

## 3. Upload file ke `htdocs`

**Cara cepat — upload zip (disarankan):**

1. Ambil `karira-deploy.zip` di folder project (sudah dibuat saat persiapan;
   kalau belum ada, jalankan `npm run build` lalu zip isi folder `dist/`).
2. Panel → **Online File Manager** → masuk ke folder `htdocs/`.
3. Upload `karira-deploy.zip` → klik kanan → **Extract** → OK → hapus zip-nya.
   Hasilnya langsung:

   ```
   htdocs/
   ├── index.html
   ├── assets/          ← folder
   ├── api.php
   ├── config.php
   └── .htaccess
   ```

**Cara manual — upload file satu per satu:**

1. Panel → **Online File Manager** → masuk ke folder `htdocs/`.
2. Upload **seluruh isi** folder `dist/` dari komputer Anda (bukan folder
   `dist`-nya, isinya saja) ke `htdocs/`:

   ```
   htdocs/
   ├── index.html
   ├── assets/          ← folder
   ├── api.php
   ├── config.php
   └── .htaccess
   ```

   - File Manager sering **menyembunyikan file yang diawali titik** — aktifkan
     opsi *Show hidden files* agar `.htaccess` ikut ter-upload. Tanpa
     `.htaccess`, halaman detail (`/jobs/xxx`) akan error 404.
   - Jika upload `.htaccess` ditolak, buat file baru bernama `.htaccess` di
     `htdocs/` dan tempel isinya dari `public/.htaccess`.

---

## 4. Isi kredensial database di `config.php`

1. Di File Manager: klik kanan `config.php` → **Edit**.
2. Ganti 4 baris placeholder:

   ```php
   'host' => 'sqlXXX.epizy.com',
   'name' => 'epiz_XXXXXX_karira',
   'user' => 'epiz_XXXXXX_karira',
   'pass' => 'password-anda',
   ```

3. Pastikan `'driver' => 'mysql'` (sudah default) → **Save**.

**Opsional — kunci API:** ganti `'apiKey' => ''` menjadi mis.
`'apiKey' => 'kata-rahasia-123'`, lalu masukkan kata yang sama di
Admin → Data & backup → **API key**. Tanpa ini pun API sudah aman untuk
pemakaian pribadi (hanya menyimpan 1 dokumen backup).

---

## 5. Aktifkan HTTPS (SSL gratis)

1. Panel → **SSL/TLS** → **Enable Let's Encrypt** untuk domain `.page.gd` Anda.
2. Tunggu status aktif (biasanya 1–5 menit).
3. Akses situs via `https://NAMAANDA.page.gd`.

---

## 6. Test end-to-end

1. Buka situs Anda → **Admin** → login (seed: lihat README, default `admin`).
2. Buka **Admin → Data & backup**.
3. Kartu **Cloud database (MySQL)**:
   - Status hijau *Connected, but no cloud backup yet* = API terjangkau ✓
   - Klik **Save to cloud** → status berubah *Last saved … stored in SQL* ✓
4. Upload satu foto dulu (mis. logo brand di Admin → Appearance) sebelum save,
   lalu buka `https://NAMAANDA.page.gd/api.php?action=load` — di antara isi
   JSON-nya harus ada `"logoUrl":"data:image/..."`. Itu bukti **foto sudah
   tersimpan di database SQL**.
5. Untuk memulihkan di browser/device lain: **Load from cloud** → konfirmasi
   *Replace my data* → seluruh data + foto kembali.

---

## Catatan & limitasi

- **Model data:** seluruh workspace disimpan sebagai **satu dokumen JSON**
  dalam 1 baris tabel `karira_workspace` (envelope `app` + `schemaVersion` +
  `data`). Foto ikut di dalam JSON sebagai data URL — karena itu upload foto
  otomatis dikompres (maks 2 MB, di-resize) supaya ringan.
- **localStorage tetap primary.** Aplikasi jalan penuh offline; cloud adalah
  cadangan manual (Save/Load). Kombinasi terbaik: Save to cloud setelah ada
  perubahan penting, dan Export JSON sebagai backup kedua.
- **Payload terlalu besar (413):** naikkan `post_max_size` di panel
  (menu PHP Settings) atau kurangi jumlah foto yang disimpan.
- **Free tier InfinityFree:** ada batas bandwidth/kunjungan dan situs idle
  bisa kena delay saat dibuka pertama kali — wajar untuk paket gratis.
- **Data aman selama** akun hosting aktif. Backup lokal (Export JSON) tetap
  disarankan secara berkala.

---

## Testing lokal (opsional)

Butuh PHP 8+ di komputer:

```powershell
npm run build
# ubah 'driver' => 'mysql' menjadi 'sqlite' di dist\config.php (untuk tes)
php -S 127.0.0.1:8099 -t dist
```

Buka `http://127.0.0.1:8099` — API memakai file SQLite lokal, tidak menyentuh
MySQL. Kembalikan ke `mysql` sebelum upload ke hosting.
