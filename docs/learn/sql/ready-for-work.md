---
title: "Ready for Work"
description: "Alur menangani permintaan data, memeriksa hasil, menyampaikan temuan, dan simulasi satu hari kerja dengan permintaan dari semua section."
---

Sembilan section sudah kamu lewati. Kamu bisa membaca data, memfilternya, meringkasnya, menggabungkan tabel, menulis query bertingkat, mengolah teks dan tanggal, membandingkan antarbaris, mengubah data dengan aman, dan membaca rencana eksekusi.

Di pekerjaan sungguhan, semua itu jarang datang satu per satu. Permintaan datang lewat pesan singkat, kadang terburu-buru, kadang ambigu, dan hampir selalu menyimpan sesuatu yang tidak disebutkan. Orang yang dipercaya memegang data bukan yang paling hafal syntax. Mereka adalah orang yang **berhenti sebentar sebelum menjawab**: memeriksa angka, menemukan keanehan, dan bertanya balik di saat yang tepat.

Section ini tidak memperkenalkan perintah SQL baru. Isinya cara bekerja: alur menangani permintaan, cara memeriksa hasil sebelum dikirim, cara menyampaikan temuan, lalu **simulasi satu hari kerja** dengan sepuluh permintaan dari semua section. Di akhir, kita membahas cara menceritakan pekerjaanmu kepada calon rekan kerja atau atasan.

## Sebelum mulai

### Peta seri

Halaman ini adalah section 10, section terakhir dari seri [Learn SQL](/learn/sql/). Daftar lengkapnya ada di halaman ringkasan seri.

### Yang akan kamu kuasai

Setelah section ini, kamu bisa:

1. Menangani permintaan data dengan alur yang sama setiap kali, dari membaca pesan sampai mengirim hasil.
2. Mengubah permintaan yang ambigu menjadi pertanyaan balik yang jelas.
3. Memeriksa hasil query dengan rekonsiliasi angka sebelum hasilnya dipakai orang lain.
4. Menulis pesan hasil yang memuat jawaban, asumsi, dan keanehan.
5. Mengerjakan sepuluh permintaan campuran dalam satu sesi kerja.
6. Menceritakan pekerjaanmu dengan contoh nyata, termasuk keanehan yang kamu temukan.

### Cara belajar dengan halaman ini

Bagian pertama (Bab 1-4) adalah **contoh yang dikerjakan**: kami menunjukkan setiap langkah dengan satu permintaan sungguhan. Bagian kedua (Bab 5) adalah **simulasi**: kamu mengerjakan sendiri, lalu membandingkan dengan pembahasan.

Semua query dan hasil di halaman ini kami jalankan langsung di PostgreSQL 16, pada data latihan dari section-section sebelumnya. Kalau hasilmu berbeda, periksa dulu apakah data latihanmu masih dalam keadaan awal.

**Waktu yang dibutuhkan:** 1 jam membaca, ditambah 2 jam simulasi.

**Bekal yang dibutuhkan:** [Section 1](/learn/sql/select) sampai 9. Tidak ada materi baru, tapi hampir semua materi lama dipakai.

## Data latihan kita

Kita memakai tabel yang sudah kamu kenal. Kalau ada yang belum dibuat atau sudah berubah, jalankan ulang script setup-nya.

| Tabel | Isi | Script setup |
| --- | --- | --- |
| `employees`, `departments` | 8 karyawan, 4 departemen | [Section 1](/learn/sql/select) |
| `orders`, `salary_grades` | 6 pesanan, 3 golongan gaji | [Section 4](/learn/sql/join) |
| `contacts` | 4 kontak dengan email dan telepon berantakan | [Section 6](/learn/sql/case-functions) |
| `transaksi_besar`, `customers` | 200.000 transaksi, 20.000 pelanggan | [Section 9](/learn/sql/indexes-explain) |

Ingat keanehan yang sengaja kami tanam sejak Section 1. Semuanya akan muncul lagi di section ini:

- **Eko** belum punya departemen (`dept_id` NULL).
- **Fajar** belum punya data gaji (`salary` NULL).
- **Ayu** dan **Dewi** punya gaji sama, 7.500.
- Departemen **Finance** belum punya karyawan.
- Pesanan **106** milik karyawan id 9, yang tidak ada di tabel `employees`.
- Email di `contacts` dan `transaksi_besar` memakai huruf besar dan spasi yang tidak seragam.

Sejak [Section 6](/learn/sql/case-functions), kita memakai **tanggal acuan tetap: 1 Januari 2026**. "Hari ini" di semua contoh berarti tanggal itu.

## Bab 1: Alur menangani permintaan data

### 1.1 Kenapa perlu alur

Bayangkan dua orang menerima pesan yang sama: "Tolong hitung jumlah karyawan per departemen." Orang pertama langsung menulis query, mendapat angka dalam satu menit, lalu mengirimnya. Orang kedua butuh lima menit, tapi mengirim angka yang menjumlah dengan benar, menyebut satu karyawan yang tidak punya departemen, dan bertanya apakah departemen kosong perlu ditampilkan.

Laporan orang pertama bisa saja dipakai untuk rapat anggaran, lalu ketahuan salah dua minggu kemudian. Lima menit tambahan itu murah dibanding biaya laporan yang salah.

Alur di bawah ini mengubah kebiasaan orang kedua menjadi langkah yang bisa diulang.

### 1.2 Tujuh langkah

| Langkah | Yang dilakukan | Pertanyaan untuk dirimu |
| --- | --- | --- |
| 1. **Pahami** | baca permintaannya, cari kata yang bisa dibaca dua cara | apa keputusan yang akan diambil dengan angka ini? |
| 2. **Lihat datanya** | `SELECT * ... LIMIT 20`, hitung baris, cari NULL dan nilai aneh | apakah data ini cukup untuk menjawab? |
| 3. **Tulis bertahap** | mulai dari FROM dan WHERE, periksa hasil antara, baru tambah JOIN, GROUP BY, window function | apakah setiap tahap masih masuk akal? |
| 4. **Periksa** | lima pertanyaan ketelitian, lalu rekonsiliasi angka (Bab 3) | apakah totalnya cocok dengan sumber? |
| 5. **Ukur** | bila tabelnya besar atau query-nya akan dipakai berulang, `EXPLAIN ANALYZE` | apakah query ini aman dijalankan setiap hari? |
| 6. **Sampaikan** | jawaban, asumsi, keanehan, pertanyaan balik (Bab 4) | apa yang perlu diketahui peminta sebelum memakai angka ini? |
| 7. **Simpan** | simpan query beserta catatannya | bisakah aku atau orang lain mengulangnya bulan depan? |

Langkah 1 dan 6 tidak melibatkan SQL sama sekali. Justru di dua langkah itulah kesalahan paling mahal biasanya terjadi.

### 1.3 Contoh yang dikerjakan

**Permintaan dari Mas Yoga (HR):**
> "Tolong hitung jumlah karyawan per departemen, buat bahan rapat besok."

**Langkah 1. Pahami.** "Per departemen" terdengar jelas. Tapi ada dua hal yang belum jelas: apakah departemen tanpa karyawan perlu muncul, dan bagaimana dengan karyawan yang belum punya departemen? Untuk rapat, kemungkinan besar keduanya penting. Kita kerjakan dulu versi lengkapnya, lalu tanyakan.

**Langkah 2. Lihat datanya.**

```sql
SELECT id, name, dept_id FROM employees ORDER BY id;
SELECT * FROM departments;
```

