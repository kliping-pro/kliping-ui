---
title: "CASE & Functions"
description: "CASE WHEN, fungsi NULL, teks, angka, tanggal, dan konversi tipe."
---

Data di dunia kerja jarang datang dalam keadaan siap pakai. Nama ditulis acak huruf besar-kecilnya, email diawali spasi, nomor HP ada yang memakai tanda hubung dan ada yang diawali +62. Atasanmu juga jarang minta angka mentah. Ia minta "kategori gaji", "bonus sesuai kota", "penjualan per bulan", atau "masa kerja dalam tahun".

Section ini membekalimu dengan alat untuk semua itu: **CASE WHEN** untuk logika kondisi, serta fungsi untuk NULL, teks, angka, konversi tipe, dan tanggal. Di balik layar, kami akan menunjukkan beberapa hal yang jarang diajarkan tapi sering menjebak, seperti kenapa `ROUND(2.5)` bisa menghasilkan 2 atau 3 tergantung tipe datanya, dan bagaimana PostgreSQL sebenarnya menyimpan tanggal dan jam.

## Sebelum mulai

### Peta seri

Halaman ini adalah section 6 dari seri [Learn SQL](/learn/sql/). Daftar lengkapnya ada di halaman ringkasan seri.

### Yang akan kamu kuasai

Setelah section ini, kamu bisa:

1. Membuat kategori, urutan khusus, dan hitungan bersyarat dengan `CASE WHEN`.
2. Memakai fungsi NULL: `COALESCE`, `NULLIF`, `GREATEST`, `LEAST`.
3. Membersihkan teks yang berantakan: spasi, huruf besar-kecil, email, nomor telepon.
4. Membulatkan dan memformat angka untuk laporan.
5. Mengubah tipe data dengan aman.
6. Mengolah tanggal: memotong per bulan, menghitung masa kerja, membedakan hari kerja dan akhir pekan, dan menangani zona waktu.

### Cara belajar dengan halaman ini

Alurnya sama dengan section sebelumnya: kenapa penting, konsep, bentuk penulisan, contoh, 🔍 di balik layar, ⚠️ jebakan, dan 📌 wajib ingat. Section ini berisi banyak fungsi, dan **kamu tidak perlu menghafal semuanya**. Kotak 📌 sudah memilihkan yang paling sering dipakai. Sisanya cukup kamu kenali, lalu cari di Kamus Besar saat butuh.

**Waktu yang dibutuhkan:** 2-3 jam membaca dan mencoba, ditambah 60 menit latihan.

**Bekal yang dibutuhkan:** [Section 1](/learn/sql/select) sampai 5, terutama cara kerja NULL dan GROUP BY.

### Data latihan kita

**Tabel `employees`**

| id | name | dept_id | salary | city | hired_at |
| --- | --- | --- | --- | --- | --- |
| 1 | Andi | 1 | 6000 | Jakarta | 2022-03-01 |
| 2 | Budi | 2 | 9000 | Bandung | 2021-07-15 |
| 3 | Ayu | 1 | 7500 | Jakarta | 2023-01-10 |
| 4 | Citra | 3 | 5000 | Surabaya | 2020-11-20 |
| 5 | Agus | 2 | 8500 | Bandung | 2022-09-05 |
| 6 | Dewi | 1 | 7500 | Jakarta | 2024-02-01 |
| 7 | Eko | NULL | 4500 | Medan | 2025-05-12 |
| 8 | Fajar | 2 | NULL | Jakarta | 2025-08-01 |

**Tabel `departments`**

| id | dept_name |
| --- | --- |
| 1 | Sales |
| 2 | IT |
| 3 | HR |
| 4 | Finance |

**Tabel `orders`**

| id | employee_id | amount | order_date | hari |
| --- | --- | --- | --- | --- |
| 101 | 1 | 500 | 2025-01-05 | Minggu |
| 102 | 1 | 300 | 2025-01-20 | Senin |
| 103 | 3 | 700 | 2025-02-02 | Minggu |
| 104 | 5 | 400 | 2025-02-10 | Senin |
| 105 | 1 | 200 | 2025-03-01 | Sabtu |
| 106 | 9 | 100 | 2025-03-05 | Rabu |

Kolom `hari` hanya keterangan dari kami, tidak ada di tabel aslinya. Nanti kamu akan menghitungnya sendiri dengan fungsi tanggal.

**Tabel baru: `contacts`** (data berantakan)

Tabel ini meniru data yang diketik manual atau diimpor dari formulir. Tanda `·` menunjukkan spasi yang tidak terlihat.

| id | full_name | email | phone |
| --- | --- | --- | --- |
| 1 | `··andi pratama·` | `ANDI@Mail.com` | `0812-3456-7890` |
| 2 | `BUDI santoso` | `·budi@mail.com` | `+62 813-1111-2222` |
| 3 | `Citra` | NULL | `081299998888` |
| 4 | `dewi lestari` | `dewi.lestari@kantor.co.id` | NULL |

Yang perlu dibereskan: spasi di awal dan akhir, huruf besar-kecil yang tidak seragam, email dengan huruf besar dan spasi, nomor HP dengan tanda hubung, spasi, dan awalan +62, serta data yang kosong.

### Tanggal acuan

Fungsi seperti `CURRENT_DATE` dan `NOW()` memberi hasil berbeda tergantung kapan query dijalankan. Supaya hasil contoh bisa kamu cocokkan, perhitungan masa kerja di section ini memakai **tanggal acuan tetap: 1 Januari 2026** (`DATE '2026-01-01'`). Di pekerjaan sungguhan, ganti dengan `CURRENT_DATE`.

### Siapkan tabel `contacts` di Supabase

Tabel `employees`, `departments` ([Section 1](/learn/sql/select)), dan `orders` ([Section 4](/learn/sql/join)) sudah ada. Jalankan ini untuk `contacts`:

```sql
CREATE TABLE contacts (
  id INT PRIMARY KEY,
  full_name TEXT,
  email TEXT,
  phone TEXT
);

INSERT INTO contacts (id, full_name, email, phone) VALUES
  (1, '  andi pratama ', 'ANDI@Mail.com',             '0812-3456-7890'),
  (2, 'BUDI santoso',    ' budi@mail.com',            '+62 813-1111-2222'),
  (3, 'Citra',           NULL,                         '081299998888'),
  (4, 'dewi lestari',    'dewi.lestari@kantor.co.id', NULL);
```

## Bab 1: CASE WHEN, logika kondisi di SQL

### 1.1 Konsep

**Konsep.** `CASE` adalah cara SQL mengatakan "**jika ... maka ..., jika tidak ... maka ...**". Ia memeriksa kondisi satu per satu dari atas ke bawah, dan mengembalikan nilai dari kondisi **pertama** yang bernilai TRUE.

Kalau kamu pernah memakai rumus `IF` di Excel atau `if/else` di JavaScript atau TypeScript (yang pasti kamu temui saat memakai Prisma), CASE adalah padanannya di SQL.

**Analogi petugas loket bioskop.** Petugas menentukan harga tiket dengan urutan pertanyaan: "Apakah anak di bawah 5 tahun? Gratis. Kalau bukan, apakah pelajar? Rp30.000. Kalau bukan, apakah lansia? Rp30.000. Selain itu, Rp50.000." Begitu satu jawaban cocok, petugas berhenti bertanya. CASE bekerja persis seperti itu.

**Syntax (searched CASE, bentuk yang paling sering dipakai):**

```sql
CASE
  WHEN kondisi_1 THEN hasil_1
  WHEN kondisi_2 THEN hasil_2
  ...
  ELSE hasil_lain
END
```

Bagian penting:

- Setiap `WHEN` berisi kondisi apa pun yang bisa ditulis di WHERE: `>`, `=`, `IN`, `LIKE`, `IS NULL`, `AND`, `OR`.
- `ELSE` opsional. **Tanpa ELSE, baris yang tidak cocok menghasilkan NULL.**
- Selalu diakhiri `END`. Lupa END adalah error syntax paling umum.
- Seluruh CASE menghasilkan **satu nilai**, jadi biasanya diberi alias: `END AS kategori`.

### 1.2 Contoh pertama: kategori gaji

```sql
SELECT name,
       salary,
       CASE
         WHEN salary >= 8000 THEN 'Tinggi'
         WHEN salary >= 6000 THEN 'Sedang'
         ELSE 'Rendah'
       END AS kategori
FROM employees
ORDER BY id;
```

| name | salary | kategori |
| --- | --- | --- |
| Andi | 6000 | Sedang |
| Budi | 9000 | Tinggi |
| Ayu | 7500 | Sedang |
| Citra | 5000 | Rendah |
| Agus | 8500 | Tinggi |
| Dewi | 7500 | Sedang |
| Eko | 4500 | Rendah |
| Fajar | NULL | **Rendah** |

Hampir benar, tetapi lihat **Fajar**. Gajinya tidak diketahui, tetapi ia dicap "Rendah". Kenapa? Jawabannya di Bab 1.4. Dulu, pahami cara CASE memproses setiap baris:

| Baris | `salary >= 8000`? | `salary >= 6000`? | Hasil |
| --- | --- | --- | --- |
| Andi (6000) | FALSE | **TRUE** → berhenti | Sedang |
| Budi (9000) | **TRUE** → berhenti | (tidak diperiksa) | Tinggi |
| Citra (5000) | FALSE | FALSE | ELSE → Rendah |
| Fajar (NULL) | NULL (bukan TRUE) | NULL (bukan TRUE) | ELSE → Rendah |

### 1.3 Jebakan 1: urutan WHEN menentukan hasil

Karena CASE berhenti di kondisi pertama yang TRUE, **urutan WHEN sangat penting**. Coba tukar urutannya:

```sql
CASE
  WHEN salary >= 6000 THEN 'Sedang'     -- diperiksa lebih dulu
  WHEN salary >= 8000 THEN 'Tinggi'     -- tidak akan pernah tercapai!
  ELSE 'Rendah'
END
```

Budi (9000) memenuhi `>= 6000` lebih dulu, sehingga dicap "Sedang". Kategori "Tinggi" tidak akan pernah muncul untuk siapa pun. Query tidak error, tetapi hasilnya salah.

**Aturan:** untuk rentang dengan `>=`, urutkan dari **batas terbesar ke terkecil**. Untuk `<`, urutkan dari **terkecil ke terbesar**. Atau, agar tidak bergantung urutan sama sekali, tulis rentangnya lengkap:

```sql
CASE
  WHEN salary >= 8000                  THEN 'Tinggi'
  WHEN salary >= 6000 AND salary < 8000 THEN 'Sedang'
  WHEN salary < 6000                   THEN 'Rendah'
END
```

🔍 **Di balik layar: CASE diperiksa per baris, dari atas, lalu berhenti**
CASE tidak muncul sebagai langkah tersendiri di `EXPLAIN`. Ia menempel di dalam ekspresi yang dihitung executor untuk setiap baris, sama seperti `salary * 12` di [Section 1](/learn/sql/select). Untuk setiap baris, executor menguji WHEN pertama. Kalau TRUE, ia mengambil hasilnya dan **langsung berhenti**, tanpa melihat WHEN berikutnya. Kalau tidak, ia turun ke WHEN berikutnya, dan seterusnya sampai ELSE. Inilah yang membuat urutan WHEN begitu menentukan: bagi executor, tidak ada "kondisi yang lebih tepat", yang ada hanya "kondisi pertama yang lolos".

### 1.4 Jebakan 2: NULL jatuh ke ELSE

Fajar dicap "Rendah" karena `NULL >= 8000` dan `NULL >= 6000` sama-sama tidak TRUE, sehingga CASE jatuh ke ELSE. ELSE adalah "semua yang lain", **termasuk NULL**.

**Perbaikan: tangani NULL secara eksplisit, dan letakkan paling atas.**

```sql
SELECT name,
       salary,
       CASE
         WHEN salary IS NULL  THEN 'Belum diisi'
         WHEN salary >= 8000  THEN 'Tinggi'
         WHEN salary >= 6000  THEN 'Sedang'
         ELSE 'Rendah'
       END AS kategori
FROM employees
ORDER BY id;
```

Sekarang Fajar mendapat "Belum diisi", dan sisanya tidak berubah.

