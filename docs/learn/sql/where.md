---
title: "Filtering with WHERE"
description: "Operator perbandingan, AND/OR/NOT, IN, BETWEEN, LIKE, dan NULL."
---

Di [Section 1](/learn/sql/select), setiap query-mu menampilkan **semua baris**. Di pekerjaan sungguhan, hampir tidak ada permintaan yang butuh semua baris. Yang diminta selalu spesifik: karyawan di Jakarta saja, transaksi bulan ini saja, pelanggan yang belum membayar saja. Section ini mengajarimu cara memilih baris yang tepat.

Kami juga akan terus mengajakmu ke **Di balik layar**. Kali ini kamu akan melihat sendiri bagaimana database menyaring baris satu per satu, lewat perintah kecil bernama `EXPLAIN`.

## Sebelum mulai

### Peta seri

Halaman ini adalah section 2 dari seri [Learn SQL](/learn/sql/). Daftar lengkapnya ada di halaman ringkasan seri.

### Yang akan kamu kuasai

Setelah section ini, kamu bisa:

1. Menyaring baris dengan `WHERE` dan operator perbandingan.
2. Menggabungkan beberapa syarat dengan `AND`, `OR`, `NOT`, dan tanda kurung dengan benar.
3. Memakai jalan pintas `IN`, `BETWEEN`, dan `LIKE`.
4. Menangani `NULL` dengan benar, termasuk jebakan yang paling sering membuat laporan diam-diam salah.
5. Menyaring tanggal dengan cara yang aman.

### Cara belajar dengan halaman ini

Alurnya sama dengan [Section 1](/learn/sql/select): kenapa penting, konsep, bentuk penulisan, contoh, 🔍 di balik layar, ⚠️ jebakan, dan 📌 wajib ingat. Setelah setiap bab, tutup halaman ini dan tulis ulang contohnya dari ingatan. Di akhir ada latihan ketelitian berbentuk permintaan kerja.

**Waktu yang dibutuhkan:** 90-120 menit membaca dan mencoba, ditambah 45 menit latihan. Section ini sedikit lebih panjang dari [Section 1](/learn/sql/select), karena bab tentang NULL sangat penting.

**Bekal yang dibutuhkan:** kamu sudah nyaman dengan `SELECT`, `FROM`, alias, `ORDER BY`, dan `LIMIT` dari [Section 1](/learn/sql/select).

### Data latihan kita

Kita tetap memakai data yang sama. Script untuk membuatnya ada di [Section 1](/learn/sql/select), Bab 5.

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

Ingat tiga keanehan yang sengaja kami taruh di data ini. Di Section 2, ketiganya benar-benar beraksi:

- **Eko** tidak punya departemen (`dept_id` NULL).
- **Fajar** tidak punya data gaji (`salary` NULL).
- **Ayu** dan **Dewi** bergaji sama, 7500.

## Bab 1: Memahami WHERE

### 1.1 Apa itu WHERE?

**Konsep.** `WHERE` adalah saringan baris. Ia memeriksa setiap baris satu per satu dan bertanya: "apakah baris ini memenuhi syarat?" Kalau jawabannya **benar (TRUE)**, baris lolos dan ikut ditampilkan. Kalau jawabannya **salah (FALSE)** atau **tidak diketahui (NULL)**, baris dibuang.

**Analogi saringan pasir.** Bayangkan kamu menuang ember berisi campuran pasir dan kerikil ke saringan. Pasir halus lolos ke bawah, kerikil tertahan. `WHERE` adalah saringannya, setiap baris adalah butiran, dan syarat yang kamu tulis menentukan ukuran lubang saringan.

Ingat bedanya dengan [Section 1](/learn/sql/select):

| Klausa | Memilih | Analogi Excel |
| --- | --- | --- |
| `SELECT` | **kolom** mana yang ditampilkan | menyembunyikan kolom |
| `WHERE` | **baris** mana yang ditampilkan | memakai fitur Filter |

**Syntax:**

```sql
SELECT kolom1, kolom2
FROM tabel
WHERE syarat;
```

**Contoh pertama:**

```sql
SELECT name, city
FROM employees
WHERE city = 'Jakarta';
```

Hasil:

| name | city |
| --- | --- |
| Andi | Jakarta |
| Ayu | Jakarta |
| Dewi | Jakarta |
| Fajar | Jakarta |

(Urutan bisa berbeda karena belum ada ORDER BY. Mulai sekarang, hasil contoh ditampilkan dalam urutan id bila tidak ada ORDER BY.)

Cara database "berpikir" saat menjalankan query ini:

| Baris | city | `city = 'Jakarta'`? | Lolos? |
| --- | --- | --- | --- |
| Andi | Jakarta | TRUE | Ya |
| Budi | Bandung | FALSE | Tidak |
| Ayu | Jakarta | TRUE | Ya |
| Citra | Surabaya | FALSE | Tidak |
| Agus | Bandung | FALSE | Tidak |
| Dewi | Jakarta | TRUE | Ya |
| Eko | Medan | FALSE | Tidak |
| Fajar | Jakarta | TRUE | Ya |

Biasakan membayangkan tabel seperti ini setiap kali menulis WHERE. Kebiasaan ini yang akan menyelamatkanmu dari jebakan NULL nanti.

🔍 **Di balik layar: WHERE menjadi "Filter" di rencana kerja**
Tabel yang baru kamu bayangkan itu bukan sekadar perumpamaan. Begitulah executor bekerja. Karena tabel kita tidak punya index di kolom `city`, planner memilih Sequential Scan: executor membaca setiap baris, menguji syaratmu, lalu meneruskan baris yang lolos dan membuang sisanya. Kamu bisa melihatnya sendiri dengan menambahkan `EXPLAIN ANALYZE` di depan query:

```sql
EXPLAIN ANALYZE
SELECT name, city FROM employees WHERE city = 'Jakarta';
```

```
Seq Scan on employees  (... rows=4 loops=1)
  Filter: (city = 'Jakarta'::text)
  Rows Removed by Filter: 4
```

Baris `Filter` adalah syarat WHERE-mu, dan `Rows Removed by Filter: 4` adalah empat karyawan yang tersaring keluar. Kamu belum perlu memahami semua angkanya; [Section 9](/learn/sql/indexes-explain) membahasnya. Untuk sekarang, cukup tahu bahwa WHERE benar-benar dijalankan baris demi baris.

### 1.2 Posisi WHERE dalam query

WHERE selalu ditulis **setelah FROM** dan **sebelum ORDER BY**.

```sql
SELECT name, salary
FROM employees
WHERE city = 'Jakarta'
ORDER BY salary DESC NULLS LAST
LIMIT 2;
```

Urutan eksekusinya (ingat Bab 8 di [Section 1](/learn/sql/select)):

> **FROM → WHERE → SELECT → DISTINCT → ORDER BY → LIMIT**

Artinya database **menyaring dulu**, baru menghitung kolom, mengurutkan, lalu memotong. Hasil query di atas adalah Ayu dan Dewi (7500), karena hanya 4 orang Jakarta yang tersisa setelah WHERE, lalu diurutkan, lalu diambil 2.

Dua konsekuensi penting dari urutan ini:

1. **Kolom di WHERE tidak harus ada di SELECT.** Query di atas memfilter `city` walaupun `city` tidak ditampilkan. Itu sah.
2. **Alias dari SELECT tidak bisa dipakai di WHERE**, karena WHERE dijalankan lebih dulu. Ini sudah dibahas di [Section 1](/learn/sql/select) dan akan muncul lagi di Bab 8.

🔍 **Di balik layar: menyaring lebih dulu berarti lebih sedikit kerja**
Urutan FROM → WHERE → ORDER BY bukan kebetulan. Planner selalu berusaha menyaring sedini mungkin, karena setiap baris yang dibuang di awal adalah baris yang tidak perlu dihitung, diurutkan, atau dikirim. Di query tadi, PostgreSQL hanya mengurutkan empat baris Jakarta, bukan delapan. Di tabel berisi jutaan transaksi, selisih ini bisa berarti detik melawan menit.

> 📌 **Wajib ingat (Bab 1)**
> ```sql
> SELECT kolom
> FROM tabel
> WHERE syarat
> ORDER BY kolom
> LIMIT n;
> ```
> - WHERE menyaring **baris**; SELECT memilih **kolom**.
> - Baris lolos **hanya jika syarat bernilai TRUE**. FALSE dan NULL dibuang.
> - WHERE dijalankan **sebelum** SELECT, jadi alias belum ada.

## Bab 2: Operator perbandingan

### 2.1 Daftar operator

**Konsep.** Operator perbandingan membandingkan dua nilai dan menghasilkan TRUE, FALSE, atau NULL. Ini bahan dasar hampir semua syarat WHERE.

| Operator | Arti | Contoh | Lolos dari data contoh |
| --- | --- | --- | --- |
| `=` | sama dengan | `city = 'Bandung'` | Budi, Agus |
| `<>` | tidak sama dengan | `city <> 'Jakarta'` | Budi, Citra, Agus, Eko |
| `!=` | tidak sama dengan (bentuk lain) | `city != 'Jakarta'` | sama dengan `<>` |
| `>` | lebih besar | `salary > 7500` | Budi, Agus |
| `>=` | lebih besar atau sama | `salary >= 7500` | Budi, Ayu, Agus, Dewi |
| `<` | lebih kecil | `salary < 6000` | Citra, Eko |
| `<=` | lebih kecil atau sama | `salary <= 6000` | Andi, Citra, Eko |

Catatan penting:

- SQL memakai **satu tanda `=`** untuk membandingkan, bukan `==` seperti di banyak bahasa pemrograman.
- `<>` adalah bentuk **standar SQL**. `!=` juga diterima di PostgreSQL, MySQL, dan SQL Server. Pakai `<>` agar aman di mana pun.
- Perhatikan bahwa **Fajar tidak pernah muncul** di contoh gaji di atas, baik di `>` maupun `<`. Gajinya NULL, dan perbandingan apa pun dengan NULL tidak menghasilkan TRUE. Ini dibahas tuntas di Bab 7.

### 2.2 Membandingkan angka

Angka ditulis **tanpa petik**.