Delapan karyawan, empat departemen. Eko punya `dept_id` NULL. Finance (id 4) tidak muncul di kolom `dept_id` siapa pun.

**Langkah 3. Tulis bertahap.** Versi pertama yang paling sering ditulis:

```sql
SELECT d.dept_name, COUNT(*) AS karyawan
FROM employees e
JOIN departments d ON d.id = e.dept_id
GROUP BY d.dept_name;
```

| dept_name | karyawan |
| --- | --- |
| HR | 1 |
| IT | 3 |
| Sales | 3 |

Totalnya 7. Kita punya 8 karyawan. Finance juga tidak muncul. INNER JOIN membuang Eko (tidak punya pasangan) dan Finance (tidak punya karyawan). Versi lengkapnya memakai FULL JOIN, supaya kedua sisi yang tidak berpasangan tetap muncul ([Section 4](/learn/sql/join)):

```sql
SELECT COALESCE(d.dept_name, '(tanpa departemen)') AS departemen,
       COUNT(e.id) AS karyawan
FROM departments d
FULL JOIN employees e ON e.dept_id = d.id
GROUP BY d.dept_name
ORDER BY d.dept_name NULLS LAST;
```

| departemen | karyawan |
| --- | --- |
| Finance | 0 |
| HR | 1 |
| IT | 3 |
| Sales | 3 |
| (tanpa departemen) | 1 |

`COUNT(e.id)`, bukan `COUNT(*)`. Untuk baris Finance, `COUNT(*)` akan menghitung 1, karena FULL JOIN tetap menghasilkan satu baris berisi NULL di sisi karyawan ([Section 3](/learn/sql/group-by)).

**Langkah 4. Periksa.** Jumlah semua baris: 0 + 1 + 3 + 3 + 1 = **8**, sama dengan `SELECT COUNT(*) FROM employees`. Tidak ada karyawan yang hilang, tidak ada yang terhitung dua kali.

**Langkah 5. Ukur.** Tabelnya delapan baris. Tidak perlu.

**Langkah 6. Sampaikan.**

> "Mas, jumlah karyawan per departemen: Sales 3, IT 3, HR 1, Finance 0. Totalnya 8.
> Satu catatan: Eko belum tercatat di departemen mana pun, jadi saya tampilkan terpisah sebagai '(tanpa departemen)'. Untuk rapat besok, apakah Eko perlu dimasukkan ke departemen tertentu, atau dibiarkan terpisah?"

**Langkah 7. Simpan.** Simpan query versi FULL JOIN, dengan satu baris komentar: `-- Termasuk departemen kosong dan karyawan tanpa departemen.`

🔍 **Di balik layar: kenapa INNER JOIN diam saja**
Database tidak pernah memberi peringatan saat JOIN membuang baris. Bagi PostgreSQL, Eko yang tidak punya pasangan bukan kesalahan. INNER JOIN memang didefinisikan hanya mengembalikan baris yang berpasangan. Karena itu, satu-satunya penjaga adalah kebiasaanmu: **bandingkan jumlah baris sebelum dan sesudah JOIN.**

📌 **Wajib ingat (Bab 1)**
> - **Pahami → lihat data → tulis bertahap → periksa → ukur → sampaikan → simpan.**
> - Langkah tanpa SQL (memahami dan menyampaikan) adalah tempat kesalahan paling mahal.
> - Bandingkan jumlah baris **sebelum dan sesudah** setiap JOIN.
> - Total hasil harus cocok dengan total sumber.

## Bab 2: Membaca permintaan

### 2.1 Kata yang bisa dibaca dua cara

Permintaan ditulis oleh orang yang sedang memikirkan keputusannya, bukan memikirkan tabelmu. Kata yang bagi mereka jelas sering punya beberapa arti di database. Kamus di bawah mengumpulkan kata yang paling sering menjebak, dan pertanyaan balik yang layak diajukan.

| Kata di permintaan | Bisa berarti | Pertanyaan balik |
| --- | --- | --- |
| "tahun ini", "bulan ini" | tahun kalender berjalan, 12 bulan terakhir, atau tahun buku perusahaan | "Maksudnya Januari sampai sekarang, atau 12 bulan terakhir?" |
| "per bulan" | bulan menurut UTC atau menurut jam lokal | "Batas bulannya pakai jam Jakarta?" |
| "rata-rata" | rata-rata (AVG), median, atau rata-rata per orang vs per transaksi | "Rata-rata per karyawan, atau per pesanan?" |
| "karyawan", "pelanggan" | semua yang tercatat, yang aktif, atau yang punya transaksi | "Termasuk yang sudah tidak aktif?" |
| "baru" | masuk tahun ini, 30 hari terakhir, atau belum pernah bertransaksi | "Baru sejak kapan?" |
| "tertinggi", "top 3" | dengan atau tanpa nilai kembar | "Kalau ada yang sama, ditampilkan semua?" |
| "total penjualan" | semua pesanan, atau hanya yang bisa dikaitkan ke karyawan | "Pesanan yang pemiliknya tidak jelas ikut dihitung?" |
| "semua" | benar-benar semua baris, atau semua yang relevan | "Daftar ini akan dipakai untuk apa?" |
| "rapi", "bersih" | format yang seragam, atau data yang benar | "Rapi untuk dibaca, atau untuk dipakai sistem lain?" |

### 2.2 Kapan bertanya, kapan langsung mengerjakan

Bertanya di setiap permintaan bisa melelahkan peminta. Pedoman praktisnya:

1. **Kalau dua tafsiran menghasilkan angka yang sama**, kerjakan saja, lalu sebut asumsimu di pesan hasil.
2. **Kalau dua tafsiran menghasilkan angka berbeda**, kerjakan keduanya bila cepat, kirim keduanya dengan penjelasan singkat. Peminta tinggal memilih.
3. **Kalau tafsiran yang salah bisa mengubah data atau merugikan orang**, tanya dulu sebelum mengerjakan. Ini berlaku untuk semua UPDATE, DELETE, dan perubahan struktur ([Section 8](/learn/sql/modifying-data)).

⚠️ **Jebakan: pertanyaan yang terlalu teknis.** "Mau pakai INNER JOIN atau LEFT JOIN?" tidak bisa dijawab oleh orang keuangan. Tanyakan dengan bahasa bisnis: "Departemen yang belum punya karyawan perlu ditampilkan dengan angka nol?"

📌 **Wajib ingat (Bab 2)**
> - Kata yang jelas bagi peminta sering punya beberapa arti di database: **waktu, rata-rata, siapa yang dihitung, nilai kembar**.
> - Angka sama di dua tafsiran → kerjakan, sebut asumsinya.
> - Angka berbeda → kirim keduanya, atau tanya.
> - Mengubah data → **tanya dulu**.
> - Bertanya dengan bahasa bisnis, bukan bahasa SQL.

## Bab 3: Memeriksa hasil sebelum dikirim

### 3.1 Lima pertanyaan ketelitian

Kamu sudah memakainya sejak Section 1. Di section ini, kelimanya menjadi langkah wajib sebelum setiap hasil dikirim.

| Pertanyaan | Yang dicari | Alat |
| --- | --- | --- |
| Ada NULL? | baris yang diam-diam tidak ikut dihitung atau tidak ikut dijumlah | `COUNT(*)` vs `COUNT(kolom)`, `WHERE kolom IS NULL` |
| Ada nilai kembar? | peringkat yang memotong orang dengan nilai sama, duplikat setelah JOIN | `RANK` vs `ROW_NUMBER`, `COUNT(*)` vs `COUNT(DISTINCT ...)` |
| Bisa dibaca dua cara? | permintaan yang ambigu | Bab 2 |
| Ada yang seharusnya muncul tapi tidak? | baris yang hilang karena INNER JOIN, filter, atau zona waktu | LEFT/FULL JOIN, anti-join dengan `NOT EXISTS` |
| Jumlah barisnya masuk akal? | angka berlipat karena JOIN, hasil kosong | bandingkan dengan jumlah di tabel sumber |