> **Kebiasaan:** setiap kali menulis CASE pada kolom yang bisa NULL, tanyakan "**NULL harus masuk kategori apa?**", lalu tulis `WHEN kolom IS NULL` sebagai WHEN pertama.

### 1.5 Simple CASE: mencocokkan satu kolom dengan nilai

Ada bentuk kedua yang lebih ringkas bila kamu hanya membandingkan **satu kolom** dengan beberapa nilai **persis**:

```sql
CASE kolom
  WHEN nilai_1 THEN hasil_1
  WHEN nilai_2 THEN hasil_2
  ELSE hasil_lain
END
```

```sql
SELECT name,
       dept_id,
       CASE dept_id
         WHEN 1 THEN 'Sales'
         WHEN 2 THEN 'IT'
         WHEN 3 THEN 'HR'
         ELSE 'Tanpa departemen'
       END AS departemen
FROM employees;
-- Eko (dept_id NULL) → 'Tanpa departemen'
```

⚠️ **Simple CASE tidak bisa mencocokkan NULL.** `CASE dept_id WHEN NULL THEN 'Kosong' END` tidak pernah cocok, karena di belakang layar ia memeriksa `dept_id = NULL`, yang tidak pernah TRUE. Untuk NULL, pakai searched CASE: `CASE WHEN dept_id IS NULL THEN 'Kosong' ... END`.

(Contoh di atas hanya untuk latihan. Di dunia nyata, nama departemen sebaiknya diambil dengan JOIN ke tabel `departments`, bukan ditulis manual di CASE. Kalau departemen baru ditambahkan, CASE harus diubah manual, sedangkan JOIN otomatis.)

### 1.6 Aturan tipe data: semua hasil harus sejenis

Semua `THEN` dan `ELSE` dalam satu CASE harus menghasilkan tipe data yang **kompatibel**.

```sql
-- ERROR: campur angka dan teks
CASE
  WHEN salary IS NULL THEN 'Belum diisi'
  ELSE salary
END
-- ERROR: invalid input syntax for type numeric: "Belum diisi"
```

Database mencoba menyamakan tipe semua hasil dan gagal mengubah teks "Belum diisi" menjadi angka. Perbaikan: ubah angka menjadi teks (Bab 5).

```sql
CASE
  WHEN salary IS NULL THEN 'Belum diisi'
  ELSE salary::text
END
```

### 1.7 CASE di mana saja

CASE adalah ekspresi, jadi bisa ditaruh di hampir semua tempat yang menerima nilai.

**Di ORDER BY: urutan khusus.** Permintaan: tampilkan karyawan dengan Jakarta di atas, lalu Bandung, lalu kota lain sesuai abjad.

```sql
SELECT name, city
FROM employees
ORDER BY
  CASE city
    WHEN 'Jakarta' THEN 1
    WHEN 'Bandung' THEN 2
    ELSE 3
  END,
  city,
  name;
```

| name | city |
| --- | --- |
| Andi | Jakarta |
| Ayu | Jakarta |
| Dewi | Jakarta |
| Fajar | Jakarta |
| Agus | Bandung |
| Budi | Bandung |
| Eko | Medan |
| Citra | Surabaya |

Teknik ini dipakai untuk urutan status ("Baru, Diproses, Dikirim, Selesai") yang tidak sesuai abjad.

**Di GROUP BY: mengelompokkan berdasarkan kategori.**

```sql
SELECT CASE
         WHEN salary IS NULL  THEN 'Belum diisi'
         WHEN salary >= 8000  THEN 'Tinggi'
         WHEN salary >= 6000  THEN 'Sedang'
         ELSE 'Rendah'
       END AS kategori,
       COUNT(*) AS jumlah
FROM employees
GROUP BY 1
ORDER BY jumlah DESC, kategori;
```

| kategori | jumlah |
| --- | --- |
| Sedang | 3 |
| Rendah | 2 |
| Tinggi | 2 |
| Belum diisi | 1 |

`GROUP BY 1` artinya "kelompokkan berdasarkan kolom pertama di SELECT", jalan pintas yang sah di PostgreSQL dan MySQL agar tidak perlu menulis ulang CASE yang panjang. Di SQL Server, tulis ulang CASE-nya di GROUP BY, atau bungkus dengan subquery/CTE.

**Di dalam fungsi agregat: hitungan bersyarat ([Section 3](/learn/sql/group-by), Bab 6).**

```sql
SELECT SUM(CASE WHEN city = 'Jakarta' THEN 1 ELSE 0 END) AS jakarta,
       SUM(CASE WHEN city = 'Jakarta' THEN 0 ELSE 1 END) AS luar_jakarta
FROM employees;
-- 4, 4
```

**Untuk perhitungan berbeda per kondisi.** Permintaan: bonus 10% untuk karyawan Jakarta, 5% untuk lainnya.

```sql
SELECT name,
       city,
       salary,
       salary * CASE WHEN city = 'Jakarta' THEN 0.10 ELSE 0.05 END AS bonus
FROM employees
ORDER BY id;
```

| name | city | salary | bonus |
| --- | --- | --- | --- |
| Andi | Jakarta | 6000 | 600.00 |
| Budi | Bandung | 9000 | 450.00 |
| Ayu | Jakarta | 7500 | 750.00 |
| Citra | Surabaya | 5000 | 250.00 |
| Agus | Bandung | 8500 | 425.00 |
| Dewi | Jakarta | 7500 | 750.00 |
| Eko | Medan | 4500 | 225.00 |
| Fajar | Jakarta | NULL | NULL |

**Pivot: tabel silang.** Permintaan: jumlah karyawan per departemen, dipecah Jakarta dan luar Jakarta.

```sql
SELECT dept_id,
       SUM(CASE WHEN city = 'Jakarta' THEN 1 ELSE 0 END)  AS jakarta,
       SUM(CASE WHEN city <> 'Jakarta' THEN 1 ELSE 0 END) AS luar_jakarta
FROM employees
GROUP BY dept_id
ORDER BY dept_id;
```

| dept_id | jakarta | luar_jakarta |
| --- | --- | --- |
| 1 | 3 | 0 |
| 2 | 1 | 2 |
| 3 | 0 | 1 |
| NULL | 0 | 1 |

**Di WHERE** juga bisa, tetapi hampir selalu ada cara yang lebih jelas dengan AND/OR. Pakai CASE di WHERE hanya jika logikanya memang bercabang.

> 📌 **Wajib ingat (Bab 1)**
> ```sql
> CASE
>   WHEN kolom IS NULL THEN 'Belum diisi'
>   WHEN kolom >= 8000 THEN 'Tinggi'
>   WHEN kolom >= 6000 THEN 'Sedang'
>   ELSE 'Rendah'
> END AS kategori
> ```
> - CASE berhenti di **WHEN pertama yang TRUE**: **urutan menentukan hasil**.
> - Rentang `>=`: urutkan dari **terbesar ke terkecil**.
> - **NULL jatuh ke ELSE**: tangani dengan `WHEN kolom IS NULL` di paling atas.
> - Tanpa ELSE → **NULL**. Selalu tutup dengan **END**.
> - Semua THEN/ELSE harus **tipe sejenis**.
> - Simple CASE (`CASE kolom WHEN nilai`) **tidak bisa mencocokkan NULL**.
> - CASE bisa di SELECT, ORDER BY, GROUP BY, dan di dalam SUM/COUNT.

## Bab 2: Fungsi untuk NULL

Kamu sudah bertemu COALESCE di [Section 2](/learn/sql/where) dan 3. Di sini semua fungsi NULL dikumpulkan di satu tempat.

### 2.1 COALESCE: nilai pertama yang bukan NULL

**Konsep.** `COALESCE(a, b, c, ...)` memeriksa argumen dari kiri ke kanan dan mengembalikan **nilai pertama yang bukan NULL**. Jika semuanya NULL, hasilnya NULL.

```sql
SELECT COALESCE(NULL, NULL, 'ketiga', 'keempat');   -- 'ketiga'
SELECT COALESCE(NULL, 0);                            -- 0
```

**Kegunaan umum:**

```sql
-- Nilai cadangan
SELECT name, COALESCE(salary, 0) AS gaji FROM employees;          -- Fajar: 0

-- Label untuk data kosong
SELECT COALESCE(email, '(tidak ada email)') FROM contacts;        -- Citra: '(tidak ada email)'

-- Rantai cadangan: pakai HP, kalau kosong pakai email, kalau kosong juga tulis '-'
SELECT full_name, COALESCE(phone, email, '-') AS kontak FROM contacts;
-- Dewi: tidak punya phone → pakai email 'dewi.lestari@kantor.co.id'
```

`COALESCE` setara dengan CASE berikut, tetapi jauh lebih ringkas:

```sql
CASE WHEN a IS NOT NULL THEN a WHEN b IS NOT NULL THEN b ELSE c END
```

Seperti CASE, semua argumen COALESCE harus bertipe sejenis. `COALESCE(salary, 'Kosong')` error karena mencampur angka dan teks; tulis `COALESCE(salary::text, 'Kosong')`.

### 2.2 NULLIF: mengubah nilai tertentu menjadi NULL

**Konsep.** `NULLIF(a, b)` mengembalikan **NULL jika a sama dengan b**, dan mengembalikan **a** jika tidak sama. Ini kebalikan COALESCE.

```sql
SELECT NULLIF(5, 5);     -- NULL
SELECT NULLIF(5, 3);     -- 5
SELECT NULLIF('', '');   -- NULL
```

**Kegunaan 1: mencegah error pembagian dengan nol.** Ini kegunaan yang paling terkenal dan sering ditanya.

```sql
SELECT 100 / 0;
-- ERROR: division by zero

SELECT 100 / NULLIF(0, 0);
-- NULL  (tidak error)
```

**Permintaan:** rata-rata nilai per pesanan untuk setiap karyawan (total penjualan ÷ jumlah pesanan). Karyawan tanpa pesanan punya jumlah 0.

```sql
SELECT e.name,
       COUNT(o.id) AS jumlah,
       COALESCE(SUM(o.amount), 0) AS total,
       ROUND(COALESCE(SUM(o.amount), 0) / NULLIF(COUNT(o.id), 0), 2) AS rata_per_pesanan
FROM employees e
LEFT JOIN orders o ON o.employee_id = e.id
GROUP BY e.id, e.name
ORDER BY e.id;
```

| name | jumlah | total | rata_per_pesanan |
| --- | --- | --- | --- |
| Andi | 3 | 1000 | 333.33 |
| Budi | 0 | 0 | NULL |
| Ayu | 1 | 700 | 700.00 |
| Citra | 0 | 0 | NULL |
| Agus | 1 | 400 | 400.00 |
| Dewi | 0 | 0 | NULL |
| Eko | 0 | 0 | NULL |
| Fajar | 0 | 0 | NULL |

Tanpa `NULLIF`, query ini **error** begitu bertemu Budi, karena untuknya database harus menghitung 0 ÷ 0. Kalau ingin NULL ditampilkan sebagai 0, bungkus lagi dengan COALESCE: `COALESCE(... / NULLIF(...), 0)`.

**Kegunaan 2: menganggap teks kosong sebagai NULL.** Formulir sering menyimpan `''` (teks kosong) alih-alih NULL. `NULLIF(TRIM(email), '')` mengubah email kosong atau berisi spasi saja menjadi NULL, sehingga `COUNT(...)` dan `COALESCE` memperlakukannya dengan benar.

🔍 **Di balik layar: NULL yang menyelamatkan dari error**
Coba bandingkan dua ekspresi ini untuk karyawan tanpa pesanan:

```sql
SUM(o.amount) / COUNT(o.id)               -- NULL / 0  → NULL, tidak error
COALESCE(SUM(o.amount), 0) / COUNT(o.id)  -- 0 / 0     → ERROR: division by zero
```

Kenapa yang pertama tidak error, padahal sama-sama dibagi nol? Sebagian besar operator dan fungsi di PostgreSQL bersifat *strict*: kalau salah satu masukannya NULL, PostgreSQL langsung mengembalikan NULL **tanpa menjalankan perhitungannya sama sekali**. Pembagiannya tidak pernah terjadi, jadi tidak ada kesempatan untuk error. Begitu NULL diganti 0 dengan COALESCE, pembagian benar-benar dijalankan, dan 0 ÷ 0 memicu error. Pelajarannya: jangan mengganti NULL dengan 0 sebelum membagi. Pakai `NULLIF` di penyebut.