```sql
SELECT name, salary
FROM employees
WHERE salary >= 7500;
```

| name | salary |
| --- | --- |
| Budi | 9000 |
| Ayu | 7500 |
| Agus | 8500 |
| Dewi | 7500 |

⚠️ Perbedaan `>` dan `>=` sering menentukan benar-salahnya laporan. Baca permintaannya dengan teliti:

| Kalimat di permintaan | Operator |
| --- | --- |
| "lebih dari 7500", "di atas 7500" | `> 7500` |
| "minimal 7500", "paling sedikit 7500", "7500 ke atas" | `>= 7500` |
| "kurang dari 6000", "di bawah 6000" | `< 6000` |
| "maksimal 6000", "paling banyak 6000", "tidak lebih dari 6000" | `<= 6000` |

### 2.3 Membandingkan teks

Teks ditulis dengan **petik tunggal**.

```sql
SELECT name
FROM employees
WHERE city = 'Surabaya';
-- Citra
```

**Teks peka huruf besar/kecil di PostgreSQL.** Di PostgreSQL, `'Jakarta'` dan `'jakarta'` adalah dua nilai berbeda.

```sql
SELECT name FROM employees WHERE city = 'jakarta';
-- Tidak ada hasil (0 baris), karena data tersimpan sebagai 'Jakarta'
```

Ini berbeda antar database:

| Database | `'Jakarta' = 'jakarta'`? |
| --- | --- |
| PostgreSQL | Tidak (peka huruf) |
| MySQL | Biasanya ya (tergantung collation, bawaannya tidak peka huruf) |
| SQL Server | Biasanya ya (tergantung collation, bawaannya tidak peka huruf) |

Cara aman yang bekerja di semua database: samakan dulu hurufnya dengan `LOWER()` atau `UPPER()`.

```sql
SELECT name
FROM employees
WHERE LOWER(city) = 'jakarta';
-- Andi, Ayu, Dewi, Fajar
```

**Spasi juga dihitung.** `'Jakarta '` (dengan spasi di akhir) tidak sama dengan `'Jakarta'` di PostgreSQL. Data yang diketik manusia sering punya spasi berlebih. Kalau hasil query aneh, coba `WHERE TRIM(city) = 'Jakarta'`.

**Perbandingan teks memakai urutan abjad.** Operator `<` dan `>` juga bekerja pada teks, membandingkan urutan kamus.

```sql
SELECT name
FROM employees
WHERE name < 'C';
-- Andi, Budi, Ayu, Agus (semua nama yang diawali A atau B)
```

Ini jarang dipakai sehari-hari, tetapi berguna untuk dipahami: `'Budi' < 'C'` bernilai TRUE karena B datang sebelum C di abjad.

### 2.4 Membandingkan tanggal

Tanggal ditulis dengan **petik tunggal** dalam format **`'YYYY-MM-DD'`** (tahun-bulan-tanggal). Format ini adalah standar internasional (ISO 8601) dan diterima hampir semua database.

```sql
SELECT name, hired_at
FROM employees
WHERE hired_at >= '2023-01-01';
```

| name | hired_at |
| --- | --- |
| Ayu | 2023-01-10 |
| Dewi | 2024-02-01 |
| Eko | 2025-05-12 |
| Fajar | 2025-08-01 |

Cara berpikir tentang tanggal: **tanggal yang lebih baru = nilai yang lebih besar.** Jadi "masuk sesudah 2023" berarti `>`, dan "masuk sebelum 2022" berarti `<`.

```sql
SELECT name, hired_at
FROM employees
WHERE hired_at < '2022-01-01';
-- Budi (2021-07-15), Citra (2020-11-20)
```

⚠️ Jangan memakai format lokal seperti `'01/03/2022'`. Database bisa membacanya sebagai 1 Maret atau 3 Januari tergantung pengaturan, atau langsung error. **Selalu pakai `'YYYY-MM-DD'`.**

Filter tanggal yang lebih rumit (per tahun, per bulan, jam) dibahas di Bab 8.

> 📌 **Wajib ingat (Bab 2)**
> - Operator: `=  <>  !=  >  >=  <  <=`. Pakai **satu** `=` dan pakai `<>` untuk "tidak sama".
> - Angka tanpa petik; teks dan tanggal pakai **petik tunggal**.
> - Tanggal selalu **`'YYYY-MM-DD'`**. Lebih baru = lebih besar.
> - PostgreSQL **peka huruf besar/kecil**: aman pakai `LOWER(kolom) = 'nilai'`.
> - "Lebih dari" = `>`; "minimal" = `>=`.

## Bab 3: Menggabungkan syarat dengan AND, OR, NOT

Pertanyaan bisnis jarang hanya punya satu syarat. "Karyawan di Jakarta **yang** gajinya di atas 6000", "pelanggan dari Bandung **atau** Surabaya", "produk yang **bukan** kategori elektronik". Untuk itu ada tiga operator logika.

### 3.1 AND: semua syarat harus terpenuhi

**Konsep.** `AND` artinya "dan". Baris lolos **hanya jika semua syarat TRUE**. Semakin banyak `AND`, semakin sempit hasilnya.

**Analogi:** syarat melamar kerja "lulusan S1 **dan** pengalaman 2 tahun". Pelamar yang hanya punya salah satunya tidak lolos.

```sql
SELECT name, city, salary
FROM employees
WHERE city = 'Jakarta'
  AND salary > 6000;
```

| name | city | salary |
| --- | --- | --- |
| Ayu | Jakarta | 7500 |
| Dewi | Jakarta | 7500 |

Kenapa Andi dan Fajar tidak muncul padahal di Jakarta?

| Baris | `city = 'Jakarta'` | `salary > 6000` | AND | Lolos? |
| --- | --- | --- | --- | --- |
| Andi | TRUE | FALSE (6000 tidak > 6000) | FALSE | Tidak |
| Ayu | TRUE | TRUE | TRUE | Ya |
| Dewi | TRUE | TRUE | TRUE | Ya |
| Fajar | TRUE | NULL (gaji kosong) | NULL | Tidak |

### 3.2 OR: cukup satu syarat terpenuhi

**Konsep.** `OR` artinya "atau". Baris lolos **jika minimal satu syarat TRUE**. Semakin banyak `OR`, semakin luas hasilnya.

**Analogi:** promo "berlaku untuk pelajar **atau** lansia". Cukup salah satu.

```sql
SELECT name, city, salary
FROM employees
WHERE city = 'Jakarta'
   OR salary > 8000;
```

| name | city | salary |
| --- | --- | --- |
| Andi | Jakarta | 6000 |
| Budi | Bandung | 9000 |
| Ayu | Jakarta | 7500 |
| Agus | Bandung | 8500 |
| Dewi | Jakarta | 7500 |
| Fajar | Jakarta | NULL |

Semua orang Jakarta lolos (termasuk Fajar), ditambah Budi dan Agus yang gajinya di atas 8000 walaupun bukan dari Jakarta.

⚠️ **Jebakan bahasa sehari-hari.** Kalimat "tampilkan karyawan dari Jakarta dan Bandung" dalam bahasa sehari-hari berarti "karyawan yang kotanya Jakarta, **ditambah** karyawan yang kotanya Bandung". Dalam SQL, itu ditulis dengan **OR**, bukan AND.

```sql
-- SALAH: tidak ada satu orang pun yang kotanya Jakarta sekaligus Bandung
WHERE city = 'Jakarta' AND city = 'Bandung'     -- 0 baris

-- BENAR
WHERE city = 'Jakarta' OR city = 'Bandung'      -- Andi, Budi, Ayu, Agus, Dewi, Fajar
```

Pertanyaan pengecek: **"Apakah satu baris bisa memenuhi kedua syarat sekaligus?"** Kalau tidak mungkin (satu orang hanya punya satu kota), berarti maksudnya OR.

### 3.3 NOT: membalik syarat

**Konsep.** `NOT` membalik hasil: TRUE menjadi FALSE dan sebaliknya.

```sql
SELECT name, city
FROM employees
WHERE NOT city = 'Jakarta';
-- Budi, Citra, Agus, Eko
```

Hasilnya sama dengan `WHERE city <> 'Jakarta'`. Dalam praktik, `NOT` lebih sering dipakai bersama operator lain: `NOT IN`, `NOT BETWEEN`, `NOT LIKE`, `IS NOT NULL`, dan `NOT EXISTS`.

### 3.4 Urutan prioritas: AND dikerjakan sebelum OR

Ini **salah satu sumber kesalahan paling berbahaya** di SQL, karena query-nya tidak error, tetapi hasilnya diam-diam salah.

Seperti di matematika di mana perkalian dikerjakan sebelum penjumlahan (`2 + 3 × 4 = 14`, bukan 20), di SQL **`NOT` dikerjakan dulu, lalu `AND`, baru `OR`.**

**Permintaan:** tampilkan karyawan dari Jakarta atau Bandung yang gajinya di atas 8000.

```sql
-- SALAH (tanpa kurung)
SELECT name, city, salary
FROM employees
WHERE city = 'Jakarta' OR city = 'Bandung' AND salary > 8000;
```

Database membacanya sebagai:

```sql
WHERE city = 'Jakarta' OR (city = 'Bandung' AND salary > 8000)
```

Hasilnya **semua orang Jakarta** (berapa pun gajinya) ditambah orang Bandung bergaji di atas 8000:

| name | city | salary |
| --- | --- | --- |
| Andi | Jakarta | 6000 |
| Budi | Bandung | 9000 |
| Ayu | Jakarta | 7500 |
| Agus | Bandung | 8500 |
| Dewi | Jakarta | 7500 |
| Fajar | Jakarta | NULL |

Itu bukan yang diminta. Versi yang benar memakai tanda kurung:

```sql
-- BENAR
SELECT name, city, salary
FROM employees
WHERE (city = 'Jakarta' OR city = 'Bandung')
  AND salary > 8000;
```

| name | city | salary |
| --- | --- | --- |
| Budi | Bandung | 9000 |
| Agus | Bandung | 8500 |