### 3.2 Rekonsiliasi: totalnya harus cocok

Rekonsiliasi berarti mencocokkan total hasilmu dengan total di sumber. Ini teknik paling sederhana dan paling ampuh untuk menangkap baris yang hilang atau terhitung dua kali.

**Contoh.** Laporan total gaji per departemen. Versi INNER JOIN menghasilkan:

| dept_name | total_gaji |
| --- | --- |
| HR | 5000 |
| IT | 17500 |
| Sales | 21000 |

Jumlahnya 43.500. Sekarang tanyakan sumbernya langsung:

```sql
SELECT SUM(salary) AS total_semua, COUNT(*) AS karyawan, COUNT(salary) AS bergaji
FROM employees;
```

| total_semua | karyawan | bergaji |
| --- | --- | --- |
| 48000 | 8 | 7 |

Selisih 4.500. Itu gaji Eko, yang hilang bersama INNER JOIN. Dan kolom `bergaji` memberitahu satu hal lagi: dari 8 karyawan, hanya 7 yang gajinya tercatat. Fajar tidak ikut di total mana pun, karena SUM mengabaikan NULL.

Pola rekonsiliasi yang paling sering dipakai:

```sql
-- Jumlah baris: hasil vs sumber
SELECT COUNT(*) FROM (/* query laporanmu */) hasil;
SELECT COUNT(*) FROM tabel_sumber WHERE /* syarat yang sama */;

-- Total: jumlah per kelompok vs total keseluruhan
SELECT SUM(total) FROM (/* query laporanmu */) hasil;
SELECT SUM(kolom) FROM tabel_sumber WHERE /* syarat yang sama */;

-- Baris yang hilang di JOIN: anti-join
SELECT a.* FROM tabel_a a
WHERE NOT EXISTS (SELECT 1 FROM tabel_b b WHERE b.kunci = a.kunci);
```

### 3.3 Periksa juga yang "terlalu rapi"

Hasil yang terlihat sempurna juga layak dicurigai.

- **Hasil kosong** sering berarti filter yang salah, bukan data yang tidak ada. Huruf besar di email, zona waktu, atau tanggal acuan yang keliru ([Section 9](/learn/sql/indexes-explain), Tugas 2).
- **Angka bulat sempurna** bisa berarti data contoh, nilai default, atau data yang dikarang ([Section 8](/learn/sql/modifying-data), Tugas 2).
- **Penurunan atau kenaikan drastis** bisa berarti periode yang belum lengkap, bukan perubahan sungguhan.

🔍 **Di balik layar: SUM dan AVG diam-diam melewati NULL**
`SUM(salary)` untuk departemen IT menghasilkan 17.500 dari tiga karyawan. PostgreSQL tidak memberi tanda bahwa satu dari tiga gaji itu kosong. Fungsi agregat didefinisikan untuk mengabaikan NULL ([Section 3](/learn/sql/group-by)). Satu-satunya cara mengetahuinya adalah meletakkan `COUNT(*)` dan `COUNT(salary)` berdampingan. Kalau keduanya berbeda, ada NULL yang perlu disebut di pesan hasil.

📌 **Wajib ingat (Bab 3)**
> - Lima pertanyaan ketelitian **sebelum setiap pengiriman**.
> - **Rekonsiliasi**: jumlah baris dan total hasil harus cocok dengan sumber.
> - Letakkan `COUNT(*)` dan `COUNT(kolom)` berdampingan untuk menemukan NULL.
> - Hasil kosong, angka bulat sempurna, dan perubahan drastis: **curigai dulu**.

## Bab 4: Menyampaikan hasil

### 4.1 Empat bagian pesan hasil

Angka tanpa konteks mudah disalahpahami. Pesan hasil yang baik punya empat bagian, dan biasanya cukup lima sampai tujuh kalimat.

| Bagian | Isi | Contoh |
| --- | --- | --- |
| **Jawaban** | angka atau daftar yang diminta, di kalimat pertama | "Total gaji bulanan 48.000." |
| **Cara menghitung** | satu kalimat tentang apa yang dihitung dan apa yang tidak | "Termasuk karyawan yang belum punya departemen." |
| **Keanehan** | hal yang memengaruhi cara angka itu dipakai | "Gaji Fajar belum tercatat, jadi belum ikut dihitung." |
| **Pertanyaan balik** | satu pertanyaan yang membantu peminta memutuskan | "Apakah angka Fajar perlu ditunggu sebelum laporan dikirim?" |

### 4.2 Perbandingan

**Pesan yang kurang membantu:**

> "Udah ya, ini hasilnya: HR 5000, IT 17500, Sales 21000."

Peminta tidak tahu bahwa satu karyawan hilang, satu gaji kosong, dan Finance tidak muncul.

**Pesan yang membantu:**

> "Pak, total gaji bulanan saat ini 48.000. Per departemen: Sales 21.000, IT 17.500, HR 5.000, Finance 0, dan 4.500 untuk Eko yang belum punya departemen.
> Catatan: gaji Fajar (IT) belum tercatat, jadi total IT sebenarnya lebih besar dari 17.500.
> Apakah laporan ini perlu menunggu angka gaji Fajar dari bagian penggajian?"

Pesan kedua lebih panjang tiga kalimat. Tapi peminta bisa langsung memakainya tanpa kembali bertanya, dan tidak ada yang kaget saat angka Fajar muncul bulan depan.

### 4.3 Saat kamu menemukan masalah di data

Kadang yang kamu temukan bukan keanehan kecil, tapi kesalahan data: pesanan milik karyawan yang tidak ada, gaji negatif, email kembar. Sampaikan dengan nada yang sama: fakta, dampaknya, dan usulan. Hindari menyalahkan siapa pun. Data yang salah hampir selalu berasal dari proses, bukan dari orang yang ceroboh.

> "Saya menemukan satu pesanan (106, senilai 100) yang tercatat atas karyawan id 9, padahal id 9 tidak ada di data karyawan. Pesanan ini tetap saya hitung di total penjualan, tapi tidak bisa saya masukkan ke laporan per karyawan. Siapa yang bisa memastikan pemiliknya?"

📌 **Wajib ingat (Bab 4)**
> - **Jawaban → cara menghitung → keanehan → pertanyaan balik.**
> - Jawaban di kalimat pertama.
> - Sebut yang **tidak** ikut dihitung.
> - Masalah data: fakta, dampak, usulan. Tanpa menyalahkan.

## Bab 5: Simulasi satu hari kerja

### 5.1 Aturan simulasi

Bayangkan ini hari pertamamu sebagai orang yang memegang data di perusahaan kecil ini. Sepuluh pesan masuk sepanjang hari. Sediakan waktu sekitar **dua jam**, kerjakan berurutan, dan perlakukan setiap pesan seperti pesan sungguhan.

Untuk setiap tugas, siapkan tiga hal sebelum membaca pembahasan:

1. **Query** yang kamu jalankan, beserta hasilnya.
2. **Keanehan** yang kamu temukan, dengan lima pertanyaan ketelitian.
3. **Pesan hasil** untuk peminta: jawaban, cara menghitung, keanehan, dan satu pertanyaan balik.