### 2.3 GREATEST dan LEAST: terbesar dan terkecil dari beberapa kolom

**Konsep.** `MAX` dan `MIN` ([Section 3](/learn/sql/group-by)) mencari nilai terbesar dan terkecil **di antara baris**. `GREATEST` dan `LEAST` mencari nilai terbesar dan terkecil **di antara beberapa nilai dalam satu baris**.

```sql
SELECT GREATEST(3, 9, 5);   -- 9
SELECT LEAST(3, 9, 5);      -- 3
```

**Contoh: batas bawah dan atas.**

```sql
-- Bonus 5% dari gaji, minimal 300, maksimal 400
SELECT name,
       salary,
       LEAST(GREATEST(salary * 0.05, 300), 400) AS bonus
FROM employees
WHERE salary IS NOT NULL
ORDER BY id;
-- Andi 300 (6000×5%=300), Budi 400 (450 dipotong ke 400), Ayu 375,
-- Citra 300 (250 dinaikkan ke 300), Agus 400 (425 dipotong), Dewi 375, Eko 300 (225 dinaikkan)
```

⚠️ **Perbedaan NULL antar database.** Di PostgreSQL, GREATEST dan LEAST **mengabaikan NULL** (hasilnya NULL hanya jika semua argumen NULL). Di MySQL, jika **salah satu** argumen NULL, hasilnya NULL. Kalau datanya bisa NULL, bungkus dengan COALESCE agar hasilnya sama di mana pun.

> 📌 **Wajib ingat (Bab 2)**
> ```sql
> COALESCE(kolom, cadangan)              -- nilai pertama bukan NULL
> x / NULLIF(y, 0)                       -- cegah division by zero
> NULLIF(TRIM(teks), '')                 -- teks kosong jadi NULL
> GREATEST(a, b), LEAST(a, b)            -- terbesar/terkecil antar kolom
> ```
> - **COALESCE** = NULL jadi nilai. **NULLIF** = nilai jadi NULL.
> - **Pembagian dengan kolom yang bisa 0: selalu `NULLIF(penyebut, 0)`.**
> - MAX/MIN = antar **baris**; GREATEST/LEAST = antar **kolom** dalam satu baris.

## Bab 3: Fungsi teks

### 3.1 Daftar fungsi teks yang paling sering dipakai

Kamu tidak harus menghafal seluruh tabel ini. Fungsi bertanda ★ adalah yang paling sering dipakai di pekerjaan.

| Fungsi | Kegunaan | Contoh | Hasil |
| --- | --- | --- | --- |
| ★ `LENGTH(s)` | jumlah karakter | `LENGTH('Andi')` | 4 |
| ★ `LOWER(s)` | huruf kecil | `LOWER('ANDI')` | andi |
| ★ `UPPER(s)` | huruf besar | `UPPER('andi')` | ANDI |
| `INITCAP(s)` | huruf awal setiap kata besar (PostgreSQL) | `INITCAP('dewi lestari')` | Dewi Lestari |
| ★ `TRIM(s)` | buang spasi di awal dan akhir | `TRIM('  andi ')` | andi |
| `LTRIM(s)`, `RTRIM(s)` | buang spasi kiri saja / kanan saja | `RTRIM('andi  ')` | andi |
| ★ `SUBSTRING(s FROM a FOR n)` | ambil potongan mulai posisi a sepanjang n | `SUBSTRING('Jakarta' FROM 1 FOR 3)` | Jak |
| `LEFT(s, n)`, `RIGHT(s, n)` | n karakter dari kiri / kanan | `RIGHT('Jakarta', 3)` | rta |
| ★ `POSITION(x IN s)` | posisi pertama x di s (0 jika tidak ada) | `POSITION('@' IN 'a@b.com')` | 2 |
| ★ `REPLACE(s, dari, ke)` | ganti semua kemunculan | `REPLACE('0812-3456', '-', '')` | 08123456 |
| `SPLIT_PART(s, pemisah, n)` | potongan ke-n setelah dipecah (PostgreSQL) | `SPLIT_PART('a@b.com', '@', 2)` | b.com |
| ★ `CONCAT(a, b, ...)` | gabung, NULL diabaikan | `CONCAT('Andi', NULL, '!')` | Andi! |
| `a \|\| b` | gabung, NULL membuat hasil NULL | `'Andi' \|\| NULL` | NULL |
| `CONCAT_WS(sep, a, b, ...)` | gabung dengan pemisah, NULL dilewati | `CONCAT_WS(', ', 'A', NULL, 'B')` | A, B |
| `LPAD(s, n, isi)`, `RPAD` | tambah karakter di kiri / kanan sampai panjang n | `LPAD('7', 3, '0')` | 007 |
| `REVERSE(s)` | balik urutan | `REVERSE('abc')` | cba |
| `REPEAT(s, n)` | ulang n kali | `REPEAT('*', 3)` | *** |
| `REGEXP_REPLACE(s, pola, ganti, 'g')` | ganti berdasarkan pola regex (PostgreSQL) | `REGEXP_REPLACE('a1b2', '[0-9]', '', 'g')` | ab |

**Posisi karakter di SQL dimulai dari 1**, bukan 0 seperti di JavaScript. `SUBSTRING('Jakarta' FROM 1 FOR 3)` mengambil karakter ke-1 sampai ke-3. Ini perbedaan yang sering membuat programmer salah hitung.

### 3.2 Membersihkan nama

**Permintaan:** rapikan `full_name` di `contacts`: buang spasi berlebih dan jadikan huruf awal setiap kata besar.

```sql
SELECT id,
       full_name                  AS asli,
       TRIM(full_name)            AS tanpa_spasi,
       INITCAP(TRIM(full_name))   AS rapi,
       LENGTH(full_name)          AS panjang_asli,
       LENGTH(TRIM(full_name))    AS panjang_rapi
FROM contacts
ORDER BY id;
```

| id | asli | tanpa_spasi | rapi | panjang_asli | panjang_rapi |
| --- | --- | --- | --- | --- | --- |
| 1 | `··andi pratama·` | andi pratama | Andi Pratama | 15 | 12 |
| 2 | BUDI santoso | BUDI santoso | Budi Santoso | 12 | 12 |
| 3 | Citra | Citra | Citra | 5 | 5 |
| 4 | dewi lestari | dewi lestari | Dewi Lestari | 12 | 12 |

Perhatikan bahwa `INITCAP` juga mengecilkan huruf selain huruf pertama ("BUDI" menjadi "Budi"). `LENGTH` yang berbeda sebelum dan sesudah TRIM adalah cara cepat **mendeteksi** data yang punya spasi tersembunyi:

```sql
SELECT id, full_name FROM contacts WHERE LENGTH(full_name) <> LENGTH(TRIM(full_name));
-- id 1
```

`INITCAP` hanya ada di PostgreSQL dan Oracle. Untuk nama dengan awalan khusus ("McDonald", "van der Berg"), hasilnya bisa kurang tepat; perlakukan sebagai bantuan, bukan kebenaran mutlak.

**Mengambil kata pertama dan terakhir:**

```sql
SELECT INITCAP(SPLIT_PART(TRIM(full_name), ' ', 1)) AS nama_depan
FROM contacts;
-- Andi, Budi, Citra, Dewi
```

### 3.3 Membersihkan dan memecah email

**Permintaan:** email harus huruf kecil tanpa spasi, lalu ambil domainnya.

```sql
SELECT id,
       email                                         AS asli,
       LOWER(TRIM(email))                            AS bersih,
       SPLIT_PART(LOWER(TRIM(email)), '@', 2)        AS domain,
       SPLIT_PART(LOWER(TRIM(email)), '@', 1)        AS username
FROM contacts
ORDER BY id;
```

| id | asli | bersih | domain | username |
| --- | --- | --- | --- | --- |
| 1 | ANDI@Mail.com | andi@mail.com | mail.com | andi |
| 2 | `·budi@mail.com` | budi@mail.com | mail.com | budi |
| 3 | NULL | NULL | NULL | NULL |
| 4 | dewi.lestari@kantor.co.id | dewi.lestari@kantor.co.id | kantor.co.id | dewi.lestari |

Hampir semua fungsi teks mengembalikan **NULL jika masukannya NULL**, seperti baris Citra.

**Versi tanpa SPLIT_PART** (bekerja di lebih banyak database), memakai POSITION dan SUBSTRING:

```sql
SUBSTRING(email FROM POSITION('@' IN email) + 1)     -- domain
```

Logikanya: cari posisi '@', lalu ambil semua karakter setelahnya.

**Menghitung pengguna per domain** (gabungan fungsi teks dan GROUP BY):

```sql
SELECT SPLIT_PART(LOWER(TRIM(email)), '@', 2) AS domain, COUNT(*) AS jumlah
FROM contacts
WHERE email IS NOT NULL
GROUP BY 1
ORDER BY jumlah DESC;
-- mail.com 2, kantor.co.id 1
```

Tanpa `LOWER(TRIM(...))`, 'ANDI@Mail.com' dan ' budi@mail.com' bisa dihitung sebagai domain berbeda ('Mail.com' dan 'mail.com'). Inilah pentingnya membersihkan data **sebelum** mengelompokkan.

**Menyamarkan email** (masking), sering diminta untuk laporan yang dibagikan:

```sql
SELECT LEFT(LOWER(TRIM(email)), 2) || '***' ||
       SUBSTRING(LOWER(TRIM(email)) FROM POSITION('@' IN LOWER(TRIM(email))))
       AS email_samaran
FROM contacts
WHERE email IS NOT NULL;
-- an***@mail.com, bu***@mail.com, de***@kantor.co.id
```

### 3.4 Menyeragamkan nomor telepon

**Permintaan:** ubah semua nomor HP ke format angka saja, diawali 0.

**Langkah 1: buang semua yang bukan angka.** Ada dua cara.

```sql
-- Cara REPLACE: harus menyebut setiap karakter satu per satu
SELECT REPLACE(REPLACE(REPLACE(phone, '-', ''), ' ', ''), '+', '') FROM contacts;

-- Cara REGEXP_REPLACE: "buang semua yang bukan angka 0-9" (PostgreSQL)
SELECT REGEXP_REPLACE(phone, '[^0-9]', '', 'g') FROM contacts;
```

| phone asli | hasil |
| --- | --- |
| 0812-3456-7890 | 081234567890 |
| +62 813-1111-2222 | 6281311112222 |
| 081299998888 | 081299998888 |
| NULL | NULL |

Pola `'[^0-9]'` artinya "karakter apa pun yang **bukan** 0 sampai 9", dan `'g'` (global) artinya ganti **semua** kemunculan, bukan hanya yang pertama. Regex adalah topik besar tersendiri; pola ini satu-satunya yang wajib kamu ingat untuk pekerjaan sehari-hari.

**Langkah 2: ubah awalan 62 menjadi 0**, dengan CASE dan CTE agar rapi:

```sql
WITH angka AS (
  SELECT id, REGEXP_REPLACE(phone, '[^0-9]', '', 'g') AS digit
  FROM contacts
)
SELECT id,
       CASE
         WHEN digit LIKE '62%' THEN '0' || SUBSTRING(digit FROM 3)
         ELSE digit
       END AS hp_seragam
FROM angka
ORDER BY id;
```

| id | hp_seragam |
| --- | --- |
| 1 | 081234567890 |
| 2 | 081311112222 |
| 3 | 081299998888 |
| 4 | NULL |

Pola "bersihkan di CTE, olah di query utama" seperti ini sangat sering dipakai dalam pekerjaan data.

### 3.5 Menggabungkan teks dan kode berformat

```sql
-- CONCAT vs || dengan NULL
SELECT CONCAT(full_name, ' - ', email) FROM contacts WHERE id = 3;   -- 'Citra - '
SELECT full_name || ' - ' || email   FROM contacts WHERE id = 3;     -- NULL

-- CONCAT_WS: pemisah otomatis, NULL dilewati tanpa pemisah ganda
SELECT CONCAT_WS(' | ', TRIM(full_name), email, phone) FROM contacts ORDER BY id;
-- 'andi pratama | ANDI@Mail.com | 0812-3456-7890'
-- 'Citra | 081299998888'   (email NULL dilewati)

-- Kode karyawan berformat: EMP-001
SELECT 'EMP-' || LPAD(id::text, 3, '0') AS kode, name FROM employees ORDER BY id;
-- EMP-001 Andi, EMP-002 Budi, ..., EMP-008 Fajar
```