**Aturan praktis:** setiap kali kamu mencampur `AND` dan `OR` dalam satu WHERE, **selalu pakai tanda kurung**, walaupun kamu yakin urutannya sudah benar. Kurung tidak pernah merugikan, dan membuat maksudmu jelas bagi rekan yang membaca query-mu.

🔍 **Di balik layar: parser menyusun pohon, bukan membaca dari kiri ke kanan**
Saat membaca WHERE, parser tidak menelannya kata demi kata. Ia menyusun syaratmu menjadi semacam pohon, dengan aturan bahwa `NOT` mengikat paling kuat, lalu `AND`, lalu `OR`. Itulah sebabnya `a OR b AND c` disusun menjadi `a OR (b AND c)`. Satu hal lagi: PostgreSQL tidak menjanjikan urutan pengecekan syarat. Ia boleh mengecek syarat kanan lebih dulu kalau itu lebih murah. Jadi jangan menulis syarat dengan harapan syarat kiri "melindungi" syarat kanan dari error, misalnya pembagian dengan nol. Cara yang benar untuk itu ada di [Section 6](/learn/sql/case-functions) (`CASE` dan `NULLIF`).

### 3.5 Merapikan penulisan

Kondisi panjang lebih mudah dibaca bila setiap syarat di baris sendiri dengan `AND`/`OR` di awal baris:

```sql
SELECT name, city, salary, hired_at
FROM employees
WHERE (city = 'Jakarta' OR city = 'Bandung')
  AND salary >= 7000
  AND hired_at >= '2022-01-01';
-- Ayu, Agus, Dewi
```

Dengan gaya ini, kamu bisa "mematikan" satu syarat saat debugging cukup dengan menambahkan `--` di depan barisnya.

> 📌 **Wajib ingat (Bab 3)**
> - `AND`: **semua** harus TRUE (hasil makin sempit).
> - `OR`: **minimal satu** TRUE (hasil makin luas).
> - "Jakarta **dan** Bandung" dalam bahasa sehari-hari = `OR` di SQL.
> - Prioritas: **NOT → AND → OR**.
> - **Campur AND dan OR = WAJIB pakai kurung.**

## Bab 4: IN dan NOT IN

### 4.1 IN: jalan pintas untuk banyak OR

**Konsep.** Kalau kamu menulis `OR` berulang untuk kolom yang sama, `IN` adalah versi ringkasnya. Artinya "nilainya salah satu dari daftar ini".

```sql
-- Panjang
WHERE city = 'Bandung' OR city = 'Medan' OR city = 'Surabaya'

-- Ringkas dan sama persis hasilnya
WHERE city IN ('Bandung', 'Medan', 'Surabaya')
```

**Syntax:**

```sql
WHERE kolom IN (nilai1, nilai2, nilai3)
```

**Contoh dengan angka:**

```sql
SELECT name, dept_id
FROM employees
WHERE dept_id IN (1, 3);
```

| name | dept_id |
| --- | --- |
| Andi | 1 |
| Ayu | 1 |
| Citra | 3 |
| Dewi | 1 |

Keuntungan `IN`:

1. Lebih pendek dan mudah dibaca.
2. **Aman dari jebakan prioritas AND/OR**, karena seluruh daftar sudah menjadi satu syarat. Bandingkan: `WHERE city IN ('Jakarta', 'Bandung') AND salary > 8000` langsung benar tanpa kurung tambahan.
3. Daftarnya bisa berasal dari query lain (subquery), misalnya `WHERE dept_id IN (SELECT id FROM departments WHERE dept_name = 'IT')`. Ini dibahas di [Section 5](/learn/sql/subquery-cte).

🔍 **Di balik layar: IN diubah menjadi `= ANY`**
PostgreSQL menerjemahkan `city IN ('Jakarta', 'Bandung')` menjadi bentuk internal `city = ANY ('{Jakarta,Bandung}')`, yaitu "sama dengan salah satu isi daftar ini". Kamu akan melihat bentuk itu di baris `Filter` saat menjalankan `EXPLAIN`. Artinya, IN dan rangkaian OR memang setara secara makna, tapi IN memberi database satu syarat yang rapi untuk diperiksa.

### 4.2 NOT IN: kebalikannya

```sql
SELECT name, city
FROM employees
WHERE city NOT IN ('Jakarta', 'Bandung');
-- Citra (Surabaya), Eko (Medan)
```

⚠️ **Jebakan NOT IN dan NULL (bagian 1).** Perhatikan query ini:

```sql
SELECT name, dept_id
FROM employees
WHERE dept_id NOT IN (1, 3);
```

| name | dept_id |
| --- | --- |
| Budi | 2 |
| Agus | 2 |
| Fajar | 2 |

**Eko tidak muncul**, padahal departemennya jelas bukan 1 atau 3. Penyebabnya: `dept_id` Eko adalah NULL, dan "NULL bukan 1 dan bukan 3" bernilai tidak diketahui, bukan TRUE. Kalau permintaannya ingin Eko ikut, tulis:

```sql
WHERE dept_id NOT IN (1, 3) OR dept_id IS NULL
```

Ada jebakan NOT IN yang jauh lebih berbahaya (ketika NULL ada **di dalam daftar**). Itu dibahas di Bab 7.5, setelah kamu memahami cara kerja NULL.

> 📌 **Wajib ingat (Bab 4)**
> ```sql
> WHERE kolom IN ('a', 'b', 'c')
> WHERE kolom NOT IN (1, 2, 3)
> ```
> - `IN` = banyak `OR` untuk satu kolom; otomatis aman dari masalah prioritas.
> - Baris dengan kolom NULL **tidak lolos** `IN` maupun `NOT IN`.

## Bab 5: BETWEEN

### 5.1 BETWEEN: rentang nilai

**Konsep.** `BETWEEN a AND b` artinya "nilainya di antara a dan b, **termasuk a dan b**". Ini jalan pintas untuk `>= a AND <= b`.

```sql
-- Panjang
WHERE salary >= 6000 AND salary <= 7500

-- Ringkas dan sama persis
WHERE salary BETWEEN 6000 AND 7500
```

```sql
SELECT name, salary
FROM employees
WHERE salary BETWEEN 6000 AND 7500;
```

| name | salary |
| --- | --- |
| Andi | 6000 |
| Ayu | 7500 |
| Dewi | 7500 |

Andi (tepat 6000) dan Ayu/Dewi (tepat 7500) ikut lolos karena BETWEEN **inklusif di kedua ujung**.

Aturan penting:

- **Nilai kecil ditulis dulu.** `BETWEEN 7500 AND 6000` di PostgreSQL tidak error, tetapi menghasilkan **0 baris**, karena tidak ada angka yang ≥ 7500 sekaligus ≤ 6000. (PostgreSQL punya `BETWEEN SYMMETRIC` yang menukar otomatis, tetapi jangan bergantung padanya.)
- BETWEEN bekerja untuk angka, tanggal, dan teks.

🔍 **Di balik layar: BETWEEN hanyalah singkatan**
PostgreSQL membongkar `salary BETWEEN 5000 AND 7500` menjadi `salary >= 5000 AND salary <= 7500` sebelum menjalankannya. Di `EXPLAIN`, yang muncul memang bentuk panjang itu. Jadi BETWEEN tidak lebih cepat atau lebih lambat; ia hanya lebih enak dibaca. Bentuk panjang ini juga menjelaskan kenapa kedua ujungnya ikut: ada tanda `=` di kedua sisi.

### 5.2 NOT BETWEEN

```sql
SELECT name, salary
FROM employees
WHERE salary NOT BETWEEN 6000 AND 7500;
-- Budi (9000), Citra (5000), Agus (8500), Eko (4500)
```

Fajar lagi-lagi tidak muncul karena gajinya NULL.

### 5.3 BETWEEN untuk tanggal dan jebakannya

```sql
SELECT name, hired_at
FROM employees
WHERE hired_at BETWEEN '2022-01-01' AND '2022-12-31';
-- Andi (2022-03-01), Agus (2022-09-05)
```

Ini benar **karena kolom `hired_at` bertipe `DATE`** (hanya tanggal, tanpa jam).

⚠️ **Jebakan jika kolomnya `TIMESTAMP` (tanggal + jam).** Misalnya tabel `orders` punya kolom `created_at` berisi `2022-12-31 14:30:00`. Query berikut **tidak** akan menangkap transaksi itu:

```sql
WHERE created_at BETWEEN '2022-01-01' AND '2022-12-31'
```

Kenapa? `'2022-12-31'` diartikan sebagai `2022-12-31 00:00:00` (tengah malam di awal hari). Semua transaksi pada 31 Desember setelah pukul 00:00 tidak masuk.

**Cara aman: rentang setengah terbuka.** Pakai `>=` untuk awal dan `<` untuk **hari pertama periode berikutnya**:

```sql
WHERE created_at >= '2022-01-01'
  AND created_at <  '2023-01-01'
```

Pola ini benar untuk `DATE` maupun `TIMESTAMP`, dan tidak perlu memikirkan berapa hari dalam sebulan (Februari 28 atau 29, bulan 30 atau 31). Biasakan pola ini untuk semua filter periode.

> 📌 **Wajib ingat (Bab 5)**
> ```sql
> WHERE kolom BETWEEN kecil AND besar        -- inklusif kedua ujung
> WHERE tgl >= '2022-01-01' AND tgl < '2023-01-01'   -- pola aman periode
> ```
> - BETWEEN = `>= kecil AND <= besar`. **Termasuk** ujung.
> - Nilai kecil dulu, atau hasilnya kosong.
> - Untuk tanggal/waktu, utamakan **`>= awal AND < awal_periode_berikutnya`**.

## Bab 6: LIKE, mencari pola teks

### 6.1 LIKE dan wildcard

**Konsep.** `=` mencari teks yang **sama persis**. `LIKE` mencari teks yang **cocok dengan pola**. Pola dibuat dengan dua karakter khusus (wildcard):

| Wildcard | Arti | Analogi |
| --- | --- | --- |
| `%` | nol, satu, atau banyak karakter apa pun | "apa saja, berapa pun panjangnya" |
| `_` | **tepat satu** karakter apa pun | "satu kotak kosong" |

**Syntax:**

```sql
WHERE kolom LIKE 'pola'
```