Setiap pesan menyimpan setidaknya satu keanehan yang tidak disebutkan. Untuk tugas yang mengubah data, aturan [Section 8](/learn/sql/modifying-data) berlaku: kerjakan di dalam `BEGIN ... ROLLBACK`.

Tanggal acuan: **1 Januari 2026**.

### 5.2 Pesan masuk

**Tugas 1. Pukul 08.30, pesan dari Pak Dodi (Keuangan)**
> "Pagi. Tolong kirim total gaji yang kita bayar per bulan, per departemen. Untuk rencana anggaran tahun depan."

**Tugas 2. Pukul 09.00, pesan dari Bu Rina (HR)**
> "Berapa karyawan baru yang masuk tahun ini? Untuk laporan program orientasi."

**Tugas 3. Pukul 09.45, pesan dari Mbak Sinta (tim penjualan)**
> "Tolong urutkan total penjualan per karyawan, dari yang terbesar. Ini untuk perhitungan bonus."

**Tugas 4. Pukul 10.30, pesan dari Pak Dodi**
> "Siapa karyawan dengan gaji tertinggi di setiap departemen? Satu nama per departemen saja, biar ringkas."

**Tugas 5. Pukul 11.15, pesan dari Mas Yoga (tim komunikasi)**
> "Minta daftar email dari tabel kontak untuk newsletter bulan depan. Yang rapi ya."

**Tugas 6. Pukul 13.00, pesan dari Mbak Sinta**
> "Tolong buat pertumbuhan penjualan per bulan, dibanding bulan sebelumnya, dalam persen. Saya mau presentasikan sore ini."

**Tugas 7. Pukul 13.45, pesan dari Pak Dodi**
> "Ayu promosi. Gajinya jadi 8.000 mulai bulan depan. Tolong diubah di sistem."

**Tugas 8. Pukul 14.30, pesan dari Mas Yoga (tim aplikasi)**
> "Halaman profil pelanggan lambat. Query-nya:
> `SELECT * FROM transaksi_besar WHERE LOWER(email) = $1 ORDER BY created_at DESC LIMIT 10`.
> Bisa ditambah index biar cepat?"

**Tugas 9. Pukul 15.30, pesan dari Bu Rina**
> "Satu lagi: rata-rata gaji per departemen, dan jumlah pesanan yang ditangani departemen itu. Dalam satu tabel."

**Tugas 10. Pukul 16.15, laporan rekanmu**

Rekanmu meminta kamu memeriksa laporan "jumlah karyawan per kota" sebelum dikirim ke bagian fasilitas:

```sql
SELECT city, COUNT(dept_id) AS jumlah
FROM employees
GROUP BY city
ORDER BY city;
```

| city | jumlah |
| --- | --- |
| Bandung | 2 |
| Jakarta | 4 |
| Medan | 0 |
| Surabaya | 1 |

### 5.3 Pembahasan

**Tugas 1**

```sql
SELECT COALESCE(d.dept_name, '(tanpa departemen)') AS departemen,
       COUNT(e.id)               AS karyawan,
       COUNT(e.salary)           AS gaji_tercatat,
       COALESCE(SUM(e.salary), 0) AS total_gaji
FROM departments d
FULL JOIN employees e ON e.dept_id = d.id
GROUP BY d.dept_name
ORDER BY d.dept_name NULLS LAST;
```

| departemen | karyawan | gaji_tercatat | total_gaji |
| --- | --- | --- | --- |
| Finance | 0 | 0 | 0 |
| HR | 1 | 1 | 5000 |
| IT | 3 | 2 | 17500 |
| Sales | 3 | 3 | 21000 |
| (tanpa departemen) | 1 | 1 | 4500 |

Rekonsiliasi: 0 + 5.000 + 17.500 + 21.000 + 4.500 = 48.000, sama dengan `SUM(salary)` di tabel `employees`.

🔎 Ada tiga keanehan. Versi INNER JOIN menghasilkan total 43.500, karena gaji Eko (4.500) hilang. Di IT, `gaji_tercatat` 2 dari 3 karyawan: gaji Fajar kosong, jadi 17.500 lebih kecil dari biaya sebenarnya. Untuk **rencana anggaran**, kekurangan ini penting. Dan Finance muncul dengan nol, yang bisa berarti departemen yang sudah tidak dipakai, atau yang akan diisi tahun depan.

💬 "Pak, total gaji bulanan saat ini 48.000. Gaji Fajar di IT belum tercatat, jadi angka IT dan totalnya masih di bawah biaya sebenarnya. Untuk anggaran tahun depan, apakah Finance akan mulai diisi? Kalau ya, perlu ada perkiraan gaji untuk posisi itu."

**Tugas 2**

```sql
SELECT name, hired_at
FROM employees
WHERE hired_at >= DATE '2026-01-01' AND hired_at < DATE '2027-01-01';
-- 0 baris
```

🔎 Hasilnya **kosong**. "Tahun ini" menurut tanggal acuan adalah 2026, dan hari ini baru tanggal 1 Januari. Hampir pasti Bu Rina tidak bermaksud nol. Ada dua tafsiran yang masuk akal, dan keduanya kebetulan menghasilkan dua orang yang sama:

```sql
-- Tahun kalender lalu
SELECT name, hired_at FROM employees
WHERE hired_at >= DATE '2025-01-01' AND hired_at < DATE '2026-01-01';

-- 12 bulan terakhir
SELECT name, hired_at FROM employees
WHERE hired_at >= DATE '2026-01-01' - INTERVAL '12 months';
```

| name | hired_at |
| --- | --- |
| Eko | 2025-05-12 |
| Fajar | 2025-08-01 |

Karena angkanya sama, kamu bisa langsung menjawab dan menyebut asumsinya (Bab 2.2). Satu hal lagi: Eko dan Fajar adalah dua karyawan dengan data yang belum lengkap, satu tanpa departemen, satu tanpa gaji. Itu bisa jadi pertanda proses orientasi mereka memang belum selesai.

💬 "Bu, untuk tahun 2026 belum ada karyawan baru. Kalau yang dimaksud tahun 2025, ada dua: Eko (Mei) dan Fajar (Agustus). Data keduanya belum lengkap: Eko belum punya departemen, gaji Fajar belum tercatat. Mungkin bisa sekalian dilengkapi lewat program orientasi?"

**Tugas 3**

```sql
SELECT e.name, SUM(o.amount) AS total_penjualan
FROM orders o
JOIN employees e ON e.id = o.employee_id
GROUP BY e.name
ORDER BY total_penjualan DESC;
```

| name | total_penjualan |
| --- | --- |
| Andi | 1000 |
| Ayu | 700 |
| Agus | 400 |

🔎 Rekonsiliasi: 1.000 + 700 + 400 = 2.100. Tapi `SELECT SUM(amount) FROM orders` menghasilkan **2.200**. Selisih 100 adalah pesanan 106, yang tercatat atas karyawan id 9:

```sql
SELECT o.*
FROM orders o
WHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.id = o.employee_id);
-- 106 | 9 | 100 | 2025-03-05
```

Untuk **bonus**, ini bukan sekadar catatan kaki. Ada seseorang yang mungkin berhak atas penjualan itu. Lima karyawan lain tidak punya penjualan sama sekali, dan sebagian besar dari mereka memang bukan tim penjualan.

💬 "Mbak, urutannya: Andi 1.000, Ayu 700, Agus 400. Ada satu pesanan (106, senilai 100, tanggal 5 Maret 2025) yang tercatat atas karyawan yang tidak ada di sistem, jadi belum masuk ke siapa pun. Sebelum bonus dihitung, siapa pemilik pesanan itu?"