`LPAD(id::text, 3, '0')` menambahkan nol di kiri sampai panjangnya 3. `id::text` mengubah angka menjadi teks dulu, karena LPAD bekerja pada teks (Bab 5).

🔍 **Di balik layar: fungsi teks membuat salinan, bukan mengubah data**
Saat kamu menulis `TRIM(full_name)`, PostgreSQL membaca nilai asli dari tabel, membuat salinan yang sudah dirapikan di memori, lalu mengirim salinan itu ke hasil. Data di disk tidak tersentuh. Itulah kenapa membersihkan data dengan SELECT selalu aman untuk dicoba berkali-kali. Ada satu akibat lain: kalau kamu memfilter dengan `WHERE LOWER(email) = '...'`, index biasa di kolom `email` tidak bisa dipakai, karena index menyimpan nilai asli, bukan versi huruf kecilnya. Solusinya adalah index pada ekspresi, yang dibahas di [Section 9](/learn/sql/indexes-explain).

> 📌 **Wajib ingat (Bab 3)**
> ```sql
> TRIM(s), LOWER(s), UPPER(s), LENGTH(s)
> SUBSTRING(s FROM 1 FOR 3), LEFT(s, 3), RIGHT(s, 3)
> POSITION('@' IN s), REPLACE(s, '-', '')
> SPLIT_PART(s, '@', 2)                          -- PostgreSQL
> REGEXP_REPLACE(s, '[^0-9]', '', 'g')           -- hanya angka (PostgreSQL)
> CONCAT(a, b)   -- NULL diabaikan;   a || b   -- NULL membuat hasil NULL
> LPAD(id::text, 3, '0')                         -- 007
> ```
> - Posisi karakter dimulai dari **1**.
> - Hampir semua fungsi teks: **masukan NULL → hasil NULL**.
> - **Bersihkan dulu (`LOWER(TRIM(...))`), baru bandingkan atau kelompokkan.**
> - Deteksi spasi tersembunyi: `LENGTH(s) <> LENGTH(TRIM(s))`.

## Bab 4: Fungsi angka

### 4.1 Daftar fungsi

| Fungsi | Kegunaan | Contoh | Hasil |
| --- | --- | --- | --- |
| ★ `ROUND(x, n)` | bulatkan ke n desimal | `ROUND(6857.142857, 2)` | 6857.14 |
| ★ `ROUND(x)` | bulatkan ke bilangan bulat | `ROUND(6857.5)` | 6858 |
| `ROUND(x, -n)` | bulatkan ke puluhan, ratusan, ... | `ROUND(1234.5, -2)` | 1200 |
| ★ `CEIL(x)` / `CEILING(x)` | bulatkan **ke atas** | `CEIL(7.1)` | 8 |
| ★ `FLOOR(x)` | bulatkan **ke bawah** | `FLOOR(7.9)` | 7 |
| `TRUNC(x, n)` | potong desimal tanpa membulatkan | `TRUNC(7.987, 2)` | 7.98 |
| `ABS(x)` | nilai mutlak | `ABS(-857.14)` | 857.14 |
| `MOD(a, b)` / `a % b` | sisa bagi | `MOD(10, 3)` | 1 |
| `POWER(a, b)` | pangkat | `POWER(2, 10)` | 1024 |
| `SQRT(x)` | akar kuadrat | `SQRT(16)` | 4 |

### 4.2 ROUND, CEIL, FLOOR, TRUNC: kapan memakai yang mana

| Situasi | Fungsi | Alasan |
| --- | --- | --- |
| Menampilkan rata-rata, persentase | `ROUND` | pembulatan matematis biasa |
| Jumlah halaman, jumlah kotak, jumlah kendaraan | `CEIL` | sisa sekecil apa pun butuh satu unit lagi |
| Umur, masa kerja dalam tahun penuh | `FLOOR` | 3,9 tahun tetap dihitung 3 tahun |
| Memotong angka tanpa mengubah nilai | `TRUNC` | tampilan, bukan pembulatan |

```sql
-- 8 karyawan, 3 per halaman: butuh berapa halaman?
SELECT CEIL(8 / 3.0);                       -- 3   (8 ÷ 3 = 2,67 → 3)

-- Harga dibulatkan ke atas ke ribuan terdekat
SELECT CEIL(12345 / 1000.0) * 1000;         -- 13000
```

Perhatikan `3.0` dan `1000.0`. Tanpa desimal, `8 / 3` di PostgreSQL sudah menjadi 2 (pembagian bilangan bulat, [Section 1](/learn/sql/select)) **sebelum** CEIL bekerja, sehingga hasilnya 2, bukan 3.

**Angka negatif.** `CEIL(-7.1)` = -7 (ke atas berarti mendekati nol), `FLOOR(-7.9)` = -8 (ke bawah berarti menjauhi nol), dan `TRUNC(-7.9)` = -7 (cukup membuang desimal). Jarang dibutuhkan, tetapi baik dipahami.

**Pembulatan angka .5.** Untuk tipe `NUMERIC`, PostgreSQL membulatkan .5 **menjauhi nol**: `ROUND(2.5)` = 3, `ROUND(-2.5)` = -3. Untuk tipe `DOUBLE PRECISION`/`FLOAT`, perilakunya bisa berbeda (sering "ke genap terdekat"). Ini alasan lain memakai `NUMERIC` untuk uang.

🔍 **Di balik layar: ROUND(2.5) bisa 3, bisa 2**
Coba jalankan ini:

```sql
SELECT ROUND(2.5::numeric),           -- 3
       ROUND(2.5::double precision),  -- 2
       ROUND(3.5::double precision);  -- 4
```

Untuk tipe `NUMERIC`, PostgreSQL membulatkan angka yang tepat di tengah **menjauhi nol**: 2,5 menjadi 3, dan -2,5 menjadi -3. Untuk tipe `double precision` (float), pembulatannya mengikuti aturan bawaan komputer, yang biasanya membulatkan ke angka **genap** terdekat: 2,5 menjadi 2, dan 3,5 menjadi 4. Ini satu lagi alasan kenapa uang harus disimpan sebagai `NUMERIC`. Laporan keuangan yang dihitung dengan float bisa selisih satu rupiah di sana-sini, dan selisih kecil itulah yang paling sulit dilacak.

### 4.3 Memformat angka untuk laporan

```sql
-- Pemisah ribuan (format Inggris)
SELECT TO_CHAR(9000, 'FM999,999,999');                          -- '9,000'

-- Format Indonesia: titik sebagai pemisah ribuan
SELECT 'Rp ' || REPLACE(TO_CHAR(9000, 'FM999,999,999'), ',', '.');   -- 'Rp 9.000'
```

`TO_CHAR` mengubah angka menjadi **teks**. Setelah diformat, kolom itu tidak bisa lagi dijumlahkan atau diurutkan sebagai angka. Format angka hanya di tahap paling akhir (tampilan), dan urutkan dengan kolom aslinya.

> 📌 **Wajib ingat (Bab 4)**
> ```sql
> ROUND(x, 2)   CEIL(x)   FLOOR(x)   ABS(x)   x % y
> ```
> - **ROUND** = matematis; **CEIL** = selalu ke atas; **FLOOR** = selalu ke bawah.
> - Bagi dengan desimal (`/ 3.0`) **sebelum** CEIL/FLOOR/ROUND.
> - Format teks (`TO_CHAR`) hanya untuk tampilan akhir.

## Bab 5: Mengubah tipe data (konversi)

### 5.1 CAST dan ::

**Konsep.** Setiap nilai punya tipe: angka, teks, tanggal. Kadang kamu perlu mengubahnya, misalnya teks `'2025-01-05'` dari file CSV menjadi tanggal, atau angka `7` menjadi teks untuk digabung.

| Cara | Contoh | Catatan |
| --- | --- | --- |
| `CAST(nilai AS tipe)` | `CAST('123' AS INTEGER)` | **standar SQL**, bekerja di semua database |
| `nilai::tipe` | `'123'::integer` | singkatan khusus **PostgreSQL** |

```sql
SELECT CAST('123' AS INTEGER) + 1;          -- 124
SELECT '2025-01-05'::date + 30;             -- 2025-02-04
SELECT 123::text || ' item';                -- '123 item'
SELECT 7::numeric / 2;                      -- 3.5000000000000000
SELECT CAST(7 AS NUMERIC(10, 2)) / 2;       -- 3.5000000000000000
```

Kalau query-mu perlu berjalan di database lain, pakai `CAST(...)`. Di Supabase, `::` lebih ringkas dan sangat umum dipakai. Kamu mungkin sudah sering melihatnya di migrasi atau query yang dihasilkan Prisma.

### 5.2 Konversi yang gagal

```sql
SELECT 'abc'::integer;
-- ERROR: invalid input syntax for type integer: "abc"
```

Satu baris saja yang tidak bisa dikonversi membuat **seluruh query gagal**. Ini sering terjadi saat mengolah data impor: dari 10.000 baris, satu baris berisi "N/A" di kolom angka, dan query langsung error. Saring dulu baris yang valid, misalnya dengan pola regex `WHERE kolom ~ '^[0-9]+$'` (PostgreSQL: hanya berisi angka), baru konversi.

🔍 **Di balik layar: satu baris gagal, seluruh query batal**
Executor memproses baris satu per satu. Begitu ia menemukan baris yang tidak bisa dikonversi, ia tidak melewatinya atau menandainya. Ia menghentikan seluruh query dan membatalkan semua hasil yang sudah sempat dihitung. Di PostgreSQL, setiap perintah berlaku "semua atau tidak sama sekali". Untuk SELECT, akibatnya hanya kamu tidak mendapat hasil. Untuk UPDATE di [Section 8](/learn/sql/modifying-data), sifat ini justru menyelamatkanmu: tidak akan ada data yang terlanjur berubah setengah jalan.

### 5.3 Jebakan: angka yang disimpan sebagai teks

Jika kolom angka disimpan sebagai TEXT, pengurutannya mengikuti **abjad**, bukan nilai:

| Diurutkan sebagai teks | Diurutkan sebagai angka |
| --- | --- |
| '1' | 1 |
| '10' | 2 |
| '2' | 9 |
| '9' | 10 |

'10' datang sebelum '2' karena karakter pertama '1' lebih kecil dari '2'. Perbandingan juga ikut kacau: `'9' > '10'` bernilai TRUE. Perbaikan: `ORDER BY kolom::integer`. Lebih baik lagi, simpan angka dengan tipe angka sejak awal (desain schema, yang pasti kamu kenal dari Prisma).

### 5.4 Teks ke tanggal dengan format khusus

Format `'YYYY-MM-DD'` langsung dikenali. Format lain, seperti format Indonesia `DD/MM/YYYY`, harus dijelaskan dengan `TO_DATE`:

```sql
SELECT TO_DATE('05/01/2025', 'DD/MM/YYYY');     -- 2025-01-05 (5 Januari)
SELECT TO_DATE('01/05/2025', 'MM/DD/YYYY');     -- 2025-01-05 (format Amerika)
```

Teks `'05/01/2025'` bisa berarti 5 Januari (Indonesia) atau 1 Mei (Amerika). Menyebutkan formatnya secara eksplisit menghilangkan keraguan itu.

> 📌 **Wajib ingat (Bab 5)**
> ```sql
> CAST(x AS INTEGER)     CAST(x AS NUMERIC(10,2))     CAST(x AS DATE)     CAST(x AS TEXT)
> x::integer   x::numeric   x::date   x::text          -- PostgreSQL
> TO_DATE('05/01/2025', 'DD/MM/YYYY')
> ```
> - `CAST` = standar; `::` = PostgreSQL.
> - Satu baris gagal dikonversi → **seluruh query error**.
> - Angka disimpan sebagai teks diurutkan **seperti abjad** ('10' < '2').

## Bab 6: Fungsi tanggal dan waktu

### 6.1 Tipe data waktu

| Tipe | Isi | Contoh |
| --- | --- | --- |
| `DATE` | tanggal saja | `2025-01-05` |
| `TIMESTAMP` | tanggal dan jam, tanpa zona waktu | `2025-01-05 14:30:00` |
| `TIMESTAMPTZ` | tanggal dan jam **dengan** zona waktu | `2025-01-05 14:30:00+07` |
| `INTERVAL` | rentang waktu | `3 days`, `2 years 5 mons` |