**Pola-pola yang paling sering dipakai:**

| Pola | Arti | Contoh cocok | Hasil dari data contoh |
| --- | --- | --- | --- |
| `'A%'` | diawali A | Andi, Ayu | Andi, Ayu, Agus |
| `'%i'` | diakhiri i | Budi | Andi, Budi, Dewi |
| `'%ew%'` | mengandung "ew" di mana saja | Dewi | Dewi |
| `'_u%'` | huruf kedua u | Budi | Budi |
| `'____'` (4 garis bawah) | tepat 4 karakter | Andi | Andi, Budi, Agus, Dewi |
| `'J%a'` | diawali J, diakhiri a | Jakarta | (untuk kolom city) Jakarta |

```sql
SELECT name
FROM employees
WHERE name LIKE 'A%';
-- Andi, Ayu, Agus
```

```sql
SELECT name
FROM employees
WHERE name LIKE '____';
-- Andi, Budi, Agus, Dewi (nama dengan tepat 4 huruf)
```

⚠️ Tanpa wildcard, `LIKE` sama dengan `=`. `WHERE name LIKE 'Andi'` hanya cocok dengan "Andi" persis. Pemula sering lupa menambahkan `%`.

### 6.2 Huruf besar/kecil saat LIKE

Sama seperti `=`, **`LIKE` peka huruf besar/kecil di PostgreSQL.**

```sql
SELECT name FROM employees WHERE name LIKE '%a%';
-- Citra, Fajar
```

Hanya Citra dan Fajar, karena hanya nama mereka yang mengandung huruf `a` **kecil**. Andi, Ayu, dan Agus diawali `A` **besar**, jadi tidak cocok.

Untuk pencarian tanpa memedulikan huruf besar/kecil:

```sql
-- PostgreSQL: ILIKE (i = insensitive)
SELECT name FROM employees WHERE name ILIKE '%a%';
-- Andi, Ayu, Citra, Agus, Fajar

-- Semua database: samakan huruf dengan LOWER()
SELECT name FROM employees WHERE LOWER(name) LIKE '%a%';
-- Andi, Ayu, Citra, Agus, Fajar
```

`ILIKE` hanya ada di PostgreSQL. Di MySQL dan SQL Server, `LIKE` biasanya sudah tidak peka huruf (tergantung collation). Pola `LOWER(kolom) LIKE '%...%'` aman di semua database, jadi itu yang sebaiknya kamu hafal.

### 6.3 NOT LIKE

```sql
SELECT name
FROM employees
WHERE name NOT LIKE 'A%';
-- Budi, Citra, Dewi, Eko, Fajar
```

### 6.4 Mencari karakter % atau _ itu sendiri

Bagaimana mencari teks yang benar-benar mengandung tanda `%`, misalnya `'Diskon 50%'`? Karena `%` adalah wildcard, kamu perlu "meloloskannya" (escape) dengan garis miring terbalik.

```sql
WHERE promo LIKE '%50\%%'
-- \% berarti "karakter % sungguhan", bukan wildcard
```

Di PostgreSQL dan MySQL, `\` adalah karakter escape bawaan. Kamu juga bisa menentukan sendiri: `LIKE '%50!%%' ESCAPE '!'`. Ini jarang dibutuhkan, cukup tahu bahwa caranya ada.

### 6.5 Catatan performa

`LIKE 'A%'` (wildcard hanya di belakang) bisa memakai index dan cepat. `LIKE '%a%'` atau `LIKE '%a'` (wildcard di depan) memaksa database memeriksa setiap baris, sehingga lambat di tabel besar. Ini dibahas lebih dalam di [Section 9](/learn/sql/indexes-explain).

🔍 **Di balik layar: LIKE punya nama lain**
Di dalam PostgreSQL, `LIKE` adalah operator `~~` dan `ILIKE` adalah `~~*`. Kamu akan melihat simbol aneh itu di `EXPLAIN`, jadi jangan kaget. Untuk urusan kecepatan, bayangkan buku telepon yang urut abjad. Mencari nama yang **diawali** "A" itu mudah: buka bagian A. Mencari nama yang **mengandung** "a" di mana saja memaksamu membaca seluruh buku. Index bekerja seperti buku telepon itu. Catatan teknis: di PostgreSQL, `LIKE 'A%'` hanya bisa memakai index B-tree biasa kalau database memakai collation "C" atau index-nya dibuat dengan `text_pattern_ops`. Detailnya di [Section 9](/learn/sql/indexes-explain).

> 📌 **Wajib ingat (Bab 6)**
> ```sql
> WHERE name LIKE 'A%'          -- diawali A
> WHERE name LIKE '%an'         -- diakhiri an
> WHERE name LIKE '%an%'        -- mengandung an
> WHERE name LIKE '_a%'         -- huruf kedua a
> WHERE LOWER(name) LIKE '%a%'  -- tanpa peduli huruf besar/kecil (semua DB)
> WHERE name ILIKE '%a%'        -- sama, khusus PostgreSQL
> ```
> - `%` = berapa pun karakter; `_` = **tepat satu** karakter.
> - PostgreSQL: `LIKE` **peka huruf**. Pakai `ILIKE` atau `LOWER()`.

## Bab 7: NULL, bagian paling penting di section ini

Kalau kamu hanya punya waktu untuk menguasai satu bagian dari section ini dengan sempurna, pilih bagian ini. Kesalahan menangani NULL adalah penyebab nomor satu laporan yang "kelihatan benar tapi salah".

### 7.1 Apa sebenarnya NULL itu?

**Konsep.** NULL artinya **"nilainya tidak diketahui"** atau **"tidak ada nilainya"**. NULL **bukan** angka nol, **bukan** teks kosong `''`, dan **bukan** spasi.

| Nilai | Arti | Contoh dunia nyata |
| --- | --- | --- |
| `0` | angkanya diketahui, yaitu nol | gaji magang yang memang tidak dibayar |
| `''` (teks kosong) | teksnya diketahui, yaitu kosong | kolom catatan yang sengaja dikosongkan |
| `NULL` | tidak diketahui sama sekali | gaji Fajar belum diinput HR |

**Analogi formulir.** Bayangkan formulir pendaftaran dengan pertanyaan "jumlah anak". Orang yang menulis "0" sudah menjawab: tidak punya anak. Orang yang tidak mengisi sama sekali belum menjawab; mungkin punya anak, mungkin tidak. Yang tidak mengisi itulah NULL.

🔍 **Di balik layar: NULL disimpan sebagai tanda, bukan nilai**
Di dalam setiap baris, PostgreSQL menyimpan semacam daftar centang kecil yang disebut *null bitmap*: satu bit untuk setiap kolom, yang menandai kolom mana yang kosong. Kolom yang ditandai NULL tidak menyimpan nilai apa pun, bahkan tidak menyimpan nol. Jadi bagi database, NULL memang benar-benar "tidak ada isinya". Saat executor membandingkan sesuatu dengan kolom itu, tidak ada nilai yang bisa dibandingkan, sehingga hasilnya pun tidak diketahui.

### 7.2 Kenapa `= NULL` tidak pernah bekerja

Pertanyaan: apakah gaji Fajar sama dengan 9000? Jawaban jujurnya: **tidak tahu**, karena gajinya tidak diketahui.

Pertanyaan berikutnya: apakah gaji Fajar sama dengan NULL? Jawaban jujurnya tetap: **tidak tahu**. Dua hal yang sama-sama tidak diketahui belum tentu sama. Bayangkan dua amplop tertutup; kamu tidak bisa bilang isinya sama hanya karena keduanya tertutup.

Karena itu SQL memakai **logika tiga nilai**: setiap syarat bisa bernilai **TRUE**, **FALSE**, atau **NULL (tidak diketahui)**. Dan setiap perbandingan biasa yang melibatkan NULL menghasilkan NULL.

| Ekspresi | Hasil |
| --- | --- |
| `NULL = 9000` | NULL |
| `NULL <> 9000` | NULL |
| `NULL > 5000` | NULL |
| `NULL = NULL` | NULL |
| `NULL <> NULL` | NULL |

Ingat aturan WHERE dari Bab 1: **baris hanya lolos jika syaratnya TRUE**. NULL bukan TRUE, jadi barisnya dibuang.

```sql
SELECT name FROM employees WHERE salary = NULL;
-- 0 baris. Tidak error, tapi tidak pernah menemukan apa pun.
```

Ini yang membuatnya berbahaya: query **tidak error**, hanya diam-diam kosong.

### 7.3 IS NULL dan IS NOT NULL

**Konsep.** Untuk memeriksa NULL, SQL menyediakan operator khusus yang selalu menghasilkan TRUE atau FALSE, tidak pernah NULL.

**Syntax:**

```sql
WHERE kolom IS NULL
WHERE kolom IS NOT NULL
```

```sql
SELECT name, salary
FROM employees
WHERE salary IS NULL;
-- Fajar (NULL)

SELECT name, dept_id
FROM employees
WHERE dept_id IS NULL;
-- Eko (NULL)

SELECT name, salary
FROM employees
WHERE salary IS NOT NULL;
-- Semua kecuali Fajar (7 baris)
```

⚠️ Penulisannya `IS NOT NULL`, bukan `NOT IS NULL` dan bukan `!= NULL`.

### 7.4 Jebakan: NULL diam-diam hilang dari hasil

Ini jebakan yang paling sering muncul di pekerjaan. Lihat query yang tampak tidak bersalah ini:

**Permintaan:** tampilkan semua karyawan yang gajinya bukan 7500.

```sql
SELECT name, salary
FROM employees
WHERE salary <> 7500;
```

| name | salary |
| --- | --- |
| Andi | 6000 |
| Budi | 9000 |
| Citra | 5000 |
| Agus | 8500 |
| Eko | 4500 |

Hanya 5 baris. Ayu dan Dewi memang benar dibuang, tetapi **Fajar juga hilang**, padahal gajinya jelas belum tentu 7500. Ia hilang karena `NULL <> 7500` bernilai NULL, bukan TRUE.

Apakah Fajar seharusnya muncul? **Tergantung maksud peminta**, dan itu yang harus kamu pikirkan:

- Jika peminta bermaksud "karyawan yang **diketahui** gajinya bukan 7500", query di atas sudah benar.
- Jika peminta bermaksud "semua karyawan **kecuali** yang gajinya 7500", Fajar harus ikut:

```sql
SELECT name, salary
FROM employees
WHERE salary <> 7500
   OR salary IS NULL;