**Tugas 4**

Versi yang paling sering ditulis:

```sql
SELECT name, dept_id, salary
FROM (
  SELECT name, dept_id, salary,
         ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rn
  FROM employees
) x
WHERE rn = 1;
```

| name | dept_id | salary |
| --- | --- | --- |
| Dewi | 1 | 7500 |
| Fajar | 2 | NULL |
| Citra | 3 | 5000 |
| Eko | NULL | 4500 |

🔎 Ada dua kesalahan serius. Pertama, **Fajar muncul sebagai gaji tertinggi di IT**, padahal gajinya kosong. Di PostgreSQL, `ORDER BY ... DESC` meletakkan NULL **paling atas** ([Section 1](/learn/sql/select)). Budi, dengan gaji 9.000, tersingkir. Kedua, di Sales, **Ayu dan Dewi sama-sama 7.500**. `ROW_NUMBER` harus memilih satu, dan pilihannya sembarang. Besok bisa saja Ayu yang muncul.

Versi yang benar memakai `RANK` dan `NULLS LAST` ([Section 7](/learn/sql/window-functions)):

```sql
SELECT d.dept_name, x.name, x.salary
FROM (
  SELECT name, dept_id, salary,
         RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST) AS rnk
  FROM employees
) x
LEFT JOIN departments d ON d.id = x.dept_id
WHERE x.rnk = 1
ORDER BY x.dept_id NULLS LAST, x.name;
```

| dept_name | name | salary |
| --- | --- | --- |
| Sales | Ayu | 7500 |
| Sales | Dewi | 7500 |
| IT | Budi | 9000 |
| HR | Citra | 5000 |
| NULL | Eko | 4500 |

Permintaannya "satu nama per departemen". Dengan nilai kembar, permintaan itu tidak bisa dipenuhi tanpa aturan tambahan.

💬 "Pak, IT: Budi (9.000), HR: Citra (5.000). Di Sales, Ayu dan Dewi sama-sama 7.500. Mau ditampilkan keduanya, atau ada aturan pemilihan, misalnya yang masuk lebih dulu? Gaji Fajar di IT belum tercatat, jadi belum bisa dibandingkan."

**Tugas 5**

```sql
SELECT DISTINCT LOWER(TRIM(email)) AS email
FROM contacts
WHERE email IS NOT NULL
ORDER BY email;
```

| email |
| --- |
| andi@mail.com |
| budi@mail.com |
| dewi.lestari@kantor.co.id |

🔎 "Rapi" sudah tercapai: huruf kecil, tanpa spasi, tanpa kosong ([Section 6](/learn/sql/case-functions)). Tapi ada tiga hal yang tidak ditanyakan. Citra tidak punya email, jadi dari 4 kontak hanya 3 yang bisa dihubungi. Email Dewi adalah alamat kantor (`kantor.co.id`), yang mungkin bukan tempat yang tepat untuk newsletter. Dan yang paling penting: tabel `contacts` tidak punya kolom yang menunjukkan **apakah kontak ini setuju menerima newsletter**. Mengirim email promosi ke orang yang tidak pernah setuju bisa melanggar aturan perlindungan data dan merusak kepercayaan pelanggan.

💬 "Mas, ada 3 email yang bisa dipakai dari 4 kontak (Citra belum punya email). Tapi di data kontak tidak ada catatan apakah mereka setuju menerima newsletter. Apakah persetujuannya dicatat di tempat lain? Kalau belum ada, saya sarankan jangan dikirim dulu."

**Tugas 6**

```sql
WITH bulanan AS (
  SELECT DATE_TRUNC('month', order_date)::date AS bulan, SUM(amount) AS total
  FROM orders
  GROUP BY 1
)
SELECT bulan, total,
       LAG(total) OVER (ORDER BY bulan) AS bulan_lalu,
       ROUND(100.0 * (total - LAG(total) OVER (ORDER BY bulan))
             / LAG(total) OVER (ORDER BY bulan), 1) AS pertumbuhan_persen
FROM bulanan
ORDER BY bulan;
```

| bulan | total | bulan_lalu | pertumbuhan_persen |
| --- | --- | --- | --- |
| 2025-01-01 | 800 | NULL | NULL |
| 2025-02-01 | 1100 | 800 | 37.5 |
| 2025-03-01 | 300 | 1100 | -72.7 |

🔎 Maret turun **72,7%**. Angka itu akan menjadi judul presentasi Mbak Sinta. Tapi periksa rentang datanya:

```sql
SELECT MIN(order_date), MAX(order_date) FROM orders;
-- 2025-01-05 | 2025-03-05
```

Data Maret hanya sampai tanggal 5. Membandingkan lima hari dengan satu bulan penuh pasti menghasilkan "penurunan". Perbandingan yang adil adalah lima hari pertama setiap bulan:

```sql
SELECT DATE_TRUNC('month', order_date)::date AS bulan, SUM(amount) AS total_tanggal_1_5
FROM orders
WHERE EXTRACT(DAY FROM order_date) <= 5
GROUP BY 1
ORDER BY 1;
```

| bulan | total_tanggal_1_5 |
| --- | --- |
| 2025-01-01 | 500 |
| 2025-02-01 | 700 |
| 2025-03-01 | 300 |

Masih turun, tapi menjadi sekitar 57% dibanding lima hari pertama Februari, bukan 72,7%. Dengan hanya enam pesanan, angka persen apa pun juga sangat rapuh: satu pesanan bisa mengubah kesimpulan. Bulan Januari tidak punya pembanding, jadi kolomnya NULL, bukan 0%.

💬 "Mbak, Januari 800, Februari 1.100 (naik 37,5%). Data Maret baru sampai tanggal 5, jadi kalau dibandingkan dengan Februari penuh terlihat turun 72,7%, padahal bulannya belum selesai. Untuk presentasi, saya sarankan Maret ditampilkan sebagai 'sampai 5 Maret', atau dibandingkan dengan lima hari pertama Februari. Mau pakai yang mana?"

**Tugas 7**

```sql
SELECT id, name, salary FROM employees WHERE name = 'Ayu';
-- 3 | Ayu | 7500

BEGIN;
UPDATE employees SET salary = 8000 WHERE id = 3
RETURNING id, name, salary;
-- 3 | Ayu | 8000
-- UPDATE 1
ROLLBACK;
```

Pakai `id`, bukan `name`. Hari ini hanya ada satu Ayu, tapi nama bukan kunci.

🔎 Ada dua hal yang belum bisa ditangani tabel ini. Pertama, **"mulai bulan depan"**. Tabel `employees` hanya menyimpan satu angka gaji, tanpa tanggal berlaku. Kalau diubah hari ini, penggajian bulan ini sudah memakai 8.000. Kalau menunggu, seseorang harus ingat menjalankannya. Kedua, setelah UPDATE, **gaji lama 7.500 hilang** dari sistem. Tidak ada riwayat. Ada juga efek samping yang perlu diketahui: 8.000 tepat di batas bawah golongan A, jadi Ayu pindah golongan dari B ke A.

```sql
SELECT grade FROM salary_grades WHERE 8000 BETWEEN min_salary AND max_salary;
-- A
```

💬 "Pak, perubahannya siap. Tabel gaji kita tidak menyimpan tanggal berlaku, jadi kalau diproses sekarang, gaji bulan ini sudah ikut berubah. Mau saya jalankan di awal bulan depan? Catatan juga: dengan 8.000, Ayu naik ke golongan A. Ke depan, sebaiknya ada tabel riwayat gaji supaya gaji lama tidak hilang."