🔍 **Di balik layar: tanggal disimpan sebagai angka**
PostgreSQL tidak menyimpan tanggal sebagai teks "2025-01-05". Ia menyimpan `DATE` sebagai bilangan bulat: jumlah hari sejak 1 Januari 2000. `TIMESTAMP` disimpan sebagai jumlah mikrodetik sejak titik yang sama. Karena itulah `tanggal2 - tanggal1` bisa langsung menghasilkan jumlah hari: di dalamnya, itu hanya pengurangan dua angka.

`TIMESTAMPTZ` disimpan dengan cara yang sama, tapi selalu dalam UTC. Zona waktu tidak ikut disimpan. Saat kamu memasukkan `14:30+07`, PostgreSQL mengubahnya menjadi `07:30 UTC` lalu menyimpannya. Saat kamu membacanya, PostgreSQL mengubahnya kembali sesuai pengaturan zona waktu sesimu. Jadi dua orang yang membaca baris yang sama dari zona waktu berbeda akan melihat jam yang berbeda, padahal datanya satu.

### 6.2 Waktu sekarang

| Fungsi | Hasil | Tipe |
| --- | --- | --- |
| `CURRENT_DATE` | tanggal hari ini | DATE |
| `NOW()` / `CURRENT_TIMESTAMP` | tanggal dan jam sekarang | TIMESTAMPTZ |

Di PostgreSQL, `NOW()` mengembalikan waktu **awal transaksi**, sehingga nilainya sama di seluruh query yang berjalan dalam satu transaksi.

### 6.3 EXTRACT: mengambil bagian tanggal

```sql
SELECT EXTRACT(YEAR    FROM DATE '2025-01-05');   -- 2025
SELECT EXTRACT(MONTH   FROM DATE '2025-01-05');   -- 1
SELECT EXTRACT(DAY     FROM DATE '2025-01-05');   -- 5
SELECT EXTRACT(QUARTER FROM DATE '2025-01-05');   -- 1   (kuartal: Jan-Mar = 1)
SELECT EXTRACT(DOW     FROM DATE '2025-01-05');   -- 0   (hari dalam minggu)
SELECT EXTRACT(ISODOW  FROM DATE '2025-01-05');   -- 7
SELECT EXTRACT(DOY     FROM DATE '2025-01-05');   -- 5   (hari ke-berapa dalam tahun)
```

⚠️ **Dua sistem nomor hari:**

| | Minggu | Senin | ... | Sabtu |
| --- | --- | --- | --- | --- |
| `DOW` | **0** | 1 | ... | 6 |
| `ISODOW` | **7** | 1 | ... | 6 |

Dengan `DOW`, akhir pekan adalah `IN (0, 6)`. Dengan `ISODOW`, akhir pekan adalah `IN (6, 7)`. Tertukar di sini membuat laporan akhir pekan salah tanpa error.

**Contoh: karyawan yang masuk di kuartal pertama (Januari-Maret), tahun berapa pun.**

```sql
SELECT name, hired_at
FROM employees
WHERE EXTRACT(QUARTER FROM hired_at) = 1
ORDER BY hired_at;
-- Andi (2022-03-01), Ayu (2023-01-10), Dewi (2024-02-01)
```

### 6.4 DATE_TRUNC: memotong ke awal periode

**Konsep.** `DATE_TRUNC('periode', tanggal)` membulatkan tanggal **ke bawah** ke awal periode. Ini fungsi andalan untuk laporan per bulan, per minggu, atau per tahun.

```sql
SELECT DATE_TRUNC('month', DATE '2025-02-10');   -- 2025-02-01 00:00:00+00
SELECT DATE_TRUNC('year',  DATE '2025-02-10');   -- 2025-01-01 00:00:00+00
SELECT DATE_TRUNC('week',  DATE '2025-02-10');   -- 2025-02-10 00:00:00+00 (minggu dimulai Senin)
```

Hasilnya bertipe timestamp. Tambahkan `::date` bila hanya butuh tanggalnya.

**Permintaan:** total penjualan per bulan.

```sql
SELECT DATE_TRUNC('month', order_date)::date AS bulan,
       COUNT(*)     AS jumlah_pesanan,
       SUM(amount)  AS total
FROM orders
GROUP BY 1
ORDER BY 1;
```

| bulan | jumlah_pesanan | total |
| --- | --- | --- |
| 2025-01-01 | 2 | 800 |
| 2025-02-01 | 2 | 1100 |
| 2025-03-01 | 2 | 300 |

**DATE_TRUNC vs EXTRACT(MONTH).** `EXTRACT(MONTH ...)` menghasilkan angka 1-12 **tanpa tahun**, sehingga Januari 2024 dan Januari 2025 tergabung menjadi satu kelompok. Untuk laporan tren lintas tahun, **pakai DATE_TRUNC**. EXTRACT(MONTH) hanya cocok untuk pertanyaan musiman seperti "bulan apa yang paling ramai dari tahun ke tahun".

### 6.5 TO_CHAR: memformat tanggal

| Pola | Arti | Contoh untuk 2025-01-05 |
| --- | --- | --- |
| `YYYY` | tahun 4 digit | 2025 |
| `MM` | bulan 2 digit | 01 |
| `DD` | tanggal 2 digit | 05 |
| `Mon` | nama bulan singkat | Jan |
| `FMMonth` | nama bulan lengkap | January |
| `FMDay` | nama hari lengkap | Sunday |
| `HH24:MI` | jam:menit (24 jam) | 00:00 |

```sql
SELECT TO_CHAR(DATE '2025-01-05', 'DD/MM/YYYY');    -- '05/01/2025'
SELECT TO_CHAR(DATE '2025-01-05', 'YYYY-MM');       -- '2025-01'
SELECT TO_CHAR(DATE '2025-01-05', 'Mon YYYY');      -- 'Jan 2025'
SELECT TO_CHAR(DATE '2025-01-05', 'FMDay');         -- 'Sunday'
```

`FM` (fill mode) membuang spasi tambahan. Tanpa FM, `TO_CHAR(..., 'Day')` menghasilkan `'Sunday   '` dengan spasi di belakang (dilebarkan agar semua nama hari sama panjang), sehingga `= 'Sunday'` gagal. Nama hari dan bulan mengikuti bahasa pengaturan database, biasanya Inggris.

Seperti format angka, TO_CHAR menghasilkan teks. Untuk mengurutkan secara kronologis, pakai format yang urutan abjadnya sama dengan urutan waktu (`'YYYY-MM'`), atau urutkan dengan kolom tanggal aslinya.

### 6.6 Aritmetika tanggal

| Operasi | Hasil | Contoh | Hasil contoh |
| --- | --- | --- | --- |
| `date - date` | **jumlah hari** (integer) | `DATE '2025-03-05' - DATE '2025-01-05'` | 59 |
| `date + integer` | tanggal (tambah hari) | `DATE '2025-01-05' + 30` | 2025-02-04 |
| `date + INTERVAL` | timestamp | `DATE '2025-01-31' + INTERVAL '1 month'` | 2025-02-28 00:00:00 |
| `date - INTERVAL` | timestamp | `CURRENT_DATE - INTERVAL '7 days'` | 7 hari lalu |

```sql
-- Selisih hari antara pesanan pertama dan terakhir
SELECT MAX(order_date) - MIN(order_date) AS rentang_hari
FROM orders;
-- 59
```

**Akhir bulan.** Menambah 1 bulan ke 31 Januari menghasilkan 28 Februari, karena Februari tidak punya tanggal 31; PostgreSQL menyesuaikan ke tanggal terakhir yang ada. Pola untuk mendapatkan tanggal terakhir dalam sebulan:

```sql
SELECT (DATE_TRUNC('month', DATE '2025-02-10') + INTERVAL '1 month - 1 day')::date;
-- 2025-02-28
```

Logikanya: awal bulan, tambah satu bulan (awal bulan berikutnya), kurangi satu hari.

### 6.7 AGE: menghitung masa kerja dan umur

**Konsep.** `AGE(tanggal_akhir, tanggal_awal)` menghasilkan INTERVAL dalam bentuk tahun, bulan, dan hari. Dengan satu argumen, `AGE(tanggal)` menghitung dari tanggal itu sampai hari ini.

**Permintaan:** masa kerja setiap karyawan per 1 Januari 2026, dan masa kerja dalam tahun penuh.

```sql
SELECT name,
       hired_at,
       AGE(DATE '2026-01-01', hired_at)                         AS masa_kerja,
       EXTRACT(YEAR FROM AGE(DATE '2026-01-01', hired_at))      AS tahun_penuh
FROM employees
ORDER BY hired_at;
```

| name | hired_at | masa_kerja | tahun_penuh |
| --- | --- | --- | --- |
| Citra | 2020-11-20 | 5 years 1 mon 11 days | 5 |
| Budi | 2021-07-15 | 4 years 5 mons 17 days | 4 |
| Andi | 2022-03-01 | 3 years 10 mons | 3 |
| Agus | 2022-09-05 | 3 years 3 mons 26 days | 3 |
| Ayu | 2023-01-10 | 2 years 11 mons 22 days | 2 |
| Dewi | 2024-02-01 | 1 year 11 mons | 1 |
| Eko | 2025-05-12 | 7 mons 20 days | 0 |
| Fajar | 2025-08-01 | 5 mons | 0 |

Kalau kamu menghitung sendiri dengan kalender, Citra tampak 12 hari: 20 Desember ke 1 Januari. PostgreSQL menulis 11, karena `AGE` menghitung sisa hari memakai panjang bulan tanggal **awal** (November, 30 hari). Selisih satu hari seperti ini wajar di sisa hari; tahun dan bulan penuhnya tetap sama.

Di pekerjaan nyata, ganti `DATE '2026-01-01'` dengan `CURRENT_DATE`, atau cukup tulis `AGE(hired_at)`.

**Menggabungkan dengan CASE: kategori masa kerja.**

```sql
SELECT name,
       CASE
         WHEN EXTRACT(YEAR FROM AGE(DATE '2026-01-01', hired_at)) >= 3 THEN 'Senior'
         WHEN EXTRACT(YEAR FROM AGE(DATE '2026-01-01', hired_at)) >= 1 THEN 'Menengah'
         ELSE 'Baru'
       END AS level_masa_kerja
FROM employees
ORDER BY hired_at;
-- Citra, Budi, Andi, Agus: Senior; Ayu, Dewi: Menengah; Eko, Fajar: Baru
```

⚠️ Jangan menghitung umur atau masa kerja dengan `(tanggal_akhir - tanggal_awal) / 365`. Tahun kabisat membuat hasilnya meleset di sekitar tanggal ulang tahun. `AGE` sudah menghitung kalender dengan benar.

### 6.8 Contoh terpadu: akhir pekan vs hari kerja

**Permintaan:** bandingkan total penjualan di akhir pekan dan hari kerja.

```sql
SELECT CASE
         WHEN EXTRACT(DOW FROM order_date) IN (0, 6) THEN 'Akhir pekan'
         ELSE 'Hari kerja'
       END AS jenis_hari,
       COUNT(*)    AS jumlah,
       SUM(amount) AS total
FROM orders
GROUP BY 1
ORDER BY total DESC;
```

| jenis_hari | jumlah | total |
| --- | --- | --- |
| Akhir pekan | 3 | 1400 |
| Hari kerja | 3 | 800 |

Akhir pekan: 101 (Minggu, 500), 103 (Minggu, 700), 105 (Sabtu, 200). Hari kerja: 102 (Senin, 300), 104 (Senin, 400), 106 (Rabu, 100). Contoh ini menggabungkan EXTRACT, CASE, dan GROUP BY dalam satu query, pola yang sangat umum di laporan bisnis.

### 6.9 Zona waktu: penting untuk Indonesia

Supabase (dan banyak server) menyimpan dan menampilkan waktu dalam **UTC** secara bawaan. Indonesia bagian barat (WIB) adalah **UTC+7**.

Masalah yang sering muncul: transaksi pukul **05:00 WIB tanggal 1 Maret** tersimpan sebagai **22:00 UTC tanggal 28 Februari**. Laporan harian yang memakai tanggal UTC akan memasukkan transaksi itu ke **Februari**.