-- Andi, Budi, Citra, Agus, Eko, Fajar
```

Menanyakan pertimbangan ini kepada peminta ("apakah karyawan dengan gaji kosong ikut dihitung?") menunjukkan kamu paham data. Kebiasaan bertanya balik seperti ini yang membuat orang percaya pada angkamu.

**Pola umumnya:** setiap kali kamu memakai `<>`, `NOT IN`, `NOT LIKE`, atau `NOT BETWEEN` pada kolom yang **bisa NULL**, berhenti sejenak dan tanyakan: "baris NULL harus ikut atau tidak?"

### 7.5 Jebakan besar: NOT IN dengan NULL di dalam daftar

Di Bab 4 kamu melihat baris NULL tidak lolos `NOT IN`. Sekarang kebalikannya, yang jauh lebih berbahaya: **NULL ada di dalam daftar**.

```sql
SELECT name, dept_id
FROM employees
WHERE dept_id NOT IN (1, NULL);
-- 0 baris!
```

Bahkan Budi (dept 2) tidak muncul. Kenapa? `NOT IN (1, NULL)` diterjemahkan database menjadi:

```sql
dept_id <> 1 AND dept_id <> NULL
```

Untuk Budi: `2 <> 1` adalah TRUE, tetapi `2 <> NULL` adalah NULL. Dan **TRUE AND NULL = NULL** (lihat tabel Bab 7.6). Hasilnya tidak pernah TRUE, untuk baris mana pun.

Kamu mungkin berpikir "siapa yang menulis NULL di daftar secara manual?" Memang jarang. Masalahnya muncul ketika daftar berasal dari **subquery**:

```sql
-- Orang yang bukan atasan siapa pun.
-- Tabel employees kita tidak punya kolom manager_id; contoh ini memakai
-- tabel org (struktur atasan-bawahan) yang dibuat di Section 5.
SELECT name
FROM org
WHERE id NOT IN (SELECT manager_id FROM org);
```

Jika ada satu saja baris dengan `manager_id` NULL (dan hampir pasti ada, karena direktur utama tidak punya manajer), query ini mengembalikan **0 baris** tanpa error. Solusinya, yang dibahas di [Section 5](/learn/sql/subquery-cte), adalah memakai `NOT EXISTS` atau menambahkan `WHERE manager_id IS NOT NULL` di subquery.

> Kalimat untuk diingat: **"NOT IN + NULL di daftar = hasil kosong."**

### 7.6 Tabel kebenaran logika tiga nilai

Untuk memahami Bab 7.4 dan Bab 7.5 dengan tuntas, inilah aturan lengkapnya. Kamu tidak perlu menghafal semuanya; pahami polanya.

**AND** (NULL menang, kecuali ada FALSE):

| A | B | A AND B |
| --- | --- | --- |
| TRUE | TRUE | TRUE |
| TRUE | FALSE | FALSE |
| TRUE | NULL | **NULL** |
| FALSE | NULL | **FALSE** |
| NULL | NULL | NULL |

**OR** (NULL menang, kecuali ada TRUE):

| A | B | A OR B |
| --- | --- | --- |
| TRUE | FALSE | TRUE |
| FALSE | FALSE | FALSE |
| TRUE | NULL | **TRUE** |
| FALSE | NULL | **NULL** |
| NULL | NULL | NULL |

**NOT:**

| A | NOT A |
| --- | --- |
| TRUE | FALSE |
| FALSE | TRUE |
| NULL | **NULL** |

Cara mengingatnya dengan logika "tidak tahu":

- `FALSE AND (tidak tahu)` = FALSE, karena satu syarat sudah pasti gagal, jadi apa pun yang tidak diketahui tidak mengubah hasil.
- `TRUE OR (tidak tahu)` = TRUE, karena satu syarat sudah pasti lolos.
- Selain itu, jika ada yang tidak diketahui, hasilnya tidak diketahui.
- `NOT (tidak tahu)` tetap tidak diketahui. Itu sebabnya `NOT` tidak bisa "menyelamatkan" baris NULL.

### 7.7 COALESCE: mengganti NULL dengan nilai lain

**Konsep.** `COALESCE(a, b, c, ...)` mengembalikan **nilai pertama yang bukan NULL** dari kiri ke kanan. Paling sering dipakai untuk memberi nilai cadangan.

```sql
SELECT name, salary, COALESCE(salary, 0) AS gaji_aman
FROM employees;
-- Fajar: salary NULL, gaji_aman 0
```

Di WHERE, COALESCE berguna jika kamu sengaja ingin memperlakukan NULL sebagai nilai tertentu:

```sql
-- Anggap gaji kosong = 0; tampilkan yang gajinya di bawah 5000
SELECT name, salary
FROM employees
WHERE COALESCE(salary, 0) < 5000;
-- Eko (4500), Fajar (NULL, dianggap 0)
```

⚠️ Pakai dengan sadar. Mengganti NULL dengan 0 mengubah makna data ("belum diketahui" menjadi "nol"). Untuk laporan rata-rata gaji, misalnya, menganggap Fajar bergaji 0 akan menurunkan rata-rata secara keliru.

MySQL juga punya `IFNULL(a, b)` dan SQL Server punya `ISNULL(a, b)`, tetapi **`COALESCE` adalah standar SQL dan bekerja di semua database**. Hafalkan COALESCE.

### 7.8 IS DISTINCT FROM: perbandingan yang ramah NULL

**Konsep.** PostgreSQL (dan standar SQL) menyediakan operator yang memperlakukan NULL seperti nilai biasa: dua NULL dianggap sama, dan NULL dianggap berbeda dari angka apa pun.

| Ekspresi | Hasil |
| --- | --- |
| `NULL IS DISTINCT FROM 1` | TRUE |
| `NULL IS DISTINCT FROM NULL` | FALSE |
| `NULL IS NOT DISTINCT FROM NULL` | TRUE |
| `2 IS DISTINCT FROM 1` | TRUE |

```sql
-- Semua karyawan yang departemennya bukan 1, termasuk yang tanpa departemen
SELECT name, dept_id
FROM employees
WHERE dept_id IS DISTINCT FROM 1;
-- Budi, Citra, Agus, Eko, Fajar
```

Bandingkan dengan `WHERE dept_id <> 1`, yang menghasilkan Budi, Citra, Agus, Fajar (tanpa Eko).

Operator ini tersedia di PostgreSQL dan SQL Server versi 2022 ke atas, tetapi tidak di MySQL (MySQL punya `<=>` untuk "sama dengan" yang ramah NULL). Kalau kamu belum tahu database apa yang dipakai, pola `kolom <> nilai OR kolom IS NULL` paling aman.

> 📌 **Wajib ingat (Bab 7)**
> - NULL = **tidak diketahui**. Bukan 0, bukan `''`.
> - **`= NULL` tidak pernah bekerja. Pakai `IS NULL` / `IS NOT NULL`.**
> - Perbandingan apa pun dengan NULL = NULL, dan baris NULL **dibuang** WHERE.
> - `<>`, `NOT IN`, `NOT LIKE`, `NOT BETWEEN` **diam-diam membuang baris NULL**. Tambahkan `OR kolom IS NULL` bila perlu.
> - **NOT IN + NULL di daftar = hasil kosong.**
> - `TRUE AND NULL = NULL`; `FALSE AND NULL = FALSE`; `TRUE OR NULL = TRUE`; `FALSE OR NULL = NULL`.
> - `COALESCE(kolom, cadangan)` = nilai pertama yang bukan NULL. Standar di semua database.

## Bab 8: WHERE dengan ekspresi, fungsi, dan tanggal

### 8.1 Memfilter hasil perhitungan

WHERE tidak hanya bisa membandingkan kolom apa adanya. Kamu bisa membandingkan hasil perhitungan atau fungsi.

```sql
-- Gaji tahunan di atas 100.000
SELECT name, salary * 12 AS gaji_tahunan
FROM employees
WHERE salary * 12 > 100000;
-- Budi (108000), Agus (102000)
```

Perhatikan bahwa ekspresi `salary * 12` ditulis ulang di WHERE. Alias `gaji_tahunan` **tidak bisa** dipakai di WHERE karena WHERE dijalankan sebelum SELECT ([Section 1](/learn/sql/select), Bab 8). Kalau ekspresinya panjang dan kamu tidak ingin menulisnya dua kali, bungkus dengan subquery atau CTE ([Section 5](/learn/sql/subquery-cte)):

```sql
SELECT *
FROM (
  SELECT name, salary * 12 AS gaji_tahunan
  FROM employees
) t
WHERE gaji_tahunan > 100000;
```

### 8.2 Memfilter dengan fungsi teks

```sql
-- Nama dengan tepat 3 huruf
SELECT name FROM employees WHERE LENGTH(name) = 3;
-- Ayu, Eko

-- Kota, tanpa peduli huruf besar/kecil dan spasi berlebih
SELECT name FROM employees WHERE LOWER(TRIM(city)) = 'jakarta';
-- Andi, Ayu, Dewi, Fajar
```

### 8.3 Memfilter berdasarkan bagian tanggal

Permintaan seperti "karyawan yang masuk tahun 2022" atau "transaksi bulan Maret" sangat sering muncul. Ada dua cara.

**Cara 1: ambil bagian tanggalnya dengan fungsi.** Mudah dibaca.

```sql
-- PostgreSQL (standar SQL)
SELECT name, hired_at
FROM employees
WHERE EXTRACT(YEAR FROM hired_at) = 2022;
-- Andi (2022-03-01), Agus (2022-09-05)

-- MySQL dan SQL Server
WHERE YEAR(hired_at) = 2022
```

**Cara 2: rentang setengah terbuka.** Sedikit lebih panjang, tetapi **lebih cepat** pada tabel besar karena bisa memakai index (fungsi pada kolom menghalangi index, dibahas di [Section 9](/learn/sql/indexes-explain)), dan sintaksnya sama di semua database.

```sql
SELECT name, hired_at
FROM employees
WHERE hired_at >= '2022-01-01'
  AND hired_at <  '2023-01-01';