**Tugas 8**

Ukur dulu ([Section 9](/learn/sql/indexes-explain)):

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM transaksi_besar
WHERE LOWER(email) = 'user123@mail.com'
ORDER BY created_at DESC
LIMIT 10;
-- Parallel Seq Scan ... Rows Removed by Filter: 99995 (per proses)
-- Buffers: shared hit=2119
-- Execution Time: 35.781 ms
```

Index yang diminta bisa dibuat, dan berhasil:

```sql
CREATE INDEX idx_trx_email_lower_tgl ON transaksi_besar (LOWER(email), created_at);
-- memakai idx_trx_email_lower_tgl, 13 halaman, kurang dari 0,3 ms
-- (Index Scan Backward tepat setelah dibuat; Bitmap Index Scan setelah ANALYZE)
```

🔎 Tapi pertanyaan yang lebih penting: **kenapa halaman profil pelanggan mencari transaksi lewat email?** Setiap transaksi sudah menyimpan `customer_id`, dan index `(customer_id, created_at)` dari Section 9 sudah melayani pencarian itu:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, amount, status, created_at
FROM transaksi_besar
WHERE customer_id = 123
ORDER BY created_at DESC
LIMIT 10;
-- Bitmap Index Scan on idx_trx_cust_tgl, 13 halaman, 0,10 ms
```

Index email yang baru berukuran 9.728 kB (± 9,5 MB), lebih besar dari index `customer_id` (6.184 kB, ± 6 MB), dan memperlambat setiap transaksi baru. Di data latihan, setiap pelanggan kebetulan punya satu email yang sama di semua transaksinya. Di data sungguhan, email bisa berganti, dan pencarian lewat email akan kehilangan transaksi lama. Satu lagi: `SELECT *` mengirim kolom email berulang kali ke halaman yang sebenarnya sudah tahu email pelanggannya.

💬 "Mas, bisa dipercepat dari 36 ms ke kurang dari 1 ms. Tapi halaman profil kan sudah tahu `customer_id`-nya? Kalau query-nya diganti mencari lewat `customer_id`, tidak perlu index baru sama sekali, dan transaksi lama tetap muncul walaupun pelanggan mengganti email."

**Tugas 9**

Versi yang paling sering ditulis:

```sql
SELECT d.dept_name,
       ROUND(AVG(e.salary), 2) AS rata_gaji,
       COUNT(o.id)            AS pesanan
FROM departments d
JOIN employees e ON e.dept_id = d.id
LEFT JOIN orders o ON o.employee_id = e.id
GROUP BY d.dept_name;
```

| dept_name | rata_gaji | pesanan |
| --- | --- | --- |
| HR | 5000 | 0 |
| IT | 8750 | 1 |
| Sales | 6600 | 4 |

🔎 Rata-rata gaji Sales **6.600 salah**. Rata-rata sebenarnya (6.000 + 7.500 + 7.500) / 3 = 7.000. Andi punya tiga pesanan, jadi JOIN ke `orders` membuat baris Andi muncul tiga kali, dan gajinya terhitung tiga kali di AVG. Ini angka berlipat dari [Section 4](/learn/sql/join). Jumlah pesanan IT juga perlu dicek: 1 pesanan itu milik Agus, sedangkan departemen IT punya tiga orang.

Perbaikannya: hitung setiap ringkasan di tingkatnya sendiri, baru gabungkan ([Section 5](/learn/sql/subquery-cte)):

```sql
WITH gaji AS (
  SELECT dept_id, COUNT(*) AS karyawan, ROUND(AVG(salary), 2) AS rata_gaji
  FROM employees
  GROUP BY dept_id
),
pesanan AS (
  SELECT e.dept_id, COUNT(*) AS pesanan
  FROM orders o
  JOIN employees e ON e.id = o.employee_id
  GROUP BY e.dept_id
)
SELECT d.dept_name, g.karyawan, g.rata_gaji, COALESCE(p.pesanan, 0) AS pesanan
FROM departments d
LEFT JOIN gaji g    ON g.dept_id = d.id
LEFT JOIN pesanan p ON p.dept_id = d.id
ORDER BY d.dept_name;
```

| dept_name | karyawan | rata_gaji | pesanan |
| --- | --- | --- | --- |
| Finance | NULL | NULL | 0 |
| HR | 1 | 5000 | 0 |
| IT | 3 | 8750 | 1 |
| Sales | 3 | 7000 | 4 |

Rata-rata IT 8.750 dihitung dari dua gaji (Budi dan Agus), karena gaji Fajar kosong. Total pesanan di tabel ini 5, bukan 6: pesanan 106 tidak punya karyawan, jadi tidak punya departemen.

💬 "Bu, rata-rata gaji: Sales 7.000, IT 8.750, HR 5.000. Rata-rata IT dihitung dari dua orang saja, karena gaji Fajar belum tercatat. Pesanan: Sales 4, IT 1, HR dan Finance 0. Satu pesanan lagi tidak bisa dikaitkan ke departemen mana pun karena pemiliknya tidak tercatat. Perlu saya sertakan sebagai baris terpisah?"

**Tugas 10**

Medan tertulis 0, padahal Eko tinggal di Medan. `COUNT(dept_id)` hanya menghitung baris yang `dept_id`-nya tidak NULL, dan Eko belum punya departemen ([Section 3](/learn/sql/group-by)). Untuk menghitung karyawan, pakai `COUNT(*)`:

```sql
SELECT city, COUNT(*) AS jumlah
FROM employees
GROUP BY city
ORDER BY city;
```

| city | jumlah |
| --- | --- |
| Bandung | 2 |
| Jakarta | 4 |
| Medan | 1 |
| Surabaya | 1 |

Rekonsiliasi: 2 + 4 + 1 + 1 = 8. Versi rekanmu menjumlah 7. Untuk bagian fasilitas, perbedaan 0 dan 1 di Medan bisa berarti satu kantor yang tidak disiapkan.

### 5.4 Menilai dirimu sendiri

Pisahkan dua hal, seperti di section-section sebelumnya:

| Yang dihitung | Cara menghitung |
| --- | --- |
| **Query benar** | Berapa tugas yang query-nya menghasilkan angka benar (dari 10) |
| **Keanehan ditemukan sendiri** | Berapa keanehan yang kamu catat **sebelum** membaca pembahasan |
| **Pesan hasil yang bisa langsung dipakai** | Berapa pesanmu yang memuat jawaban, cara menghitung, keanehan, dan pertanyaan balik |

Ketiganya penting, tapi urutan pentingnya terbalik dari urutan di tabel. Query yang benar bisa dibantu rekan. Keanehan yang tidak ditemukan dan pesan yang menyesatkan sampai ke rapat, ke anggaran, dan ke bonus seseorang.

Perhatian khusus untuk Tugas 4, 6, dan 9. Ketiganya menghasilkan angka yang **terlihat masuk akal** tanpa error apa pun: gaji kosong sebagai yang tertinggi, penurunan 72,7% dari bulan yang belum selesai, dan rata-rata yang tergelincir karena JOIN. Inilah jenis kesalahan yang paling sering lolos di pekerjaan sungguhan.

| Hasil | Langkah berikutnya |
| --- | --- |
| Hampir semua keanehan ditemukan, pesan lengkap | Mulai bekerja dengan data sungguhan (Bab 7) |
| Query benar, keanehan sedikit ditemukan | Ulangi simulasi seminggu lagi. Sebelum mengirim hasil, tanyakan: "apa yang **tidak** ikut dihitung?" |
| Query banyak yang salah | Kembali ke section yang dirujuk di pembahasan tugas yang salah, lalu ulangi simulasinya |