```sql
-- Mengubah ke waktu Jakarta sebelum diambil tanggalnya
SELECT (created_at AT TIME ZONE 'Asia/Jakarta')::date AS tanggal_wib
FROM transaksi;
```

Aturan praktis:

- Simpan waktu sebagai `TIMESTAMPTZ`, bukan `TIMESTAMP`, supaya informasi zona waktu tidak hilang.
- Ubah ke zona waktu bisnis (`AT TIME ZONE 'Asia/Jakarta'`) **sebelum** memotong ke tanggal atau bulan untuk laporan.

Urusan zona waktu sering terlupa saat belajar, tetapi sering muncul di pekerjaan nyata, terutama di tim backend. Dengan latar belakang Supabase, kamu akan sering berhadapan dengannya.

🔍 **Di balik layar: satu momen, dua tanggal**
Bayangkan sebuah transaksi tersimpan sebagai `2025-01-05 23:30:00+00` (UTC). Di Jakarta, momen itu adalah keesokan paginya:

```sql
SELECT TIMESTAMPTZ '2025-01-05 23:30:00+00' AT TIME ZONE 'Asia/Jakarta';
-- 2025-01-06 06:30:00
```

Kalau laporan harian memotong tanggal dalam UTC, transaksi ini masuk ke 5 Januari. Kalau dipotong dalam WIB, masuk ke 6 Januari. Server Supabase umumnya berjalan dalam UTC, jadi tanpa `AT TIME ZONE`, laporan harianmu diam-diam memakai kalender London, bukan Jakarta. Satu hal lagi: `NOW()` mengembalikan waktu **saat transaksi dimulai**, bukan saat baris itu diproses. Semua baris dalam satu query mendapat waktu yang sama persis.

> 📌 **Wajib ingat (Bab 6)**
> ```sql
> CURRENT_DATE, NOW()
> EXTRACT(YEAR FROM tgl), EXTRACT(MONTH FROM tgl), EXTRACT(DOW FROM tgl)
> DATE_TRUNC('month', tgl)                  -- laporan per bulan
> TO_CHAR(tgl, 'YYYY-MM'), TO_CHAR(tgl, 'DD/MM/YYYY')
> tgl2 - tgl1                               -- selisih hari (DATE)
> tgl + INTERVAL '1 month', CURRENT_DATE - INTERVAL '7 days'
> AGE(akhir, awal), EXTRACT(YEAR FROM AGE(akhir, awal))
> created_at AT TIME ZONE 'Asia/Jakarta'
> ```
> - **DOW: Minggu = 0**, Sabtu = 6. ISODOW: Senin = 1, Minggu = 7.
> - Laporan per bulan lintas tahun: **DATE_TRUNC**, bukan EXTRACT(MONTH).
> - `TO_CHAR(..., 'Day')` berisi spasi tambahan: pakai **`FMDay`**.
> - Umur/masa kerja: **AGE**, bukan `/ 365`.
> - Ubah ke **zona waktu bisnis** sebelum memotong ke tanggal.

## Bab 7: Strategi mengolah data

### 7.1 Urutan kerja yang aman

Saat menghadapi data mentah, kerjakan dalam urutan ini. Urutan ini mencegah sebagian besar kesalahan.

| Langkah | Tujuan | Alat |
| --- | --- | --- |
| 1. **Periksa** | lihat seberapa berantakan datanya | `SELECT ... LIMIT 20`, `LENGTH(s) <> LENGTH(TRIM(s))`, `COUNT(*) - COUNT(kolom)` |
| 2. **Bersihkan** | spasi, huruf, format, teks kosong | `TRIM`, `LOWER`, `REGEXP_REPLACE`, `NULLIF(TRIM(s), '')` |
| 3. **Konversi** | tipe data yang benar | `CAST`, `TO_DATE` |
| 4. **Kategorikan** | beri label | `CASE WHEN` (NULL di WHEN pertama) |
| 5. **Hitung** | agregat, pembagian aman | `GROUP BY`, `NULLIF(penyebut, 0)` |
| 6. **Format** | tampilan akhir | `ROUND`, `TO_CHAR` |

Langkah 2 dan 3 paling rapi ditulis sebagai CTE "bersih", lalu langkah 4-6 di query utama:

```sql
WITH bersih AS (
  SELECT id,
         INITCAP(TRIM(full_name))                         AS nama,
         NULLIF(LOWER(TRIM(email)), '')                   AS email,
         REGEXP_REPLACE(phone, '[^0-9]', '', 'g')         AS hp
  FROM contacts
)
SELECT nama,
       COALESCE(email, '(tanpa email)')                   AS email,
       CASE WHEN hp LIKE '62%' THEN '0' || SUBSTRING(hp FROM 3) ELSE hp END AS hp
FROM bersih
ORDER BY id;
```

| nama | email | hp |
| --- | --- | --- |
| Andi Pratama | andi@mail.com | 081234567890 |
| Budi Santoso | budi@mail.com | 081311112222 |
| Citra | (tanpa email) | 081299998888 |
| Dewi Lestari | dewi.lestari@kantor.co.id | NULL |

### 7.2 Kamus kata permintaan ke fungsi

| Kata di permintaan | Alat |
| --- | --- |
| "kategorikan", "beri label", "jika ... maka ..." | `CASE WHEN` |
| "urutkan dengan urutan khusus/prioritas" | `ORDER BY CASE ... END` |
| "jika kosong tampilkan ...", "anggap 0" | `COALESCE` |
| "hindari pembagian dengan nol", "rasio", "rata-rata per ..." | `/ NULLIF(x, 0)` |
| "rapikan nama", "hapus spasi" | `TRIM`, `INITCAP` |
| "tidak peduli huruf besar/kecil" | `LOWER(...)` di kedua sisi |
| "ambil domain", "ambil kata pertama" | `SPLIT_PART`, `POSITION` + `SUBSTRING` |
| "hanya angka", "seragamkan nomor" | `REGEXP_REPLACE(s, '[^0-9]', '', 'g')` |
| "bulatkan", "2 desimal" | `ROUND(x, 2)` |
| "dibulatkan ke atas", "berapa halaman/kotak" | `CEIL` |
| "tahun penuh", "umur" | `EXTRACT(YEAR FROM AGE(...))` |
| "per bulan", "tren bulanan" | `DATE_TRUNC('month', ...)` |
| "bulan/tahun/kuartal ke-", "hari apa" | `EXTRACT(...)` |
| "akhir pekan" | `EXTRACT(DOW ...) IN (0, 6)` |
| "berapa hari antara" | `tgl2 - tgl1` |
| "7/30 hari terakhir" | `>= CURRENT_DATE - INTERVAL '7 days'` |
| "format tanggal DD/MM/YYYY" | `TO_CHAR(tgl, 'DD/MM/YYYY')` |

## Bab 8: Ringkasan satu halaman

### Inti yang wajib keluar dari kepala

```sql
-- CASE
CASE WHEN x IS NULL THEN 'Kosong' WHEN x >= 8000 THEN 'Tinggi' ELSE 'Lain' END

-- NULL
COALESCE(x, 0)          x / NULLIF(y, 0)

-- Teks
TRIM(s)  LOWER(s)  UPPER(s)  LENGTH(s)  REPLACE(s, a, b)
SUBSTRING(s FROM 1 FOR 3)  POSITION('@' IN s)  CONCAT(a, b)

-- Angka
ROUND(x, 2)  CEIL(x)  FLOOR(x)

-- Konversi
CAST(x AS INTEGER)   x::date

-- Tanggal
EXTRACT(YEAR FROM d)  DATE_TRUNC('month', d)  TO_CHAR(d, 'YYYY-MM')
d2 - d1  d + INTERVAL '1 month'  AGE(d2, d1)
```

### Dua belas aturan emas Section 6

1. CASE berhenti di **WHEN pertama yang TRUE**: urutan menentukan hasil.
2. **NULL jatuh ke ELSE**: tulis `WHEN kolom IS NULL` paling atas.
3. Semua THEN/ELSE, dan semua argumen COALESCE, **tipe sejenis**.
4. Simple CASE dan `= NULL` **tidak bisa mencocokkan NULL**.
5. **Pembagian dengan kolom yang bisa 0: `NULLIF(penyebut, 0)`.**
6. Hampir semua fungsi: **masukan NULL → hasil NULL**. `||` dengan NULL = NULL; `CONCAT` mengabaikan NULL.
7. Posisi karakter dimulai dari **1**.
8. **Bersihkan dulu, baru bandingkan atau kelompokkan** (`LOWER(TRIM(...))`).
9. Bagi dengan desimal (`3.0`) sebelum ROUND/CEIL/FLOOR.
10. Satu baris gagal dikonversi → **seluruh query error**; angka sebagai teks diurutkan seperti abjad.
11. **DOW: Minggu = 0**. Laporan bulanan lintas tahun: **DATE_TRUNC**. Umur: **AGE**.
12. Format (`TO_CHAR`) hanya untuk **tampilan akhir**; ubah ke **zona waktu bisnis** sebelum memotong tanggal.

### Perbandingan antar database

| Kebutuhan | PostgreSQL | MySQL | SQL Server |
| --- | --- | --- | --- |
| Panjang teks | `LENGTH` | `CHAR_LENGTH` (`LENGTH` = byte) | `LEN` |
| Huruf awal kapital | `INITCAP` | tidak ada | tidak ada |
| Potongan teks | `SUBSTRING(s FROM a FOR n)` | `SUBSTRING(s, a, n)` | `SUBSTRING(s, a, n)` |
| Posisi | `POSITION(x IN s)` | `LOCATE(x, s)` / `POSITION` | `CHARINDEX(x, s)` |
| Pecah teks | `SPLIT_PART` | `SUBSTRING_INDEX` | `STRING_SPLIT` / manual |
| Regex ganti | `REGEXP_REPLACE` | `REGEXP_REPLACE` (8.0+) | terbatas |
| Konversi | `CAST`, `::` | `CAST`, `CONVERT` | `CAST`, `CONVERT`, `TRY_CAST` |
| Hari ini | `CURRENT_DATE` | `CURDATE()` | `CAST(GETDATE() AS DATE)` |
| Waktu sekarang | `NOW()` | `NOW()` | `GETDATE()` / `SYSDATETIME()` |
| Bagian tanggal | `EXTRACT(YEAR FROM d)` | `YEAR(d)`, `EXTRACT` | `YEAR(d)`, `DATEPART(year, d)` |
| Potong ke awal bulan | `DATE_TRUNC('month', d)` | `DATE_FORMAT(d, '%Y-%m-01')` | `DATETRUNC(month, d)` (2022+) |
| Format tanggal | `TO_CHAR(d, 'YYYY-MM')` | `DATE_FORMAT(d, '%Y-%m')` | `FORMAT(d, 'yyyy-MM')` |
| Selisih hari | `d2 - d1` | `DATEDIFF(d2, d1)` | `DATEDIFF(day, d1, d2)` |
| Tambah interval | `d + INTERVAL '1 month'` | `d + INTERVAL 1 MONTH` | `DATEADD(month, 1, d)` |

Perhatikan urutan argumen `DATEDIFF` yang **terbalik** antara MySQL (`akhir, awal`) dan SQL Server (`satuan, awal, akhir`). Ini jebakan klasik saat berpindah database.

## Bab 9: Latihan ketelitian

Fungsi dan CASE punya jebakan yang licin: **hasilnya selalu terlihat rapi**. Kategori terisi semua, nomor telepon terlihat seragam, laporan bulanan tersusun manis. Padahal di dalamnya bisa ada karyawan tanpa gaji yang masuk kategori "Rendah", atau nomor telepon yang kehilangan kode negaranya. Latihan ini melatihmu memeriksa hasil olahan, bukan hanya hasil hitungan.

Untuk setiap tugas, lakukan tiga hal:

1. Tulis query-nya dan jalankan di Supabase.
2. Periksa hasilnya dengan lima pertanyaan ketelitian, lalu catat keanehan yang kamu temukan.
3. Tulis satu pertanyaan atau catatan untuk peminta.

**Lima pertanyaan ketelitian:** ada NULL? ada nilai kembar? permintaannya bisa dibaca dua cara? ada yang seharusnya muncul tapi tidak muncul? jumlah barisnya masuk akal?