-- Andi, Agus
```

Untuk bulan tertentu, misalnya Maret 2022:

```sql
WHERE hired_at >= '2022-03-01'
  AND hired_at <  '2022-04-01'
```

Kedua cara memberi hasil yang sama. Kami sarankan membiasakan cara 2, karena lebih ramah index dan tetap benar untuk kolom timestamp.

### 8.4 Tanggal relatif terhadap hari ini

Permintaan seperti "karyawan yang masuk dalam 1 tahun terakhir" membutuhkan tanggal hari ini.

```sql
-- PostgreSQL
SELECT name, hired_at
FROM employees
WHERE hired_at >= CURRENT_DATE - INTERVAL '1 year';

-- 30 hari terakhir
WHERE hired_at >= CURRENT_DATE - INTERVAL '30 days'
```

| Database | Hari ini | Kurangi 1 tahun |
| --- | --- | --- |
| PostgreSQL | `CURRENT_DATE` | `CURRENT_DATE - INTERVAL '1 year'` |
| MySQL | `CURDATE()` | `CURDATE() - INTERVAL 1 YEAR` |
| SQL Server | `CAST(GETDATE() AS DATE)` | `DATEADD(year, -1, CAST(GETDATE() AS DATE))` |

Hasil query ini bergantung pada tanggal kamu menjalankannya, jadi tidak ada satu jawaban tetap. Fungsi tanggal dibahas lebih lengkap di [Section 6](/learn/sql/case-functions).

### 8.5 Kolom boolean

Kalau tabel punya kolom bertipe BOOLEAN (misalnya `is_active`), kamu bisa memfilternya langsung:

```sql
WHERE is_active = TRUE
WHERE is_active               -- bentuk singkat, sama artinya
WHERE NOT is_active
WHERE is_active IS NOT TRUE   -- FALSE atau NULL
```

Bentuk terakhir berguna karena menangkap baris FALSE **dan** NULL sekaligus, sedangkan `NOT is_active` membuang baris NULL.

> 📌 **Wajib ingat (Bab 8)**
> - Alias tidak bisa di WHERE: **tulis ulang ekspresinya** atau bungkus subquery.
> - Tahun tertentu: `EXTRACT(YEAR FROM tgl) = 2022` (PostgreSQL) / `YEAR(tgl) = 2022` (MySQL, SQL Server).
> - Pola terbaik periode: **`tgl >= '2022-01-01' AND tgl < '2023-01-01'`**.
> - Hari ini PostgreSQL: `CURRENT_DATE`; mundur: `- INTERVAL '30 days'`.

## Bab 9: Strategi menerjemahkan permintaan menjadi WHERE

Kemampuan teknis saja tidak cukup; kamu juga harus bisa mengubah kalimat permintaan menjadi syarat yang tepat. Gunakan empat langkah ini setiap kali menerima permintaan yang butuh filter.

**Langkah 1: garis bawahi setiap syarat di permintaan.**

> Tampilkan nama dan gaji karyawan **dari Jakarta atau Bandung** yang **masuk mulai tahun 2022** dan **gajinya sudah diisi**, urutkan dari gaji tertinggi.

**Langkah 2: terjemahkan setiap syarat satu per satu.**

| Kalimat | Syarat SQL |
| --- | --- |
| dari Jakarta atau Bandung | `city IN ('Jakarta', 'Bandung')` |
| masuk mulai tahun 2022 | `hired_at >= '2022-01-01'` |
| gajinya sudah diisi | `salary IS NOT NULL` |

**Langkah 3: tentukan penghubungnya.** Semua syarat harus terpenuhi bersamaan, jadi digabung dengan `AND`. Karena syarat kota sudah memakai `IN`, tidak perlu kurung tambahan.

**Langkah 4: rangkai dan cek dengan data.**

```sql
SELECT name, salary
FROM employees
WHERE city IN ('Jakarta', 'Bandung')
  AND hired_at >= '2022-01-01'
  AND salary IS NOT NULL
ORDER BY salary DESC, name;
```

| name | salary |
| --- | --- |
| Agus | 8500 |
| Ayu | 7500 |
| Dewi | 7500 |
| Andi | 6000 |

Cek cepat: Budi tidak muncul (masuk 2021), Fajar tidak muncul (gaji kosong), Citra dan Eko tidak muncul (kotanya lain). Sesuai.

**Kamus kata permintaan ke SQL:**

| Kata di permintaan | SQL |
| --- | --- |
| "dan", "yang juga", "sekaligus" (dua syarat berbeda) | `AND` |
| "atau", "salah satu dari", "X dan Y" (untuk nilai satu kolom) | `OR` / `IN` |
| "bukan", "selain", "kecuali" | `<>`, `NOT IN`, `NOT LIKE` (cek NULL!) |
| "antara ... sampai ..." | `BETWEEN` (inklusif) |
| "diawali", "diakhiri", "mengandung" | `LIKE 'x%'`, `LIKE '%x'`, `LIKE '%x%'` |
| "kosong", "belum diisi", "tidak ada" | `IS NULL` |
| "sudah diisi", "ada datanya" | `IS NOT NULL` |
| "tahun 2022" | `>= '2022-01-01' AND < '2023-01-01'` |
| "terbaru", "paling baru" | `ORDER BY tanggal DESC` |

## Bab 10: Ringkasan satu halaman

### Kerangka query sampai Section 2

```sql
SELECT kolom1, kolom2
FROM tabel
WHERE (syarat_a OR syarat_b)
  AND kolom IN ('x', 'y')
  AND kolom BETWEEN 10 AND 20
  AND kolom LIKE 'A%'
  AND kolom IS NOT NULL