## Bab 6: Menceritakan pekerjaanmu

### 6.1 Kenapa cerita lebih kuat dari daftar keterampilan

Suatu saat kamu akan diminta menjelaskan apa yang bisa kamu lakukan dengan data. Bisa di wawancara kerja, bisa saat pindah tim, bisa saat atasan baru bertanya. "Saya bisa SQL, JOIN, window function" adalah daftar yang dimiliki banyak orang. Yang membedakan adalah **cara kamu berpikir**, dan cara berpikir paling jelas terlihat lewat cerita tentang satu pekerjaan.

### 6.2 Bentuk cerita: permintaan, keanehan, tindakan, hasil

| Bagian | Isi | Panjang |
| --- | --- | --- |
| **Permintaan** | siapa meminta apa, dan untuk keputusan apa | 1-2 kalimat |
| **Keanehan** | apa yang kamu temukan yang tidak disebutkan | 1-2 kalimat |
| **Tindakan** | query atau pemeriksaan yang kamu lakukan, dan pertanyaan yang kamu ajukan | 2-3 kalimat |
| **Hasil** | apa yang berubah karena temuanmu | 1-2 kalimat |

**Contoh, dari Tugas 3:**

> "Tim penjualan meminta urutan total penjualan per karyawan untuk menghitung bonus. Saat saya mencocokkan totalnya dengan total semua pesanan, ada selisih 100: satu pesanan tercatat atas karyawan yang tidak ada di data. Saya cari pesanan itu dengan anti-join, lalu menyampaikan ke tim penjualan sebelum bonus dihitung, sambil menanyakan siapa pemiliknya. Bonus akhirnya dihitung setelah pemilik pesanan itu dipastikan, dan kami menambahkan pemeriksaan yang sama ke laporan bulanan."

Cerita ini tidak memamerkan query yang rumit. Yang terlihat adalah kebiasaan rekonsiliasi, kemampuan menemukan masalah sebelum berdampak, dan cara menyampaikannya. Itu yang dicari orang yang akan bekerja bersamamu.

### 6.3 Kalau belum punya pengalaman kerja

Simulasi di Bab 5 adalah bahan cerita yang sah, asalkan kamu menyebutnya apa adanya: latihan dengan data contoh. Lebih kuat lagi kalau kamu punya project sendiri, misalnya aplikasi kecil di Supabase dengan data yang kamu kumpulkan. Satu masalah sungguhan yang kamu temukan di data sendiri, seperti email kembar, tanggal dengan zona waktu yang salah, atau query yang lambat, lebih meyakinkan dari sepuluh sertifikat.

### 6.4 Saat kamu tidak tahu jawabannya

Kamu akan ditanya hal yang belum kamu kuasai. Jawaban yang jujur dan menunjukkan cara berpikir selalu lebih baik daripada tebakan yang terdengar yakin.

> "Saya belum pernah memakai fitur itu. Kalau harus menyelesaikannya, saya akan mulai dari dokumentasi PostgreSQL, mencobanya di data kecil, lalu membandingkan hasilnya dengan cara yang sudah saya kuasai, misalnya subquery."

Kalimat seperti ini menunjukkan tiga hal: kamu jujur, kamu punya cara belajar, dan kamu tahu cara memeriksa hasil. Itu juga yang kamu lakukan sepanjang seri ini.

📌 **Wajib ingat (Bab 6)**
> - Cerita mengalahkan daftar keterampilan.
> - **Permintaan → keanehan → tindakan → hasil.**
> - Simulasi dan project sendiri adalah bahan cerita yang sah, asal disebut apa adanya.
> - Tidak tahu: katakan, lalu jelaskan cara kamu akan mencari tahu.

## Bab 7: Setelah seri ini

### 7.1 Tujuh hari pertama

Setelah menyelesaikan seri, pengetahuan paling cepat hilang justru di minggu pertama. Rencana singkat ini menjaganya tetap segar.

| Hari | Kegiatan | Section |
| --- | --- | --- |
| 1 | Tulis ulang ringkasan Bab 8 halaman ini dari ingatan. Kerjakan ulang Tugas 1 dan 10 | 1-3, 10 |
| 2 | Kerjakan ulang Tugas 3 dan 9. Fokus pada rekonsiliasi dan angka berlipat | 4, 5 |
| 3 | Kerjakan ulang Tugas 4 dan 6. Fokus pada NULL di urutan dan periode yang belum lengkap | 6, 7 |
| 4 | Kerjakan ulang latihan Section 8 di dalam `BEGIN ... ROLLBACK` | 8 |
| 5 | Ambil satu query dari Tugas 8, ukur dengan EXPLAIN, perbaiki, ukur lagi | 9 |
| 6 | Buat project Supabase sendiri dengan data yang kamu pedulikan, misalnya pengeluaran bulanan | semua |
| 7 | Tulis tiga cerita kerja (Bab 6) dari Hari 1-6 | 10 |

### 7.2 Bekerja dengan data sungguhan

Data latihan kita kecil dan dirancang dengan keanehan yang bisa ditemukan. Data sungguhan lebih besar dan keanehannya tidak dirancang. Tiga kebiasaan yang paling membantu saat pertama kali memegangnya:

1. **Kenali datanya sebelum menjawab apa pun.** Untuk setiap tabel baru: berapa barisnya, rentang tanggalnya, berapa NULL di setiap kolom penting, dan nilai apa saja yang muncul di kolom kategori.
2. **Simpan query yang sudah diperiksa.** Laporan yang sama akan diminta lagi bulan depan. Query yang sudah direkonsiliasi adalah aset.
3. **Catat keanehan yang kamu temukan.** Daftar keanehan data adalah peta yang sangat berharga bagi orang berikutnya, termasuk dirimu sendiri tiga bulan lagi.

## Bab 8: Ringkasan satu halaman

### Alur kerja

```
Pahami → Lihat data → Tulis bertahap → Periksa → Ukur → Sampaikan → Simpan
```

### Pemeriksaan sebelum mengirim

```sql
-- NULL yang diam-diam tidak dihitung
SELECT COUNT(*), COUNT(kolom) FROM tabel;

-- Rekonsiliasi jumlah baris dan total
SELECT COUNT(*), SUM(nilai) FROM (/* laporanmu */) hasil;
SELECT COUNT(*), SUM(nilai) FROM tabel_sumber WHERE /* syarat yang sama */;

-- Baris yang hilang di JOIN
SELECT a.* FROM a WHERE NOT EXISTS (SELECT 1 FROM b WHERE b.kunci = a.kunci);

-- Rentang data: apakah periodenya lengkap?
SELECT MIN(tanggal), MAX(tanggal) FROM tabel;
```

### Sepuluh kebiasaan dari seluruh seri

1. **Lihat datanya dulu** sebelum menjawab apa pun.
2. **NULL tidak sama dengan nol**, dan tidak ikut di SUM, AVG, dan COUNT(kolom).
3. **Bandingkan jumlah baris sebelum dan sesudah JOIN.**
4. **Ringkas dulu, baru gabungkan**, supaya angka tidak berlipat.
5. **Nilai kembar:** `RANK` bila semua yang sama harus muncul; tambahkan penentu urutan bila tidak.
6. **Tanggal pakai rentang setengah terbuka**, dan sebut zona waktunya.
7. **Periode yang belum lengkap bukan penurunan.** Cek `MIN` dan `MAX` tanggal.
8. **Perubahan data di dalam `BEGIN ... ROLLBACK` dulu**, pakai kunci, bukan nama.
9. **Ukur sebelum memperbaiki performa**, dan periksa bahwa hasilnya tetap sama.
10. **Sampaikan: jawaban, cara menghitung, keanehan, pertanyaan balik.**