Untuk Section 6, tambahkan satu kebiasaan: **tampilkan nilai asli di samping nilai olahan.** Saat merapikan nama, tampilkan `full_name` dan hasil rapinya berdampingan. Saat membuat kategori, tampilkan gajinya juga. Kesalahan olahan hampir selalu terlihat begitu kamu membandingkan keduanya.

### 9.1 Permintaan kerja

**Tugas 1. Pesan dari Pak Dodi (Keuangan)**
> "Tolong kategorikan gaji karyawan: Tinggi kalau 8.000 ke atas, Menengah kalau 6.000 sampai di bawah 8.000, sisanya Rendah."

**Tugas 2. Pesan lanjutan dari Pak Dodi**
> "Sekalian, ada berapa orang di setiap kategori?"

**Tugas 3. Pesan dari Mbak Sinta (tim fasilitas)**
> "Bonus akhir tahun: 10% gaji untuk karyawan Jakarta, 5% untuk kota lain. Tolong hitung nominal bonus tiap orang."

**Tugas 4. Pesan dari Pak Dodi**
> "Berapa rata-rata nilai per pesanan untuk setiap karyawan? Total penjualan dibagi jumlah pesanannya."

**Tugas 5. Pesan dari Bu Rina (HR)**
> "Nama di tabel `contacts` berantakan. Tolong rapikan."

**Tugas 6. Pesan dari tim aplikasi**
> "Kami butuh domain email setiap kontak, huruf kecil semua."

**Tugas 7. Pesan dari Mas Yoga (tim komunikasi)**
> "Mau kirim pesan massal. Tolong seragamkan nomor HP kontak: angka saja, diawali 0."

**Tugas 8. Pesan dari Pak Dodi**
> "Saya butuh total penjualan per bulan."

**Tugas 9. Pesan dari Bu Rina**
> "Berapa masa kerja setiap karyawan dalam tahun penuh, per 1 Januari 2026?"

**Tugas 10. Pesan dari Pak Dodi**
> "Bandingkan total penjualan di akhir pekan dan di hari kerja."

### 9.2 Periksa query rekanmu

**Tugas 11.** Rekanmu membuat kategori gaji, tapi tidak ada satu pun karyawan yang masuk kategori Tinggi. Kenapa?

```sql
SELECT name, salary,
       CASE
         WHEN salary >= 6000 THEN 'Menengah'
         WHEN salary >= 8000 THEN 'Tinggi'
         ELSE 'Rendah'
       END AS kategori
FROM employees;
```

**Tugas 12.** Rekanmu ingin mengubah nomor telepon menjadi angka. Query ini langsung error tanpa menampilkan satu baris pun. Kenapa?

```sql
SELECT CAST(phone AS BIGINT) FROM contacts;
```

**Tugas 13.** Rekanmu membuat laporan penjualan per bulan seperti ini. Hasilnya benar untuk data sekarang. Kapan query ini akan memberi hasil yang salah?

```sql
SELECT EXTRACT(MONTH FROM order_date) AS bulan, SUM(amount)
FROM orders
GROUP BY EXTRACT(MONTH FROM order_date);
```

**Tugas 14.** Rekanmu membuat label kontak. Satu baris tampil kosong. Kenapa?

```sql
SELECT full_name || ' - ' || email AS label
FROM contacts;
```

### 9.3 Pembahasan

**Tugas 1**

Versi yang langsung terpikir:

```sql
SELECT name, salary,
       CASE
         WHEN salary >= 8000 THEN 'Tinggi'
         WHEN salary >= 6000 THEN 'Menengah'
         ELSE 'Rendah'
       END AS kategori
FROM employees;
```

🔎 Lihat baris Fajar: kategorinya **Rendah**, padahal gajinya belum tercatat. Kondisi `salary >= 8000` dan `salary >= 6000` sama-sama tidak TRUE untuk NULL, sehingga Fajar jatuh ke `ELSE`. Kalau laporan ini dipakai untuk penyesuaian gaji, Fajar bisa dianggap bergaji rendah. Tangani NULL lebih dulu:

```sql
SELECT name, salary,
       CASE
         WHEN salary IS NULL THEN 'Belum tercatat'
         WHEN salary >= 8000 THEN 'Tinggi'
         WHEN salary >= 6000 THEN 'Menengah'
         ELSE 'Rendah'
       END AS kategori
FROM employees;
```

💬 "Pak, satu karyawan, Fajar, belum tercatat gajinya. Saya beri kategori tersendiri supaya tidak tercampur ke Rendah."

**Tugas 2**

```sql
SELECT kategori, COUNT(*) AS jumlah
FROM (
  SELECT CASE
           WHEN salary IS NULL THEN 'Belum tercatat'
           WHEN salary >= 8000 THEN 'Tinggi'
           WHEN salary >= 6000 THEN 'Menengah'
           ELSE 'Rendah'
         END AS kategori
  FROM employees
) AS t
GROUP BY kategori
ORDER BY kategori;
```

| kategori | jumlah |
| --- | --- |
| Belum tercatat | 1 |
| Menengah | 3 |
| Rendah | 2 |
| Tinggi | 2 |

🔎 Jumlahnya 1 + 3 + 2 + 2 = 8, cocok dengan total karyawan. Kalau kamu memakai versi pertama Tugas 1, Rendah berisi 3 orang, dan tidak ada yang tahu salah satunya sebenarnya belum punya data. Perhatikan juga urutannya: abjad, bukan urutan logis. Kalau Pak Dodi ingin Tinggi di atas, urutkan dengan CASE di ORDER BY (Bab 1.7).

**Tugas 3**

```sql
SELECT name, city, salary,
       salary * CASE WHEN city = 'Jakarta' THEN 0.10 ELSE 0.05 END AS bonus
FROM employees
ORDER BY id;
```

Hasilnya: Andi 600, Budi 450, Ayu 750, Citra 250, Agus 425, Dewi 750, Eko 225, Fajar NULL.

🔎 Ada dua hal. Pertama, **bonus Fajar NULL**, karena NULL dikali apa pun tetap NULL. Jangan diganti 0 diam-diam, karena Fajar berhak atas bonus yang belum bisa dihitung. Kedua, perhatikan Budi: gajinya tertinggi (9.000), tapi bonusnya lebih kecil dari Andi yang bergaji 6.000, hanya karena ia di Bandung. Itu memang aturannya, tapi efek seperti ini layak disampaikan, karena peminta mungkin tidak menyadarinya.

💬 "Mbak, bonus Fajar belum bisa dihitung karena gajinya belum tercatat. Satu catatan: dengan aturan ini, Budi yang gajinya tertinggi mendapat bonus lebih kecil dari beberapa karyawan Jakarta."

**Tugas 4**

```sql
SELECT e.name,
       COUNT(o.id) AS jumlah_pesanan,
       ROUND(SUM(o.amount) / NULLIF(COUNT(o.id), 0), 2) AS rata_per_pesanan
FROM employees e
LEFT JOIN orders o ON o.employee_id = e.id
GROUP BY e.id, e.name
ORDER BY e.id;
```

Hasilnya: Andi 333,33, Ayu 700, Agus 400, dan lima karyawan lain NULL.

🔎 Kalau kamu menulis `COALESCE(SUM(o.amount), 0) / COUNT(o.id)` supaya rapi, query-nya **error division by zero**, karena lima karyawan punya 0 pesanan dan 0 ÷ 0 tidak terdefinisi. `NULLIF(COUNT(o.id), 0)` mengubah nol menjadi NULL sehingga hasilnya NULL, bukan error. Untuk karyawan tanpa pesanan, NULL adalah jawaban yang jujur: rata-ratanya memang tidak ada, bukan nol.

💬 "Pak, lima karyawan belum pernah menangani pesanan, jadi rata-ratanya saya biarkan kosong, bukan 0."

**Tugas 5**

```sql
SELECT id, full_name AS asli, INITCAP(TRIM(full_name)) AS rapi
FROM contacts
ORDER BY id;
```

| id | asli | rapi |
| --- | --- | --- |
| 1 | `  andi pratama ` | Andi Pratama |
| 2 | `BUDI santoso` | Budi Santoso |
| 3 | `Citra` | Citra |
| 4 | `dewi lestari` | Dewi Lestari |

🔎 Hasilnya bagus untuk data ini, tapi `INITCAP` punya kelemahan di nama sungguhan. Nama seperti "MacDonald" menjadi "Macdonald", "bin" dalam "Ahmad bin Hasan" menjadi "Bin", dan gelar seperti "S.Kom" bisa berubah aneh. `TRIM` juga hanya membuang spasi di awal dan akhir. Spasi ganda di tengah ("andi  pratama") tetap ada; untuk itu butuh `REGEXP_REPLACE(..., '\s+', ' ', 'g')`. Dan ingat: ini hanya menampilkan versi rapi. Data aslinya tidak berubah sampai kamu menjalankan UPDATE ([Section 8](/learn/sql/modifying-data)).

💬 "Bu, ini versi rapinya. Untuk nama dengan gelar atau penulisan khusus, sebaiknya dicek manual dulu sebelum disimpan permanen."

**Tugas 6**

```sql
SELECT id, email AS asli, SPLIT_PART(LOWER(TRIM(email)), '@', 2) AS domain
FROM contacts
ORDER BY id;
```

Hasilnya: mail.com, mail.com, NULL, kantor.co.id.

🔎 Ada dua hal. Pertama, `TRIM` di sini penting. Email Budi diawali spasi, dan tanpa `TRIM` email itu tetap terlihat benar di layar tapi gagal dipakai untuk mengirim. Kedua, **Citra tidak punya email** sama sekali. Tim aplikasi perlu tahu bahwa satu kontak tidak bisa dihubungi lewat email.

💬 "Satu kontak, Citra, belum punya email. Email Budi juga tersimpan dengan spasi di depan, sebaiknya dirapikan di data aslinya."

**Tugas 7**

```sql
SELECT id, phone AS asli,
       REGEXP_REPLACE(REGEXP_REPLACE(phone, '[^0-9]', '', 'g'), '^62', '0') AS rapi
FROM contacts
ORDER BY id;
```

| id | asli | rapi |
| --- | --- | --- |
| 1 | 0812-3456-7890 | 081234567890 |
| 2 | +62 813-1111-2222 | 081311112222 |
| 3 | 081299998888 | 081299998888 |
| 4 | NULL | NULL |

🔎 Ada tiga hal. Pertama, langkah kedua (`'^62'` menjadi `'0'`) mudah terlupa. Tanpanya, nomor Budi menjadi `6281311112222`, yang tidak diawali 0. Kedua, aturan "62 di depan berarti kode negara" hanya aman untuk nomor Indonesia. Nomor luar negeri, atau nomor lokal yang kebetulan diawali 62, akan ikut berubah. Ketiga, **Dewi tidak punya nomor HP**, jadi pesan massal tidak akan sampai kepadanya.

💬 "Mas, tiga nomor sudah seragam. Dewi belum punya nomor HP. Apakah semua kontak kita nomor Indonesia?"

**Tugas 8**

```sql
SELECT DATE_TRUNC('month', order_date)::date AS bulan, SUM(amount) AS total
FROM orders
GROUP BY DATE_TRUNC('month', order_date)
ORDER BY bulan;
```

| bulan | total |
| --- | --- |
| 2025-01-01 | 800 |
| 2025-02-01 | 1100 |
| 2025-03-01 | 300 |

🔎 Jumlahnya 2.200, termasuk pesanan 106 yang karyawannya tidak terdaftar ([Section 4](/learn/sql/join)). Kalau Pak Dodi membandingkannya dengan laporan per karyawan atau per departemen (2.100), angkanya tidak akan cocok, dan ia perlu tahu alasannya. Bulan tanpa penjualan juga tidak akan muncul sama sekali, sama seperti tahun yang hilang di [Section 3](/learn/sql/group-by).

💬 "Pak, total tiga bulan ini 2.200, termasuk satu pesanan 100 yang karyawannya tidak terdaftar. Laporan per karyawan menunjukkan 2.100 karena pesanan itu tidak bisa dikaitkan ke siapa pun."

**Tugas 9**

```sql
SELECT name, hired_at,
       AGE(DATE '2026-01-01', hired_at) AS masa_kerja,
       EXTRACT(YEAR FROM AGE(DATE '2026-01-01', hired_at)) AS tahun_penuh
FROM employees
ORDER BY hired_at;
```