ORDER BY kolom DESC NULLS LAST
LIMIT 10;
```

### Daftar operator

| Kebutuhan | Syntax |
| --- | --- |
| Sama / tidak sama | `=`, `<>` |
| Lebih besar / kecil | `>`, `>=`, `<`, `<=` |
| Semua syarat | `AND` |
| Salah satu syarat | `OR` |
| Membalik | `NOT` |
| Salah satu dari daftar | `IN (...)`, `NOT IN (...)` |
| Rentang inklusif | `BETWEEN a AND b` |
| Pola teks | `LIKE 'A%'`, `'%a'`, `'%a%'`, `'_a%'` |
| Pola tanpa peduli huruf | `LOWER(kolom) LIKE ...`, `ILIKE` (PostgreSQL) |
| Cek kosong | `IS NULL`, `IS NOT NULL` |
| Ganti NULL | `COALESCE(kolom, cadangan)` |

### Dua belas aturan emas Section 2

1. WHERE menyaring **baris**; baris lolos **hanya jika TRUE**.
2. WHERE dijalankan sebelum SELECT: **alias tidak bisa dipakai**.
3. Teks dan tanggal pakai **petik tunggal**; tanggal format **`'YYYY-MM-DD'`**.
4. PostgreSQL **peka huruf besar/kecil** untuk `=` dan `LIKE`.
5. "Jakarta dan Bandung" untuk satu kolom = **OR / IN**.
6. Prioritas **NOT → AND → OR**; campur AND dan OR **wajib kurung**.
7. BETWEEN **inklusif**, nilai kecil dulu.
8. Periode waktu: **`>= awal AND < awal_berikutnya`**.
9. `%` = berapa pun karakter; `_` = tepat satu.
10. **`= NULL` tidak pernah bekerja**; pakai `IS NULL`.
11. `<>`, `NOT IN`, `NOT LIKE`, `NOT BETWEEN` **membuang baris NULL** diam-diam.
12. **NOT IN dengan NULL di daftar = hasil kosong.**

### Perbandingan antar database

| Kebutuhan | PostgreSQL | MySQL | SQL Server |
| --- | --- | --- | --- |
| `'A' = 'a'` | FALSE (peka huruf) | biasanya TRUE | biasanya TRUE |
| Pencarian tanpa peka huruf | `ILIKE` / `LOWER()` | `LIKE` | `LIKE` |
| Ambil tahun | `EXTRACT(YEAR FROM d)` | `YEAR(d)` | `YEAR(d)` |
| Hari ini | `CURRENT_DATE` | `CURDATE()` | `CAST(GETDATE() AS DATE)` |
| Ganti NULL | `COALESCE` | `COALESCE`, `IFNULL` | `COALESCE`, `ISNULL` |
| Perbandingan ramah NULL | `IS DISTINCT FROM` | `<=>` (untuk "sama") | `IS DISTINCT FROM` (2022+) |

## Bab 11: Latihan ketelitian

Seperti di [Section 1](/learn/sql/select), latihan ini kami susun sebagai permintaan kerja. Setiap permintaan menyimpan setidaknya satu keanehan yang tidak disebutkan peminta. Di Section 2, keanehan itu hampir selalu berhubungan dengan NULL, batas angka, dan kata-kata yang bisa dibaca dua cara.

Untuk setiap tugas, lakukan tiga hal:

1. Tulis query-nya dan jalankan di Supabase.
2. Periksa hasilnya dengan lima pertanyaan ketelitian, lalu catat keanehan yang kamu temukan.
3. Tulis satu pertanyaan yang sebaiknya kamu ajukan balik ke peminta.

**Lima pertanyaan ketelitian** (dari [Section 1](/learn/sql/select)): ada NULL? ada nilai kembar? permintaannya bisa dibaca dua cara? ada yang seharusnya muncul tapi tidak muncul? jumlah barisnya masuk akal?

Untuk Section 2, tambahkan satu pertanyaan lagi: **siapa yang tersaring keluar, dan apakah itu memang disengaja?**

### 11.1 Permintaan kerja

**Tugas 1. Pesan dari Bu Rina (HR)**
> "Tolong kirim daftar nama karyawan yang ada di Bandung."

**Tugas 2. Pesan dari Pak Dodi (Keuangan)**
> "Untuk penyesuaian gaji, saya butuh daftar karyawan yang gajinya bukan 7.500."

**Tugas 3. Pesan lanjutan dari Pak Dodi**
> "Siapa saja yang gajinya antara 5.000 dan 7.500?"

**Tugas 4. Pesan dari Mas Yoga (tim orientasi)**
> "Saya butuh daftar karyawan yang masuk tahun 2022."

**Tugas 5. Pesan dari Bu Rina**
> "Siapa saja karyawan yang bukan dari departemen Sales? Sales itu departemen nomor 1."

**Tugas 6. Pesan dari Mbak Sinta (tim fasilitas)**
> "Karyawan dari Jakarta atau Bandung yang gajinya di atas 8.000 akan dapat fasilitas parkir. Siapa saja?"

**Tugas 7. Pesan dari Mas Yoga**
> "Tolong cari karyawan yang namanya mengandung huruf a."

**Tugas 8. Pesan dari Pak Dodi**
> "HR mau melengkapi data. Tolong cari karyawan yang gajinya belum diisi dan yang belum punya departemen."

**Tugas 9. Pesan dari tim aplikasi**
> "Fitur pencarian kota kita aneh. Pengguna mengetik `jakarta`, hasilnya kosong. Padahal ada karyawan di Jakarta. Query kami: `SELECT name FROM employees WHERE city = 'jakarta';`"

**Tugas 10. Pesan dari Bu Rina**
> "Ada berapa karyawan yang masuk dalam satu tahun terakhir?"

### 11.2 Periksa query rekanmu

**Tugas 11.** Query ini tidak error, tapi hasilnya selalu kosong. Kenapa?

```sql
SELECT name FROM employees WHERE salary = NULL;
```

**Tugas 12.** Rekanmu ingin "karyawan dari Jakarta atau Bandung yang gajinya di atas 8.000", tapi hasilnya 6 baris. Kenapa?

```sql
SELECT name FROM employees
WHERE city = 'Jakarta' OR city = 'Bandung' AND salary > 8000;
```

**Tugas 13.** Rekanmu heran kenapa Eko tidak muncul. Jelaskan.

```sql
SELECT name FROM employees WHERE dept_id NOT IN (1, 3);
```

**Tugas 14.** Query ini tidak menampilkan satu baris pun. Kenapa?

```sql
SELECT name FROM employees WHERE dept_id NOT IN (1, NULL);
```

**Tugas 15.** Query ini error. Kenapa?

```sql
SELECT name, salary * 12 AS tahunan
FROM employees
WHERE tahunan > 100000;
```

### 11.3 Pembahasan

**Tugas 1**

```sql
SELECT name
FROM employees
WHERE city = 'Bandung';
```

Hasilnya Budi dan Agus.

🔎 Hasil ini tampak beres, tapi ketelitian berarti memastikan tidak ada yang terlewat. Di data sungguhan, "Bandung" bisa tertulis `bandung` atau `Bandung ` dengan spasi di akhir, dan `=` tidak akan menemukannya. Cara memeriksanya: `SELECT DISTINCT city FROM employees ORDER BY city;`. Di data kita, semua penulisan kota sudah seragam, jadi hasilnya aman.

**Tugas 2**

```sql
SELECT name, salary
FROM employees
WHERE salary <> 7500;
```

Hasilnya 5 orang: Andi, Budi, Citra, Agus, Eko.

🔎 **Fajar hilang.** Gajinya NULL, dan "NULL bukan 7500" bernilai tidak diketahui, bukan TRUE. Untuk penyesuaian gaji, justru Fajar yang paling perlu diperhatikan. Kalau ia memang harus ikut:

```sql
SELECT name, salary
FROM employees
WHERE salary <> 7500 OR salary IS NULL;
-- 6 orang, Fajar ikut
```

💬 "Pak, ada satu karyawan yang gajinya belum tercatat, yaitu Fajar. Apakah dia ikut dalam daftar penyesuaian?"

**Tugas 3**

```sql
SELECT name, salary
FROM employees
WHERE salary BETWEEN 5000 AND 7500;
```

Hasilnya 4 orang: Andi (6000), Ayu (7500), Citra (5000), Dewi (7500).

🔎 Tiga dari empat orang itu **tepat di batas**: Citra di 5000, Ayu dan Dewi di 7500. BETWEEN memasukkan kedua ujung. Tapi dalam bahasa sehari-hari, "antara 5.000 dan 7.500" bisa juga berarti tidak termasuk batasnya. Kalau batasnya tidak ikut, hasilnya tinggal Andi:

```sql
WHERE salary > 5000 AND salary < 7500
```

Perbedaan satu orang melawan empat orang ini jelas penting.

💬 "Pak, apakah 5.000 dan 7.500 termasuk? Ada tiga orang yang gajinya tepat di angka itu."

**Tugas 4**

```sql
SELECT name, hired_at
FROM employees
WHERE hired_at >= '2022-01-01'
  AND hired_at <  '2023-01-01';
```

Hasilnya Andi (2022-03-01) dan Agus (2022-09-05).

🔎 Ada dua hal. Pertama, "tahun 2022" bisa berarti tahun kalender (Januari-Desember) atau tahun buku perusahaan, yang tidak selalu mulai Januari. Kedua, kami sengaja memakai rentang setengah terbuka. Kolom `hired_at` kita bertipe `DATE`, jadi `BETWEEN '2022-01-01' AND '2022-12-31'` juga benar. Tapi kalau kolomnya bertipe timestamp, versi BETWEEN akan melewatkan siapa pun yang tercatat 31 Desember setelah pukul 00:00.

💬 "Mas, 2022 di sini tahun kalender, Januari sampai Desember, kan?"

**Tugas 5**

```sql
SELECT name, dept_id
FROM employees
WHERE dept_id <> 1;
```

Hasilnya Budi, Citra, Agus, Fajar.

🔎 **Eko hilang**, padahal ia jelas bukan anggota Sales. Penyebabnya sama dengan Tugas 2: `dept_id` Eko NULL. Kalau Eko harus ikut, tambahkan `OR dept_id IS NULL`.

💬 "Bu, Eko belum tercatat di departemen mana pun. Apakah ia ikut dihitung sebagai bukan Sales?"

**Tugas 6**

```sql
SELECT name, city, salary
FROM employees
WHERE city IN ('Jakarta', 'Bandung')
  AND salary > 8000;
```

Hasilnya Budi (9000) dan Agus (8500).

🔎 Fajar tinggal di Jakarta, tapi gajinya tidak diketahui, jadi ia tidak lolos. Bisa saja gajinya sebenarnya di atas 8.000. Perhatikan juga bahwa kami memakai `IN`, sehingga tidak perlu tanda kurung untuk OR. Bandingkan dengan Tugas 12.

💬 "Mbak, hasilnya Budi dan Agus. Satu karyawan Jakarta, Fajar, belum tercatat gajinya, jadi belum bisa ditentukan."

**Tugas 7**

```sql
SELECT name
FROM employees
WHERE name ILIKE '%a%';
```

Hasilnya 5 orang: Andi, Ayu, Citra, Agus, Fajar.

🔎 Kalau kamu memakai `LIKE '%a%'`, hasilnya hanya Citra dan Fajar. Di PostgreSQL, `LIKE` membedakan huruf besar dan kecil, sehingga Andi, Ayu, dan Agus yang diawali "A" besar tidak ikut. Permintaan "mengandung huruf a" hampir pasti tidak peduli besar-kecilnya huruf, tapi tetap layak dipastikan.

💬 Biasanya tidak perlu bertanya. Cukup sebutkan bahwa pencarianmu tidak membedakan huruf besar dan kecil.

**Tugas 8**

Terjemahan harfiah dengan `AND`:

```sql
SELECT name
FROM employees
WHERE salary IS NULL AND dept_id IS NULL;
-- 0 baris
```

Hasilnya kosong, karena tidak ada satu orang pun yang gajinya kosong **sekaligus** departemennya kosong.

🔎 Kata "dan" di permintaan ini sebenarnya berarti **dua kelompok**: kelompok yang gajinya kosong, dan kelompok yang departemennya kosong. Dalam SQL, menggabungkan dua kelompok itu memakai `OR`:

```sql
SELECT name, salary, dept_id
FROM employees
WHERE salary IS NULL OR dept_id IS NULL;
-- Eko, Fajar
```

Ini salah satu jebakan bahasa yang paling sering terjadi. Hasil kosong adalah tanda untuk berhenti dan membaca ulang permintaannya.

💬 Tidak perlu bertanya. Tapi saat mengirim hasilnya, sebutkan kenapa masing-masing muncul: "Eko belum punya departemen, Fajar belum punya data gaji."

**Tugas 9**

Penyebabnya: di PostgreSQL, perbandingan teks membedakan huruf besar dan kecil. `'jakarta'` tidak sama dengan `'Jakarta'`. Perbaikannya:

```sql
SELECT name
FROM employees
WHERE LOWER(TRIM(city)) = LOWER(TRIM('jakarta'));
-- Andi, Ayu, Dewi, Fajar
```

🔎 Kami menambahkan `TRIM` karena pengguna juga sering mengetik spasi di awal atau akhir tanpa sadar. Satu catatan untuk tim aplikasi: membungkus kolom dengan fungsi seperti ini bisa membuat index tidak terpakai di tabel besar. Solusinya dibahas di [Section 9](/learn/sql/indexes-explain).

💬 "Penyebabnya perbedaan huruf besar-kecil. Apakah input pengguna juga perlu dirapikan dari spasi?"

**Tugas 10**

```sql
SELECT name, hired_at
FROM employees
WHERE hired_at >= CURRENT_DATE - INTERVAL '1 year';
```

Jika dijalankan pada 28 Oktober 2026, hasilnya **0 baris**.

🔎 Hasil kosong bukan berarti query-mu salah. Cek dulu tanggal masuk terbaru yang ada di data:

```sql
SELECT MAX(hired_at) FROM employees;
-- 2025-08-01
```

Karyawan terbaru masuk 1 Agustus 2025, lebih dari setahun sebelum hari ini. Jadi jawabannya memang nol. Tapi hasil nol untuk perusahaan yang masih berjalan layak dicurigai: mungkin memang tidak ada karyawan baru, atau mungkin data karyawan baru belum dimasukkan ke sistem. Ingat juga bahwa hasil query ini berubah tergantung tanggal kamu menjalankannya.

💬 "Bu, menurut sistem tidak ada karyawan baru dalam setahun terakhir. Yang terakhir masuk Agustus 2025. Apakah data karyawan baru memang sudah lengkap di sistem?"

**Tugas 11**

`= NULL` tidak pernah bernilai TRUE, karena membandingkan apa pun dengan NULL menghasilkan tidak diketahui. Perbaikannya:

```sql
SELECT name FROM employees WHERE salary IS NULL;
-- Fajar
```

**Tugas 12**

`AND` dikerjakan sebelum `OR`, jadi query itu dibaca sebagai "semua orang Jakarta, ditambah orang Bandung yang gajinya di atas 8.000". Hasilnya: Andi, Budi, Ayu, Agus, Dewi, Fajar. Perbaikannya:

```sql
SELECT name FROM employees
WHERE (city = 'Jakarta' OR city = 'Bandung')
  AND salary > 8000;