### Kamus permintaan ke pemeriksaan

| Permintaan menyebut | Periksa |
| --- | --- |
| total, jumlah | rekonsiliasi dengan sumber, NULL di kolom yang dijumlah |
| per departemen, per kategori | kelompok kosong, baris tanpa kelompok |
| tertinggi, top N | NULL di urutan, nilai kembar |
| per bulan, pertumbuhan | periode yang belum lengkap, zona waktu, bulan tanpa pembanding |
| rata-rata | angka berlipat karena JOIN, NULL yang dilewati |
| daftar email, kontak | duplikat setelah dirapikan, nilai kosong, izin penggunaan |
| ubah, hapus, naikkan | kunci yang tepat, tanggal berlaku, riwayat, aman diulang |
| lambat, tambah index | ukur dulu, index yang sudah ada, harga untuk penulisan |

## Bab 9: Jelaskan dengan kata-katamu

Bayangkan rekan baru di timmu bertanya hal-hal berikut. Jawab dengan suara, satu sampai tiga kalimat, tanpa melihat catatan. Setelah itu, bandingkan dengan contoh jawaban.

| Pertanyaan rekan baru | Contoh jawaban |
| --- | --- |
| "Kok kamu nggak langsung kirim hasilnya aja?" | Karena angka yang salah lebih mahal dari lima menit pemeriksaan. Aku cocokkan totalnya dengan sumber dan cek NULL dulu, supaya yang memakai angka ini tidak kaget belakangan. |
| "Rekonsiliasi itu apa?" | Mencocokkan jumlah baris dan total hasil dengan total di tabel sumber. Kalau tidak cocok, ada baris yang hilang atau terhitung dua kali. |
| "Kenapa hasil kosong harus dicurigai?" | Karena lebih sering berarti filternya salah daripada datanya tidak ada: huruf besar, zona waktu, atau tanggal acuan. |
| "Kapan aku harus nanya balik?" | Kalau dua tafsiran permintaan menghasilkan angka berbeda, atau kalau tugasnya mengubah data. Kalau angkanya sama, kerjakan saja dan sebut asumsimu. |
| "Gimana nanyanya biar nggak kedengaran ribet?" | Pakai bahasa bisnis, bukan bahasa SQL. Bukan "INNER atau LEFT JOIN?", tapi "Departemen yang belum punya karyawan perlu ditampilkan?" |
| "Pesan hasil yang bagus itu kayak gimana?" | Jawaban di kalimat pertama, lalu apa yang dihitung dan tidak, keanehan yang memengaruhi cara angka dipakai, dan satu pertanyaan balik. |
| "Kenapa gaji kosong bisa jadi yang tertinggi?" | Di PostgreSQL, urutan DESC meletakkan NULL paling atas. Tambahkan NULLS LAST, atau saring NULL dulu. |
| "Pertumbuhan bulan ini minus 70%, gawat dong?" | Cek dulu apakah bulannya sudah selesai. Data yang baru sampai tanggal 5 tidak bisa dibandingkan dengan bulan penuh. |
| "Rata-ratanya kok aneh setelah aku JOIN ke pesanan?" | JOIN ke tabel "banyak" menggandakan baris, jadi nilai yang sama terhitung beberapa kali. Ringkas setiap tabel di tingkatnya sendiri, baru gabungkan. |
| "Ada data yang salah, aku harus bilang ke siapa?" | Ke orang yang memakai hasilnya, dan ke pemilik datanya kalau tahu. Sampaikan faktanya, dampaknya, dan usulanmu, tanpa menyalahkan siapa pun. |

## Penutup

Kamu sudah menyelesaikan sepuluh section. Kamu mulai dari "apa itu tabel", dan sekarang bisa menangani satu hari penuh permintaan data: membaca maksud di balik pesan, menulis query yang benar, menemukan apa yang tidak disebutkan, dan menyampaikannya dengan cara yang bisa langsung dipakai.

Satu hal yang perlu kamu bawa dari seluruh seri ini: database hampir tidak pernah memberi tahu bahwa jawabanmu salah. JOIN yang membuang baris, SUM yang melewati NULL, peringkat yang memilih sembarang, dan bulan yang belum selesai, semuanya lolos tanpa error. Penjaganya adalah kebiasaanmu.

**Checklist akhir seri.** Pastikan kamu bisa melakukan semua ini **tanpa melihat catatan**:

- [ ] Menjelaskan tujuh langkah alur menangani permintaan.
- [ ] Mengubah tiga kata ambigu ("tahun ini", "rata-rata", "tertinggi") menjadi pertanyaan balik.
- [ ] Merekonsiliasi jumlah baris dan total hasil dengan sumber.
- [ ] Menemukan baris yang hilang di JOIN dengan anti-join.
- [ ] Menulis pesan hasil dengan empat bagian.
- [ ] Mengerjakan simulasi Bab 5 dan menemukan sebagian besar keanehannya sendiri.
- [ ] Menceritakan satu pekerjaan dengan bentuk permintaan, keanehan, tindakan, hasil.

**Rutinitas mingguan (30 menit):** pilih dua tugas dari simulasi, kerjakan ulang tanpa melihat pembahasan, lalu tulis pesan hasilnya. Setelah sebulan, ganti data latihan dengan data project-mu sendiri.

Terima kasih sudah belajar bersama kami sampai akhir.

### Catatan sumber

Seluruh query dan hasil di halaman ini **dijalankan langsung di PostgreSQL 16.15** pada data latihan dari Section 1, 4, 6, dan 9, dengan tanggal acuan tetap 1 Januari 2026 yang ditulis langsung di query. Yang diverifikasi: hasil INNER JOIN vs FULL JOIN per departemen, total gaji 48.000 dan 43.500, `COUNT(*)` vs `COUNT(salary)`, hasil kosong untuk karyawan baru 2026, total penjualan 2.100 vs 2.200 dan pesanan 106, urutan NULL pada `ROW_NUMBER ... DESC` dan hasil `RANK ... NULLS LAST`, email rapi dari `contacts`, pertumbuhan bulanan dan rentang tanggal pesanan, perpindahan golongan Ayu, rencana dan waktu EXPLAIN untuk Tugas 8 (termasuk ukuran kedua index), rata-rata gaji yang berlipat (6.600 vs 7.000), dan hitungan per kota. Angka waktu berasal dari satu mesin dan akan berbeda di mesinmu.

Perilaku NULL pada ORDER BY, fungsi agregat, dan JOIN merujuk pada dokumentasi PostgreSQL untuk SELECT (S10) yang tercantum di daftar sumber halaman [Cheat Sheet](/learn/sql/cheatsheet). Bentuk cerita kerja (permintaan, keanehan, tindakan, hasil) adalah adaptasi kami dari pola cerita situasi-tindakan-hasil yang umum dipakai, bukan kutipan dari sumber tertentu. Pernyataan bahwa mengirim email promosi tanpa persetujuan bisa melanggar aturan perlindungan data bersifat umum; aturan yang berlaku bergantung pada negara dan jenis data, jadi tanyakan pada bagian hukum di tempatmu bekerja. Gaya penulisan mengikuti *Pedoman Gaya Penulisan Kursus SQL*.