Hasilnya: Citra 5, Budi 4, Andi 3, Agus 3, Ayu 2, Dewi 1, Eko 0, Fajar 0.

🔎 Ada dua hal. Pertama, **"tahun penuh" membuang sisa bulan**. Ayu sudah bekerja 2 tahun 11 bulan 22 hari, tapi tercatat 2. Dewi 1 tahun 11 bulan, tercatat 1. Kalau tahun penuh dipakai untuk hak cuti atau tunjangan, beberapa hari bisa menentukan. Kedua, Eko dan Fajar tercatat 0 tahun, yang bisa disalahartikan sebagai "baru masuk hari ini".

💬 "Bu, ini masa kerja dalam tahun penuh. Ayu dan Dewi hampir genap setahun berikutnya. Apakah perhitungannya dibulatkan ke bawah, atau perlu ditampilkan bulannya juga?"

**Tugas 10**

```sql
SELECT CASE
         WHEN EXTRACT(ISODOW FROM order_date) IN (6, 7) THEN 'Akhir pekan'
         ELSE 'Hari kerja'
       END AS jenis_hari,
       COUNT(*)    AS jumlah_pesanan,
       SUM(amount) AS total
FROM orders
GROUP BY 1;
```

| jenis_hari | jumlah_pesanan | total |
| --- | --- | --- |
| Akhir pekan | 3 | 1400 |
| Hari kerja | 3 | 800 |

🔎 Ada dua hal. Pertama, cara penomoran hari. `DOW` memberi Minggu = 0 dan Sabtu = 6, sedangkan `ISODOW` memberi Senin = 1 dan Minggu = 7. Kalau kamu memakai `DOW IN (6, 7)`, hari Minggu tidak terhitung sebagai akhir pekan, dan pesanan 101 serta 103 masuk ke hari kerja. Kedua, kolom kita bertipe `DATE`. Kalau kolomnya timestamp yang tersimpan dalam UTC, transaksi Senin pagi WIB bisa tercatat sebagai Minggu malam UTC. Ubah dulu ke zona waktu bisnis sebelum menentukan harinya.

💬 "Pak, jumlah pesanannya sama, tiga dan tiga, tapi total akhir pekan hampir dua kali lipat. Hari libur nasional belum dihitung terpisah, apakah perlu?"

**Tugas 11**

CASE berhenti di kondisi pertama yang TRUE. Siapa pun yang gajinya 8.000 ke atas juga memenuhi `salary >= 6000`, sehingga langsung menjadi Menengah dan tidak pernah sampai ke kondisi Tinggi. Budi dan Agus tercatat Menengah. Tulis kondisi yang paling sempit lebih dulu: `>= 8000` sebelum `>= 6000`.

**Tugas 12**

Nomor `0812-3456-7890` mengandung tanda hubung, sehingga tidak bisa diubah menjadi angka. Satu baris yang gagal membuat **seluruh** query berhenti dengan error *invalid input syntax for type bigint*. Bersihkan dulu dengan `REGEXP_REPLACE`. Satu catatan lagi: nomor telepon sebaiknya tetap disimpan sebagai teks, karena angka 0 di depan akan hilang kalau diubah menjadi bilangan. `081234567890` sebagai angka menjadi `81234567890`.

**Tugas 13**

`EXTRACT(MONTH ...)` hanya mengambil nomor bulan, tanpa tahun. Begitu ada pesanan Januari 2026, pesanan itu akan dijumlahkan bersama Januari 2025 dalam satu baris "1". Pakai `DATE_TRUNC('month', order_date)`, yang menyimpan tahun dan bulan sekaligus.

**Tugas 14**

Citra tidak punya email. Di PostgreSQL, `||` dengan NULL menghasilkan NULL, sehingga seluruh labelnya hilang. Hasilnya juga masih membawa spasi dan huruf yang berantakan. Perbaikannya:

```sql
SELECT CONCAT_WS(' - ', INITCAP(TRIM(full_name)), LOWER(TRIM(email))) AS label
FROM contacts;
-- Citra tetap tampil, tanpa bagian email
```

`CONCAT_WS` menggabungkan dengan pemisah dan melewati bagian yang NULL.

### 9.4 Menilai dirimu sendiri

| Yang dihitung | Cara menghitung |
| --- | --- |
| **Query benar** | Berapa tugas yang query-nya menghasilkan data yang tepat (dari 14) |
| **Keanehan ditemukan sendiri** | Berapa keanehan di Tugas 1-10 yang kamu catat **sebelum** membaca pembahasan |

Perhatian khusus untuk Tugas 1, 4, 7, dan 10. Keempatnya menghasilkan keluaran yang tampak rapi tapi menyembunyikan masalah: NULL yang jatuh ke ELSE, pembagian dengan nol, kode negara yang hilang, dan penomoran hari yang berbeda.

| Hasil | Langkah berikutnya |
| --- | --- |
| Query hampir semua benar, keanehan banyak ditemukan | Siap lanjut ke [Section 7](/learn/sql/window-functions) |
| Query benar, keanehan sedikit ditemukan | Ulangi latihan besok, dan tampilkan nilai asli di samping setiap nilai olahan |
| Query banyak yang salah | Baca ulang Bab 1, 2, dan 6, lalu coba lagi |

## Bab 10: Jelaskan dengan kata-katamu

Bayangkan rekan baru di timmu bertanya hal-hal berikut. Jawab dengan suara, satu sampai tiga kalimat, tanpa melihat catatan. Setelah itu, bandingkan dengan contoh jawaban.

| Pertanyaan rekan baru | Contoh jawaban |
| --- | --- |
| "CASE WHEN itu apa?" | Logika kondisi seperti if-else di SQL. Kondisinya diperiksa dari atas, dan yang dipakai adalah kondisi pertama yang TRUE. |
| "Kalau nggak ada WHEN yang cocok dan nggak ada ELSE?" | Hasilnya NULL. |
| "CASE itu gimana sama NULL?" | Kondisi dengan NULL tidak pernah TRUE, jadi NULL jatuh ke ELSE. Tangani dengan `WHEN kolom IS NULL` di urutan paling atas. |
| "CASE bisa dipakai di mana aja?" | Di SELECT, ORDER BY untuk urutan khusus, GROUP BY untuk kategori, di dalam agregat untuk hitungan bersyarat, bahkan di WHERE dan UPDATE. |
| "COALESCE sama NULLIF bedanya apa?" | COALESCE mengambil nilai pertama yang tidak NULL. NULLIF mengubah nilai tertentu menjadi NULL, misalnya untuk mencegah pembagian dengan nol. |
| "Gimana biar nggak error division by zero?" | Bagi dengan `NULLIF(penyebut, 0)`, sehingga pembagian dengan nol menghasilkan NULL, bukan error. |
| "`\|\|` sama CONCAT bedanya apa?" | Di PostgreSQL, `\|\|` menghasilkan NULL kalau salah satu bagian NULL. CONCAT mengabaikan NULL. |
| "Gimana bersihin data teks?" | TRIM untuk spasi, LOWER atau INITCAP untuk huruf, REPLACE atau REGEXP_REPLACE untuk karakter yang tidak diinginkan, NULLIF untuk teks kosong. Selalu tampilkan nilai aslinya di samping untuk dibandingkan. |
| "ROUND, CEIL, FLOOR bedanya apa?" | ROUND ke nilai terdekat, CEIL selalu ke atas, FLOOR selalu ke bawah. Hati-hati, ROUND pada tipe float bisa berbeda dari NUMERIC untuk angka tepat di tengah. |
| "CAST sama `::` bedanya apa?" | Fungsinya sama. CAST adalah standar SQL, `::` singkatan khusus PostgreSQL. |
| "Laporan per bulan pakai apa?" | `DATE_TRUNC('month', tanggal)`, bukan `EXTRACT(MONTH)`, supaya bulan yang sama di tahun berbeda tidak tergabung. |
| "Hitung umur atau masa kerja gimana?" | `AGE(tanggal_akhir, tanggal_awal)`, lalu ambil tahunnya dengan EXTRACT. Jangan membagi selisih hari dengan 365 karena ada tahun kabisat. |
| "Kenapa zona waktu penting?" | Server sering memakai UTC. Transaksi pagi WIB bisa tercatat di tanggal sebelumnya dalam UTC, jadi waktu harus diubah ke zona bisnis sebelum dipotong per tanggal. |

## Penutup

Dengan Section 6, kamu bukan hanya bisa mengambil data, tetapi juga **membentuknya** menjadi informasi yang siap dibaca: berkategori, bersih, terbulatkan dengan benar, dan terformat. Ini keterampilan yang dipakai setiap hari dalam pekerjaan data maupun backend.

**Checklist sebelum lanjut.** Pastikan kamu bisa melakukan semua ini **tanpa melihat catatan**:

- [ ] Menulis CASE dengan urutan WHEN yang benar dan menangani NULL di paling atas.
- [ ] Memakai CASE di ORDER BY, GROUP BY, dan di dalam SUM.
- [ ] Menjelaskan beda COALESCE dan NULLIF, dan mencegah division by zero.
- [ ] Membersihkan nama dan email dengan TRIM, LOWER, INITCAP.
- [ ] Mengambil domain email dan menyeragamkan nomor HP.
- [ ] Memilih ROUND, CEIL, atau FLOOR sesuai situasi.
- [ ] Mengubah tipe dengan CAST dan `::`, dan tahu risikonya.
- [ ] Membuat laporan per bulan dengan DATE_TRUNC.
- [ ] Menghitung masa kerja dengan AGE dan membuat kategorinya.
- [ ] Menjelaskan kenapa zona waktu penting untuk laporan harian.

**Rutinitas harian (15 menit):** tulis ulang kotak "Inti yang wajib keluar dari kepala" di Bab 8, lalu kerjakan ulang Tugas 1, 4, 7, dan 10 tanpa melihat pembahasan.

**Berikutnya, [Section 7](/learn/sql/window-functions): window function.** Di beberapa section terakhir, kamu terus bertemu permintaan yang "hampir bisa": tiga gaji tertinggi **per departemen** (bukan hanya satu), selisih penjualan **dengan bulan sebelumnya**, **running total**, dan persentase per kelompok terhadap total. Semua permintaan itu canggung dengan subquery, dan menjadi sangat mudah dengan window function: `ROW_NUMBER`, `RANK`, `DENSE_RANK`, `LAG`, `LEAD`, dan `SUM() OVER`. Window function adalah topik yang paling sering membedakan kandidat menengah dari kandidat junior di interview SQL.

### Catatan sumber

Fungsi PostgreSQL di halaman ini (CASE, COALESCE, NULLIF, GREATEST/LEAST, fungsi teks, angka, konversi, dan tanggal) mengikuti dokumentasi PostgreSQL bab Functions and Operators (S15) dan manual SELECT (S10) yang tercantum di daftar sumber halaman [Cheat Sheet](/learn/sql/cheatsheet). Hasil contoh dihitung dari data tabel contoh, termasuk hari dalam minggu untuk tanggal pesanan 2025 dan nilai AGE terhadap 1 Januari 2026. Fakta berikut berasal dari pengetahuan umum dan belum diverifikasi ulang ke manual masing-masing di sesi ini: perilaku pembulatan .5 untuk NUMERIC dan DOUBLE PRECISION, perilaku GREATEST/LEAST terhadap NULL di MySQL, `NOW()` sebagai waktu awal transaksi, penyesuaian akhir bulan pada penambahan INTERVAL, awal minggu Senin pada `DATE_TRUNC('week', ...)`, zona waktu bawaan Supabase, serta seluruh padanan MySQL dan SQL Server di tabel perbandingan Bab 8. Cek manual database yang kamu pakai bila ragu. Penjelasan "Di balik layar" (urutan pemeriksaan CASE, sifat strict pada NULL ÷ 0, pembulatan NUMERIC dan double precision, query yang batal karena satu baris gagal dikonversi, penyimpanan DATE/TIMESTAMP/TIMESTAMPTZ, dan konversi `AT TIME ZONE`) diverifikasi langsung di PostgreSQL 16 dan merujuk pada dokumentasi resmi PostgreSQL. Gaya penulisan mengikuti *Pedoman Gaya Penulisan Kursus SQL*.