-- Budi, Agus
```

**Tugas 13**

`dept_id` Eko NULL. "NULL bukan 1 dan bukan 3" bernilai tidak diketahui, jadi Eko tersaring keluar. Hasil query itu hanya Budi, Agus, dan Fajar. Kalau Eko harus ikut:

```sql
SELECT name FROM employees
WHERE dept_id NOT IN (1, 3) OR dept_id IS NULL;
```

**Tugas 14**

`NOT IN (1, NULL)` sama dengan `dept_id <> 1 AND dept_id <> NULL`. Bagian kedua tidak pernah TRUE, sehingga seluruh syarat tidak pernah TRUE, dan tidak ada baris yang lolos. Di sini NULL-nya ditulis langsung, jadi mudah terlihat. Bahayanya muncul saat daftar itu berasal dari query lain yang diam-diam berisi NULL. [Section 5](/learn/sql/subquery-cte) mengajarkan `NOT EXISTS` sebagai jalan keluarnya.

**Tugas 15**

WHERE dikerjakan sebelum SELECT, jadi alias `tahunan` belum ada. Perbaikannya:

```sql
SELECT name, salary * 12 AS tahunan
FROM employees
WHERE salary * 12 > 100000;
-- Budi (108000), Agus (102000)
```

### 11.4 Menilai dirimu sendiri

| Yang dihitung | Cara menghitung |
| --- | --- |
| **Query benar** | Berapa tugas yang query-nya menghasilkan data yang tepat (dari 15) |
| **Keanehan ditemukan sendiri** | Berapa keanehan di Tugas 1-10 yang kamu catat **sebelum** membaca pembahasan |

Perhatian khusus untuk Tugas 2, 5, 8, dan 10. Keempatnya mewakili kesalahan diam-diam yang paling sering terjadi: baris NULL yang hilang tanpa suara, kata "dan" yang sebenarnya berarti "atau", dan hasil kosong yang langsung dipercaya. Kalau kamu melewatkan salah satunya, ulangi Bab 7 sampai benar-benar paham.

| Hasil | Langkah berikutnya |
| --- | --- |
| Query hampir semua benar, keanehan banyak ditemukan | Siap lanjut ke [Section 3](/learn/sql/group-by) |
| Query benar, keanehan sedikit ditemukan | Ulangi latihan besok, dengan pertanyaan "siapa yang tersaring keluar?" di setiap hasil |
| Query banyak yang salah | Baca ulang Bab 3, 4, dan 7, lalu coba lagi |

## Bab 12: Jelaskan dengan kata-katamu

Bayangkan rekan baru di timmu bertanya hal-hal berikut. Jawab dengan suara, satu sampai tiga kalimat, tanpa melihat catatan. Setelah itu, bandingkan dengan contoh jawaban.

| Pertanyaan rekan baru | Contoh jawaban |
| --- | --- |
| "WHERE itu fungsinya apa?" | Menyaring baris berdasarkan syarat. Hanya baris yang syaratnya bernilai TRUE yang ikut ke hasil. |
| "Kenapa `= NULL` nggak jalan?" | Karena NULL berarti tidak diketahui, jadi perbandingan apa pun dengan NULL hasilnya juga tidak diketahui, bukan TRUE. Harus pakai `IS NULL`. |
| "NULL, nol, sama teks kosong itu beda?" | Beda. Nol dan teks kosong adalah nilai yang diketahui. NULL berarti nilainya belum diketahui atau tidak ada. |
| "Logika tiga nilai itu apa?" | Syarat bisa TRUE, FALSE, atau tidak diketahui. Misalnya `FALSE AND NULL` hasilnya FALSE, tapi `TRUE AND NULL` hasilnya tidak diketahui. WHERE hanya meloloskan TRUE. |
| "Kenapa NOT IN bisa bahaya?" | Kalau daftarnya berisi NULL, NOT IN tidak meloloskan satu baris pun. Lebih aman memakai NOT EXISTS. |
| "AND sama OR mana yang duluan?" | NOT, lalu AND, lalu OR. Karena itu, campuran AND dan OR sebaiknya selalu diberi tanda kurung. |
| "IN sama OR bedanya apa?" | Untuk satu kolom hasilnya sama. IN lebih ringkas, lebih mudah dibaca, dan tidak terkena masalah urutan AND/OR. PostgreSQL bahkan mengubahnya menjadi `= ANY`. |
| "BETWEEN itu termasuk ujungnya?" | Ya, kedua ujung termasuk. Untuk kolom timestamp, lebih aman memakai `>= awal AND < awal periode berikutnya`. |
| "`%` sama `_` di LIKE bedanya apa?" | `%` mewakili berapa pun karakter, termasuk nol. `_` mewakili tepat satu karakter. |
| "Gimana cari teks tanpa peduli huruf besar-kecil?" | Di PostgreSQL pakai `ILIKE`. Cara umum di semua database: `LOWER(kolom) LIKE 'pola'`. |
| "Kenapa filter pakai fungsi di kolom bisa lambat?" | Fungsi di kolom membuat database tidak bisa memakai index biasa, jadi ia harus membaca semua baris. Rentang seperti `>= ... AND < ...` bisa memakai index. |
| "COALESCE itu buat apa?" | Mengembalikan nilai pertama yang bukan NULL dari daftar, biasanya untuk memberi nilai cadangan. |

## Penutup

Kamu sekarang bisa memilih kolom ([Section 1](/learn/sql/select)) dan memilih baris (Section 2). Dua kemampuan ini sudah cukup untuk melayani sebagian besar permintaan data sehari-hari.

**Checklist sebelum lanjut.** Pastikan kamu bisa melakukan semua ini **tanpa melihat catatan**:

- [ ] Menulis WHERE dengan `=`, `<>`, `>`, `>=`, `<`, `<=` untuk angka, teks, dan tanggal.
- [ ] Menggabungkan syarat dengan AND dan OR, dan selalu memakai kurung saat mencampurnya.
- [ ] Mengubah "Jakarta dan Bandung" menjadi `IN ('Jakarta', 'Bandung')`.
- [ ] Memakai BETWEEN dan tahu bahwa ia inklusif.
- [ ] Menulis pola LIKE untuk diawali, diakhiri, dan mengandung.
- [ ] Mencari teks tanpa peduli huruf besar/kecil.
- [ ] Memakai `IS NULL` dan `IS NOT NULL`, dan tidak pernah menulis `= NULL`.
- [ ] Menjelaskan kenapa `<>` dan `NOT IN` membuang baris NULL, dan cara mengikutsertakannya.
- [ ] Menjelaskan jebakan NOT IN dengan NULL di dalam daftar.
- [ ] Memfilter satu tahun atau satu bulan dengan pola rentang setengah terbuka.
- [ ] Memeriksa setiap hasil dengan lima pertanyaan ketelitian sebelum mengirimkannya.

**Rutinitas harian (15 menit):** tulis ulang Bab 10 dari ingatan, lalu kerjakan ulang Tugas 2, 5, 8, dan 12 tanpa melihat pembahasan.

**Berikutnya, [Section 3](/learn/sql/group-by): agregasi.** Sejauh ini setiap baris hasil mewakili satu karyawan. Di [Section 3](/learn/sql/group-by) kamu akan belajar meringkas banyak baris menjadi satu angka: berapa jumlah karyawan, berapa total dan rata-rata gaji, berapa karyawan per departemen. Di sana kamu akan bertemu `COUNT`, `SUM`, `AVG`, `GROUP BY`, dan `HAVING`, serta melihat bagaimana NULL kembali berperan: `COUNT(*)` dan `COUNT(salary)` memberi hasil berbeda untuk data kita, dan kamu akan tahu persis kenapa.

### Catatan sumber

Perilaku NULL dan logika tiga nilai (termasuk tabel kebenaran AND/OR/NOT, `IS DISTINCT FROM`, dan `BETWEEN` yang inklusif) merujuk pada dokumentasi PostgreSQL bab Functions and Operators, serta urutan pemrosesan SELECT pada dokumentasi PostgreSQL, yang tercantum di daftar sumber halaman [Cheat Sheet](/learn/sql/cheatsheet) (S10 dan S15). Penjelasan bahwa fungsi pada kolom di WHERE menghalangi pemakaian index merujuk pada *Use The Index, Luke* (S16). Konsekuensi `NOT IN` dengan NULL diturunkan dari tabel kebenaran tersebut. Perilaku khusus MySQL dan SQL Server (kepekaan huruf bawaan, `YEAR()`, `CURDATE()`, `IFNULL`, `ISNULL`, operator `<=>`, dan `IS DISTINCT FROM` di SQL Server 2022) berasal dari pengetahuan umum dan belum diverifikasi ulang ke manual masing-masing di sesi ini; cek manual database yang kamu pakai bila ragu. Penjelasan "Di balik layar" (Filter dan `Rows Removed by Filter` di EXPLAIN, `= ANY` untuk IN, penguraian BETWEEN, operator `~~`/`~~*`, dan null bitmap) diverifikasi langsung di PostgreSQL 16 dan merujuk pada dokumentasi resmi PostgreSQL. Gaya penulisan mengikuti *Pedoman Gaya Penulisan Kursus SQL*.
