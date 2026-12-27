---
title: "Aggregation & GROUP BY"
description: "COUNT, SUM, AVG, MIN, MAX, GROUP BY, HAVING, dan agregasi bersyarat."
---

Sampai [Section 2](/learn/sql/where), setiap baris hasil query-mu mewakili satu karyawan. Tapi pertanyaan yang paling sering datang dari atasan justru bukan daftar orang. Coba dengarkan:

- "Ada berapa karyawan kita?"
- "Berapa total gaji per bulan?"
- "Rata-rata gaji di tiap departemen berapa?"
- "Kota mana yang karyawannya paling banyak?"

Semua pertanyaan itu meminta **angka hasil meringkas banyak baris**. Itulah agregasi, dan hampir semua laporan di perusahaan dibangun di atasnya. Di section ini kami juga akan menunjukkan bagaimana database menghitung ringkasan itu di balik layar, termasuk dua cara berbeda yang dipakainya untuk mengelompokkan data.

## Sebelum mulai

### Peta seri

Halaman ini adalah section 3 dari seri [Learn SQL](/learn/sql/). Daftar lengkapnya ada di halaman ringkasan seri.

### Yang akan kamu kuasai

Setelah section ini, kamu bisa:

1. Meringkas data dengan `COUNT`, `SUM`, `AVG`, `MIN`, dan `MAX`.
2. Membedakan `COUNT(*)`, `COUNT(kolom)`, dan `COUNT(DISTINCT kolom)`.
3. Menghitung ringkasan per kelompok dengan `GROUP BY`.
4. Menyaring kelompok dengan `HAVING`, dan tahu kapan memakai `WHERE` atau `HAVING`.
5. Membuat beberapa hitungan sekaligus dalam satu baris, termasuk persentase.
6. Menghindari angka ringkasan yang diam-diam salah karena NULL.

### Cara belajar dengan halaman ini

Alurnya sama dengan section sebelumnya: kenapa penting, konsep, bentuk penulisan, contoh, 🔍 di balik layar, ⚠️ jebakan, dan 📌 wajib ingat. Setiap selesai satu bab, tutup halaman ini dan tulis ulang contohnya dari ingatan.

**Waktu yang dibutuhkan:** 90-120 menit membaca dan mencoba, ditambah 45-60 menit latihan.

**Bekal yang dibutuhkan:** `SELECT`, `WHERE`, `ORDER BY`, `LIMIT`, dan cara kerja NULL dari [Section 1](/learn/sql/select) dan 2.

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

Keanehan di data ini akan memengaruhi angka ringkasan dengan cara yang mudah terlewat:

- **Fajar** tidak punya data gaji, sehingga ia ikut dihitung sebagai karyawan, tapi tidak ikut dihitung dalam total dan rata-rata gaji.
- **Eko** tidak punya departemen, sehingga ia membentuk kelompok NULL sendiri.
- **Ayu** dan **Dewi** bergaji sama, berguna untuk mencari nilai yang kembar.
- **Finance** tidak punya karyawan, sehingga tidak akan pernah muncul saat kita mengelompokkan tabel `employees`.

## Bab 1: Memahami agregasi

### 1.1 Apa itu agregasi?

**Konsep.** Agregasi adalah proses **meringkas banyak baris menjadi satu nilai**. Fungsi yang melakukannya disebut **fungsi agregat** (aggregate function).

**Analogi rapat kelas.** Wali kelas tidak membacakan nilai 40 siswa satu per satu saat rapat dengan kepala sekolah. Ia cukup menyebut: "jumlah siswa 40, rata-rata nilai 78, nilai tertinggi 98, terendah 52." Empat angka itu adalah hasil agregasi dari 40 baris data.

Kalau di Excel, ini seperti memakai rumus `=COUNT()`, `=SUM()`, `=AVERAGE()`, `=MIN()`, `=MAX()` di bawah sebuah kolom.

### 1.2 Perubahan cara berpikir: dari baris ke ringkasan

Ini konsep yang paling penting di seluruh section, jadi pahami baik-baik sebelum lanjut.

Tanpa agregasi, **satu baris hasil = satu baris data**:

```sql
SELECT name, salary FROM employees;
-- 8 baris hasil, satu per karyawan
```

Dengan agregasi tanpa GROUP BY, **seluruh tabel diringkas menjadi satu baris**:

```sql
SELECT COUNT(*) FROM employees;
-- 1 baris hasil: 8
```

Dengan GROUP BY, **setiap kelompok diringkas menjadi satu baris**:

```sql
SELECT city, COUNT(*) FROM employees GROUP BY city;
-- 4 baris hasil, satu per kota
```

Begitu kamu memakai fungsi agregat, setiap baris hasil tidak lagi mewakili satu karyawan. Ia mewakili **sekelompok karyawan**. Dari sinilah muncul aturan GROUP BY yang terkenal (Bab 3.3): kamu tidak bisa menampilkan `name` di samping `COUNT(*)`, karena satu baris ringkasan mewakili banyak nama sekaligus. Nama yang mana yang harus ditampilkan?

🔍 **Di balik layar: database menyimpan "wadah sementara" untuk setiap agregat**
Saat menjalankan `SELECT COUNT(*) FROM employees`, executor membaca tabel dari awal sampai akhir sekali saja. Ia tidak menyimpan semua baris di memori. Ia hanya menyimpan satu wadah kecil berisi angka sementara, lalu memperbaruinya setiap kali satu baris lewat: COUNT menambah satu, SUM menambahkan nilainya, MAX mengganti angka kalau ketemu yang lebih besar. Setelah baris terakhir lewat, isi wadah itulah jawabannya. Di `EXPLAIN`, langkah ini muncul sebagai simpul bernama `Aggregate` yang duduk di atas `Seq Scan`.

> 📌 **Wajib ingat (Bab 1)**
> - Agregasi = meringkas **banyak baris menjadi satu nilai**.
> - Tanpa GROUP BY: **seluruh tabel → 1 baris**.
> - Dengan GROUP BY: **setiap kelompok → 1 baris**.

## Bab 2: Lima fungsi agregat utama

### 2.1 Daftar fungsi

| Fungsi | Arti | Bisa untuk | Excel |
| --- | --- | --- | --- |
| `COUNT()` | menghitung jumlah baris/nilai | semua tipe | `COUNT` / `COUNTA` |
| `SUM()` | menjumlahkan | angka | `SUM` |
| `AVG()` | rata-rata | angka | `AVERAGE` |
| `MIN()` | nilai terkecil | angka, teks, tanggal | `MIN` |
| `MAX()` | nilai terbesar | angka, teks, tanggal | `MAX` |

**Contoh: semua sekaligus.**

```sql
SELECT COUNT(*)     AS jumlah_karyawan,
       SUM(salary)  AS total_gaji,
       AVG(salary)  AS rata_gaji,
       MIN(salary)  AS gaji_terendah,
       MAX(salary)  AS gaji_tertinggi
FROM employees;
```

| jumlah_karyawan | total_gaji | rata_gaji | gaji_terendah | gaji_tertinggi |
| --- | --- | --- | --- | --- |
| 8 | 48000 | 6857.14... | 4500 | 9000 |

Periksa angkanya dengan data: total gaji 6000 + 9000 + 7500 + 5000 + 8500 + 7500 + 4500 = **48000** (Fajar tidak ikut karena NULL). Rata-rata = 48000 ÷ **7** = 6857,14, bukan 48000 ÷ 8. Kenapa dibagi 7? Jawabannya ada di Bab 2.4, dan itu salah satu poin terpenting section ini.

### 2.2 COUNT: tiga bentuk yang wajib dibedakan

`COUNT` punya tiga bentuk dengan arti berbeda. Salah memilih bentuk adalah penyebab paling umum angka laporan yang meleset.

| Bentuk | Menghitung | Hasil dari data contoh |
| --- | --- | --- |
| `COUNT(*)` | **semua baris**, termasuk yang berisi NULL | 8 |
| `COUNT(salary)` | baris yang kolom `salary`-nya **bukan NULL** | 7 (Fajar tidak dihitung) |
| `COUNT(dept_id)` | baris yang `dept_id`-nya bukan NULL | 7 (Eko tidak dihitung) |
| `COUNT(DISTINCT city)` | **nilai unik** yang bukan NULL | 4 (Jakarta, Bandung, Surabaya, Medan) |
| `COUNT(DISTINCT dept_id)` | nilai unik departemen, NULL tidak dihitung | 3 (1, 2, 3) |

```sql
SELECT COUNT(*)                AS semua_baris,
       COUNT(salary)           AS gaji_terisi,
       COUNT(dept_id)          AS punya_departemen,
       COUNT(DISTINCT city)    AS jumlah_kota,
       COUNT(DISTINCT dept_id) AS jumlah_departemen
FROM employees;
```

| semua_baris | gaji_terisi | punya_departemen | jumlah_kota | jumlah_departemen |
| --- | --- | --- | --- | --- |
| 8 | 7 | 7 | 4 | 3 |

**Cara mudah mengingatnya:**

- `COUNT(*)` bertanya: "**ada berapa baris?**"
- `COUNT(kolom)` bertanya: "**ada berapa baris yang kolom ini terisi?**"
- `COUNT(DISTINCT kolom)` bertanya: "**ada berapa nilai berbeda di kolom ini?**"

Kegunaan praktis `COUNT(kolom)`: mengukur kelengkapan data. `COUNT(*) - COUNT(salary)` = 1 berarti ada satu karyawan yang gajinya belum diisi.

`COUNT(1)` sering kamu temui di query orang lain. Hasilnya sama dengan `COUNT(*)`, karena angka 1 tidak pernah NULL. Tidak ada perbedaan kecepatan yang berarti di database modern; pakai `COUNT(*)` karena lebih jelas maksudnya.

🔍 **Di balik layar: `COUNT(*)` tidak membaca isi kolom**
Coba jalankan `EXPLAIN SELECT COUNT(*) FROM employees;`. Di baris `Seq Scan` kamu akan melihat `width=0`. Artinya, PostgreSQL tidak mengambil isi kolom mana pun. Ia cukup tahu bahwa barisnya ada. Sebaliknya, `COUNT(salary)` harus membuka kolom `salary` di setiap baris untuk memeriksa apakah isinya NULL. Itulah sebabnya kedua bentuk ini bisa memberi angka berbeda: yang satu menghitung keberadaan baris, yang lain menghitung keberadaan nilai.

⚠️ `COUNT(DISTINCT a, b)` (dua kolom) tidak diterima di semua database. Untuk menghitung kombinasi unik, pakai subquery ([Section 5](/learn/sql/subquery-cte)): `SELECT COUNT(*) FROM (SELECT DISTINCT a, b FROM tabel) t;`

### 2.3 SUM, MIN, MAX

**SUM** menjumlahkan nilai angka.

```sql
SELECT SUM(salary) AS total_gaji
FROM employees
WHERE city = 'Jakarta';
-- 21000  (Andi 6000 + Ayu 7500 + Dewi 7500; Fajar NULL diabaikan)
```

**MIN dan MAX** bekerja untuk angka, tanggal, **dan teks**.

```sql
SELECT MIN(hired_at) AS paling_lama,
       MAX(hired_at) AS paling_baru,
       MIN(name)     AS nama_pertama_abjad,
       MAX(name)     AS nama_terakhir_abjad
FROM employees;
```

| paling_lama | paling_baru | nama_pertama_abjad | nama_terakhir_abjad |
| --- | --- | --- | --- |
| 2020-11-20 | 2025-08-01 | Agus | Fajar |

Untuk tanggal, MIN = paling lama, MAX = paling baru. Untuk teks, MIN = paling awal di abjad.

⚠️ **MAX memberi nilainya, bukan orangnya.** `SELECT MAX(salary) FROM employees` menghasilkan `9000`, bukan "Budi". Untuk mendapatkan nama orang dengan gaji tertinggi, kamu butuh `ORDER BY ... LIMIT 1` ([Section 1](/learn/sql/select)) atau subquery `WHERE salary = (SELECT MAX(salary) FROM employees)` ([Section 5](/learn/sql/subquery-cte)). Menulis `SELECT name, MAX(salary) FROM employees` justru error (Bab 3.3).

### 2.4 AVG dan NULL: kenapa dibagi 7, bukan 8

**Aturan utama:** semua fungsi agregat **kecuali `COUNT(*)`** mengabaikan NULL.

Saat menghitung `AVG(salary)`, database:

1. Membuang baris yang `salary`-nya NULL (Fajar).
2. Menjumlahkan sisanya: 48000.
3. Membagi dengan **jumlah nilai yang tersisa**: 7.

Hasilnya 6857,14. Ini setara dengan `SUM(salary) / COUNT(salary)`, **bukan** `SUM(salary) / COUNT(*)`.

Apakah itu benar? Tergantung maksud pertanyaan, sama seperti jebakan NULL di [Section 2](/learn/sql/where):

| Maksud | Query | Hasil |
| --- | --- | --- |
| Rata-rata gaji dari karyawan yang **datanya ada** | `AVG(salary)` | 6857,14 |
| Rata-rata dengan gaji kosong **dianggap 0** | `AVG(COALESCE(salary, 0))` | 6000 |

Dalam kebanyakan kasus nyata, `AVG(salary)` yang benar, karena gaji Fajar bukan nol, melainkan belum diketahui. Menganggapnya nol akan menurunkan rata-rata secara keliru. Tetapi bila peminta berkata "anggap yang kosong bernilai 0", pakai COALESCE. Kalau ragu, tanyakan, dan sebutkan dari berapa orang rata-rata itu dihitung.

**Membulatkan rata-rata.** AVG sering menghasilkan desimal panjang. Pakai `ROUND`:

```sql
SELECT ROUND(AVG(salary), 2) AS rata_gaji
FROM employees;
-- 6857.14
```

⚠️ **Jebakan AVG bilangan bulat di SQL Server.** Di SQL Server, AVG dari kolom bertipe INT menghasilkan INT (desimal dibuang). Rata-rata 2 dan 3 menjadi 2, bukan 2,5. Solusinya `AVG(kolom * 1.0)`. Di PostgreSQL dan MySQL, AVG dari bilangan bulat sudah menghasilkan desimal.

🔍 **Di balik layar: AVG menyimpan dua angka sekaligus**
Wadah sementara untuk AVG berisi dua angka: jumlah nilai dan banyaknya nilai. Setiap baris yang gajinya terisi menambah keduanya. Baris yang gajinya NULL dilewati begitu saja, tanpa menyentuh wadah. Di akhir, PostgreSQL membagi jumlah dengan banyaknya: 48.000 ÷ 7 = 6.857,14. Fajar tidak pernah masuk ke wadah, sehingga ia tidak ikut menambah pembagi.

### 2.5 Agregat pada tabel atau hasil filter yang kosong

Apa yang terjadi kalau tidak ada baris yang cocok?

```sql
SELECT COUNT(*)    AS jumlah,
       SUM(salary) AS total,
       AVG(salary) AS rata,
       MAX(salary) AS tertinggi
FROM employees
WHERE city = 'Bali';
```

| jumlah | total | rata | tertinggi |
| --- | --- | --- | --- |
| 0 | NULL | NULL | NULL |

- `COUNT` menghasilkan **0**, karena memang tidak ada yang dihitung.
- `SUM`, `AVG`, `MIN`, `MAX` menghasilkan **NULL**, karena tidak ada nilai untuk dijumlahkan atau dibandingkan.

⚠️ Jebakan di laporan: total penjualan cabang yang tidak berjualan tampil sebagai NULL (kosong), bukan 0. Kalau laporan harus menampilkan 0:

```sql
SELECT COALESCE(SUM(salary), 0) AS total
FROM employees
WHERE city = 'Bali';
-- 0
```

Perhatikan juga: query agregat tanpa GROUP BY **selalu menghasilkan tepat 1 baris**, walaupun datanya kosong.

### 2.6 Agregat dari ekspresi

Fungsi agregat bisa menerima perhitungan, bukan hanya kolom.

```sql
SELECT SUM(salary * 12)       AS total_gaji_setahun,
       AVG(salary * 1.1)      AS rata_jika_naik_10_persen,
       MAX(LENGTH(name))      AS nama_terpanjang
FROM employees;
-- 576000, 7542.857..., 5
```

> 📌 **Wajib ingat (Bab 2)**
> ```sql
> SELECT COUNT(*), COUNT(kolom), COUNT(DISTINCT kolom),
>        SUM(kolom), AVG(kolom), MIN(kolom), MAX(kolom)
> FROM tabel;
> ```
> - `COUNT(*)` = semua baris. `COUNT(kolom)` = yang **bukan NULL**. `COUNT(DISTINCT kolom)` = nilai unik bukan NULL.
> - **Semua agregat kecuali `COUNT(*)` mengabaikan NULL.**
> - `AVG(x)` = `SUM(x) / COUNT(x)`, bukan dibagi `COUNT(*)`.
> - Data kosong: `COUNT` = 0, yang lain = **NULL**. Pakai `COALESCE(SUM(x), 0)`.
> - `MAX(salary)` memberi **nilai**, bukan nama orangnya.
> - Bulatkan: `ROUND(AVG(x), 2)`.

## Bab 3: GROUP BY, meringkas per kelompok

### 3.1 Apa itu GROUP BY?

**Konsep.** Fungsi agregat tanpa GROUP BY meringkas seluruh tabel menjadi satu baris. `GROUP BY` memecah tabel menjadi **kelompok-kelompok** berdasarkan nilai satu kolom (atau lebih), lalu fungsi agregat dihitung **terpisah untuk setiap kelompok**.

**Analogi menyortir surat.** Bayangkan tukang pos menerima tumpukan 8 surat. Ia menyortirnya ke dalam kotak berdasarkan kota tujuan: satu kotak untuk Jakarta, satu untuk Bandung, dan seterusnya. Setelah tersortir, ia menghitung isi setiap kotak. GROUP BY adalah proses menyortir ke dalam kotak, dan COUNT adalah menghitung isi tiap kotak.

**Syntax:**

```sql
SELECT kolom_kelompok, FUNGSI_AGREGAT(kolom)
FROM tabel
GROUP BY kolom_kelompok;
```

### 3.2 Melihat GROUP BY bekerja langkah demi langkah

**Permintaan:** berapa jumlah karyawan di setiap kota?

```sql
SELECT city, COUNT(*) AS jumlah
FROM employees
GROUP BY city;
```

**Langkah 1: database menyortir baris ke dalam kelompok berdasarkan `city`.**

| Kelompok (city) | Anggota | salary anggota |
| --- | --- | --- |
| Bandung | Budi, Agus | 9000, 8500 |
| Jakarta | Andi, Ayu, Dewi, Fajar | 6000, 7500, 7500, NULL |
| Medan | Eko | 4500 |
| Surabaya | Citra | 5000 |

**Langkah 2: fungsi agregat dihitung untuk setiap kelompok, dan setiap kelompok menjadi satu baris.**

| city | jumlah |
| --- | --- |
| Bandung | 2 |
| Jakarta | 4 |
| Medan | 1 |
| Surabaya | 1 |

8 baris data menjadi 4 baris hasil, satu per kota. Total `jumlah` = 2 + 4 + 1 + 1 = 8, sama dengan jumlah karyawan. Ini cara cepat mengecek GROUP BY-mu tidak kehilangan baris.

**Beberapa agregat sekaligus per kelompok:**

```sql
SELECT city,
       COUNT(*)              AS jumlah,
       COUNT(salary)         AS gaji_terisi,
       SUM(salary)           AS total_gaji,
       ROUND(AVG(salary), 2) AS rata_gaji,
       MIN(salary)           AS terendah,
       MAX(salary)           AS tertinggi
FROM employees
GROUP BY city
ORDER BY city;
```

| city | jumlah | gaji_terisi | total_gaji | rata_gaji | terendah | tertinggi |
| --- | --- | --- | --- | --- | --- | --- |
| Bandung | 2 | 2 | 17500 | 8750.00 | 8500 | 9000 |
| Jakarta | 4 | 3 | 21000 | 7000.00 | 6000 | 7500 |
| Medan | 1 | 1 | 4500 | 4500.00 | 4500 | 4500 |
| Surabaya | 1 | 1 | 5000 | 5000.00 | 5000 | 5000 |

Perhatikan Jakarta: `jumlah` 4 tetapi `gaji_terisi` 3, dan rata-ratanya 21000 ÷ **3** = 7000, karena Fajar (NULL) diabaikan oleh AVG.

🔍 **Di balik layar: dua cara database membentuk kelompok**
PostgreSQL punya dua cara untuk GROUP BY, dan planner memilih yang diperkirakan lebih murah.

**Cara 1: HashAggregate.** Executor membaca baris satu per satu, lalu memasukkannya ke "laci" sesuai kotanya. Setiap laci punya wadah agregatnya sendiri. Setelah semua baris dibaca, setiap laci menjadi satu baris hasil. Cara ini cepat, tapi butuh memori untuk semua laci.

```
HashAggregate
  Group Key: city
  ->  Seq Scan on employees
```

**Cara 2: GroupAggregate.** Executor mengurutkan semua baris berdasarkan kota dulu, sehingga baris sekota berdampingan. Lalu ia menyapu dari atas: selama kotanya sama, tambahkan ke wadah; begitu kotanya berganti, kirim hasil kelompok sebelumnya dan mulai wadah baru.

```
GroupAggregate
  Group Key: city
  ->  Sort
        Sort Key: city
        ->  Seq Scan on employees
```

Cara kedua tampak lebih repot, tapi menjadi pilihan bagus kalau datanya sudah urut, misalnya karena ada index. Inilah salah satu alasan index bisa mempercepat laporan, seperti yang akan kamu lihat di [Section 9](/learn/sql/indexes-explain). Cara pertama juga menjelaskan kenapa hasil GROUP BY tanpa ORDER BY bisa keluar dalam urutan acak: urutan laci tidak sama dengan urutan abjad.

### 3.3 Aturan emas GROUP BY (sumber error nomor satu)

> **Setiap kolom di SELECT harus ada di GROUP BY, atau dibungkus fungsi agregat.**

Contoh pelanggaran:

```sql
SELECT city, name, COUNT(*)
FROM employees
GROUP BY city;
-- ERROR: column "employees.name" must appear in the GROUP BY clause
--        or be used in an aggregate function
```

Kenapa error? Kelompok Jakarta berisi empat nama: Andi, Ayu, Dewi, Fajar. Hasilnya hanya satu baris untuk Jakarta. Nama mana yang harus ditulis di baris itu? Database tidak bisa memutuskan, jadi ia menolak.

Tiga cara memperbaikinya, tergantung maksudmu:

```sql
-- 1. Nama memang tidak dibutuhkan: hapus dari SELECT
SELECT city, COUNT(*) FROM employees GROUP BY city;

-- 2. Ingin kelompok per kota DAN per nama: tambahkan ke GROUP BY
--    (hasilnya kembali satu baris per karyawan, jarang berguna)
SELECT city, name, COUNT(*) FROM employees GROUP BY city, name;

-- 3. Ingin semua nama dalam satu sel: pakai fungsi agregat teks (PostgreSQL)
SELECT city, COUNT(*), STRING_AGG(name, ', ' ORDER BY name) AS anggota
FROM employees
GROUP BY city;
```

Hasil cara 3:

| city | count | anggota |
| --- | --- | --- |
| Bandung | 2 | Agus, Budi |
| Jakarta | 4 | Andi, Ayu, Dewi, Fajar |
| Medan | 1 | Eko |
| Surabaya | 1 | Citra |

`STRING_AGG` adalah fungsi PostgreSQL dan SQL Server (2017+). MySQL memakai `GROUP_CONCAT(name ORDER BY name SEPARATOR ', ')`.

⚠️ **Catatan MySQL.** MySQL versi lama (atau dengan pengaturan `ONLY_FULL_GROUP_BY` dimatikan) tidak menolak query pelanggaran tadi. Ia diam-diam memilih **salah satu nama secara acak**. Query terlihat berhasil, tetapi hasilnya tidak bisa dipercaya. Jangan pernah mengandalkan perilaku ini. Ikuti aturan emas di semua database.

**Catatan lanjutan (PostgreSQL):** jika kamu GROUP BY **primary key** sebuah tabel, PostgreSQL mengizinkan kolom lain dari tabel itu di SELECT, karena primary key sudah menjamin satu baris. Misalnya `GROUP BY e.id` lalu `SELECT e.id, e.name, ...`. Ini berguna saat JOIN ([Section 4](/learn/sql/join)). Untuk sekarang, cukup ikuti aturan emas.

### 3.4 GROUP BY dan NULL: NULL membentuk satu kelompok

**Permintaan:** rata-rata gaji per departemen.

```sql
SELECT dept_id,
       COUNT(*)              AS jumlah,
       ROUND(AVG(salary), 2) AS rata_gaji
FROM employees
GROUP BY dept_id
ORDER BY dept_id;
```

| dept_id | jumlah | rata_gaji |
| --- | --- | --- |
| 1 | 3 | 7000.00 |
| 2 | 3 | 8750.00 |
| 3 | 1 | 5000.00 |
| NULL | 1 | 4500.00 |

Dua hal penting:

1. **Semua NULL dikumpulkan dalam satu kelompok.** Eko, satu-satunya tanpa departemen, membentuk baris `dept_id = NULL`. Untuk GROUP BY (seperti DISTINCT), semua NULL dianggap sama. Ini berbeda dari WHERE, di mana `NULL = NULL` tidak bernilai TRUE.
2. **Departemen 2** berisi 3 orang (Budi, Agus, Fajar) tetapi rata-ratanya (9000 + 8500) ÷ 2 = 8750, karena Fajar tidak punya gaji.

Kalau kelompok NULL tidak diinginkan, buang dengan WHERE sebelum mengelompokkan:

```sql
SELECT dept_id, COUNT(*) AS jumlah
FROM employees
WHERE dept_id IS NOT NULL
GROUP BY dept_id;
-- 1: 3, 2: 3, 3: 1  (Eko tidak ikut)
```

Departemen 4 (Finance) **tidak muncul sama sekali**, karena GROUP BY hanya membentuk kelompok dari nilai yang **ada** di tabel `employees`, dan tidak ada karyawan dengan `dept_id = 4`. Menampilkan departemen yang jumlah karyawannya nol membutuhkan LEFT JOIN dengan tabel `departments` ([Section 4](/learn/sql/join)). Permintaan seperti ini sangat sering muncul.

### 3.5 GROUP BY beberapa kolom

**Konsep.** GROUP BY dengan dua kolom membuat kelompok untuk **setiap kombinasi unik** kedua kolom itu, mirip DISTINCT pada beberapa kolom ([Section 1](/learn/sql/select), Bab 7.5).

```sql
SELECT dept_id, city, COUNT(*) AS jumlah
FROM employees
GROUP BY dept_id, city
ORDER BY dept_id, city;
```

| dept_id | city | jumlah |
| --- | --- | --- |
| 1 | Jakarta | 3 |
| 2 | Bandung | 2 |
| 2 | Jakarta | 1 |
| 3 | Surabaya | 1 |
| NULL | Medan | 1 |

Departemen 2 terpecah menjadi dua kelompok: Bandung (Budi, Agus) dan Jakarta (Fajar). Urutan kolom di GROUP BY tidak memengaruhi hasil kelompoknya; `GROUP BY city, dept_id` menghasilkan kelompok yang sama. Yang menentukan urutan tampilan adalah ORDER BY.

### 3.6 GROUP BY ekspresi: per tahun, per bulan

Kamu bisa mengelompokkan berdasarkan hasil perhitungan, bukan hanya kolom mentah. Paling sering dipakai untuk tanggal.

**Permintaan:** berapa karyawan yang masuk setiap tahun?

```sql
SELECT EXTRACT(YEAR FROM hired_at) AS tahun,
       COUNT(*) AS jumlah
FROM employees
GROUP BY EXTRACT(YEAR FROM hired_at)
ORDER BY tahun;
```

| tahun | jumlah |
| --- | --- |
| 2020 | 1 |
| 2021 | 1 |
| 2022 | 2 |
| 2023 | 1 |
| 2024 | 1 |
| 2025 | 2 |

Untuk per bulan, PostgreSQL punya `DATE_TRUNC` yang memotong tanggal ke awal bulan:

```sql
SELECT DATE_TRUNC('month', hired_at) AS bulan, COUNT(*)
FROM employees
GROUP BY DATE_TRUNC('month', hired_at)
ORDER BY bulan;
-- 2020-11-01, 2021-07-01, 2022-03-01, ... masing-masing 1
```

Ini pola yang sangat sering dipakai untuk laporan penjualan bulanan. Di MySQL: `DATE_FORMAT(hired_at, '%Y-%m')`; di SQL Server: `FORMAT(hired_at, 'yyyy-MM')` atau `DATEFROMPARTS(YEAR(d), MONTH(d), 1)`.

**Bolehkah memakai alias di GROUP BY?** Di contoh di atas, ekspresinya ditulis ulang di GROUP BY. PostgreSQL dan MySQL sebenarnya mengizinkan alias (`GROUP BY tahun`) atau nomor kolom (`GROUP BY 1`), tetapi **SQL Server tidak**. Menulis ulang ekspresinya selalu aman.

### 3.7 Mengurutkan hasil GROUP BY

ORDER BY bisa memakai kolom kelompok, alias, atau fungsi agregat langsung.

**Permintaan:** kota dengan karyawan terbanyak di urutan pertama.

```sql
SELECT city, COUNT(*) AS jumlah
FROM employees
GROUP BY city
ORDER BY jumlah DESC, city;
```

| city | jumlah |
| --- | --- |
| Jakarta | 4 |
| Bandung | 2 |
| Medan | 1 |
| Surabaya | 1 |

Tie-breaker `city` membuat Medan selalu sebelum Surabaya (keduanya 1). `ORDER BY COUNT(*) DESC` juga sah.

**Top 1 kelompok:** tambahkan `LIMIT 1` untuk "kota dengan karyawan terbanyak" (Jakarta). Hati-hati: bila ada dua kota sama-sama terbanyak, LIMIT 1 hanya menampilkan salah satunya. Menangani nilai kembar di kelompok teratas dibahas di [Section 5](/learn/sql/subquery-cte) dan 7.

### 3.8 GROUP BY tanpa agregat = DISTINCT

```sql
SELECT city FROM employees GROUP BY city;
-- sama hasilnya dengan
SELECT DISTINCT city FROM employees;
```

Keduanya menghasilkan daftar kota unik. Pakai DISTINCT bila tujuanmu hanya membuang duplikat, dan GROUP BY bila kamu menghitung sesuatu per kelompok. Maksudnya jadi lebih jelas.

> 📌 **Wajib ingat (Bab 3)**
> ```sql
> SELECT kolom_kelompok, COUNT(*), AVG(kolom)
> FROM tabel
> GROUP BY kolom_kelompok
> ORDER BY COUNT(*) DESC;
> ```
> - **Aturan emas: kolom di SELECT harus ada di GROUP BY atau dibungkus agregat.**
> - NULL **membentuk satu kelompok**. Buang dengan `WHERE kolom IS NOT NULL` bila tidak diinginkan.
> - Kelompok hanya terbentuk dari nilai yang **ada**; kelompok kosong (Finance) butuh JOIN.
> - GROUP BY beberapa kolom = kelompok per **kombinasi**.
> - Per tahun: `GROUP BY EXTRACT(YEAR FROM tgl)`. Per bulan (PG): `GROUP BY DATE_TRUNC('month', tgl)`.
> - Cek cepat: jumlah total COUNT semua kelompok = jumlah baris awal.

## Bab 4: HAVING, memfilter kelompok

### 4.1 Kenapa butuh HAVING?

**Permintaan:** tampilkan kota yang karyawannya minimal 2 orang.

Percobaan pertama yang wajar:

```sql
SELECT city, COUNT(*) AS jumlah
FROM employees
WHERE COUNT(*) >= 2
GROUP BY city;
-- ERROR: aggregate functions are not allowed in WHERE
```

Kenapa error? Ingat urutan eksekusi. WHERE bekerja **sebelum** baris dikelompokkan. Saat WHERE memeriksa baris Andi, kelompok Jakarta belum terbentuk, jadi `COUNT(*)` belum bisa dihitung.

**Konsep.** `HAVING` adalah WHERE untuk kelompok. Ia bekerja **setelah** GROUP BY, ketika setiap kelompok sudah punya hasil agregatnya.

```sql
SELECT city, COUNT(*) AS jumlah
FROM employees
GROUP BY city
HAVING COUNT(*) >= 2;
```

| city | jumlah |
| --- | --- |
| Bandung | 2 |
| Jakarta | 4 |

**Analogi tukang pos (lanjutan).** WHERE adalah memilah surat **sebelum** dimasukkan ke kotak ("buang surat tanpa perangko"). HAVING adalah memilah **kotaknya** setelah terisi ("kirim hanya kotak yang isinya minimal 2 surat").

### 4.2 WHERE vs HAVING

| | WHERE | HAVING |
| --- | --- | --- |
| Menyaring | **baris** satu per satu | **kelompok** |
| Waktu kerja | **sebelum** GROUP BY | **sesudah** GROUP BY |
| Boleh memakai fungsi agregat? | **Tidak** | **Ya** |
| Contoh | `WHERE city = 'Jakarta'` | `HAVING COUNT(*) >= 2` |

Pertanyaan pengecek saat menulis syarat:

> **"Apakah syarat ini tentang satu baris, atau tentang hasil ringkasan sebuah kelompok?"**
> Satu baris → WHERE. Hasil ringkasan (jumlah, total, rata-rata) → HAVING.

🔍 **Di balik layar: WHERE dan HAVING bekerja di lantai yang berbeda**
Kalau kamu menjalankan `EXPLAIN` pada query yang memakai keduanya, perbedaannya terlihat jelas:

```sql
EXPLAIN
SELECT city, COUNT(*)
FROM employees
WHERE hired_at >= '2022-01-01'
GROUP BY city
HAVING COUNT(*) > 1;
```

```
HashAggregate
  Group Key: city
  Filter: (count(*) > 1)
  ->  Seq Scan on employees
        Filter: (hired_at >= '2022-01-01'::date)
```

Syarat WHERE menempel di `Seq Scan`, lantai paling bawah, sehingga baris dibuang sebelum sempat masuk laci. Syarat HAVING menempel di `HashAggregate`, lantai di atasnya, dan diperiksa setelah setiap laci selesai dihitung. Karena WHERE membuang baris lebih awal, syarat tentang baris sebaiknya selalu ditulis di WHERE. Pekerjaan di lantai atas jadi lebih ringan.

### 4.3 Memakai WHERE dan HAVING bersamaan

Keduanya sering dipakai bersama, dan masing-masing punya tugas berbeda.

**Permintaan:** di antara karyawan yang masuk mulai 2022, kota mana yang punya lebih dari 1 karyawan baru?

```sql
SELECT city, COUNT(*) AS karyawan_baru
FROM employees
WHERE hired_at >= '2022-01-01'     -- saring baris: hanya yang masuk mulai 2022
GROUP BY city
HAVING COUNT(*) > 1;               -- saring kelompok: hanya kota dengan > 1 orang
```

Proses langkah demi langkah:

1. **WHERE** membuang Budi (2021) dan Citra (2020). Tersisa 6 orang.
2. **GROUP BY** mengelompokkan sisanya: Jakarta (Andi, Ayu, Dewi, Fajar) = 4, Bandung (Agus) = 1, Medan (Eko) = 1.
3. **HAVING** membuang kelompok dengan COUNT ≤ 1.

Hasil:

| city | karyawan_baru |
| --- | --- |
| Jakarta | 4 |

Perhatikan bahwa Surabaya hilang di langkah 1 (Citra dibuang sebelum dikelompokkan), sedangkan Bandung dan Medan hilang di langkah 3.

### 4.4 HAVING dengan berbagai agregat

```sql
-- Departemen dengan rata-rata gaji di atas 7000
SELECT dept_id, ROUND(AVG(salary), 2) AS rata
FROM employees
GROUP BY dept_id
HAVING AVG(salary) > 7000;
-- dept_id 2: 8750.00   (dept 1 rata-ratanya tepat 7000, tidak lebih dari)

-- Kota dengan total gaji minimal 15000
SELECT city, SUM(salary) AS total
FROM employees
GROUP BY city
HAVING SUM(salary) >= 15000;
-- Bandung 17500, Jakarta 21000

-- Kombinasi beberapa syarat kelompok
SELECT city, COUNT(*) AS jumlah, MAX(salary) AS tertinggi
FROM employees
GROUP BY city
HAVING COUNT(*) >= 2 AND MAX(salary) < 9000;
-- Jakarta (4, 7500). Bandung gugur karena MAX-nya 9000.
```

HAVING boleh memakai agregat yang **tidak ditampilkan** di SELECT. Misalnya `SELECT city FROM employees GROUP BY city HAVING AVG(salary) > 7000;` sah, hasilnya Bandung.

### 4.5 Alias di HAVING

```sql
SELECT city, COUNT(*) AS jumlah
FROM employees
GROUP BY city
HAVING jumlah >= 2;
-- PostgreSQL: ERROR: column "jumlah" does not exist
```

Di PostgreSQL dan SQL Server, HAVING dijalankan **sebelum** SELECT, jadi alias belum ada. Tulis ulang agregatnya: `HAVING COUNT(*) >= 2`. (MySQL mengizinkan alias di HAVING, tetapi jangan bergantung pada itu; tulis ulang agregatnya agar aman di semua database.)

### 4.6 Kesalahan umum: memakai HAVING untuk syarat baris

```sql
-- Bekerja di PostgreSQL, tapi gaya yang buruk
SELECT city, COUNT(*)
FROM employees
GROUP BY city
HAVING city = 'Jakarta';

-- Lebih baik
SELECT city, COUNT(*)
FROM employees
WHERE city = 'Jakarta'
GROUP BY city;
```

Hasilnya sama (Jakarta, 4), tetapi versi WHERE membuang baris lebih awal, sehingga database mengelompokkan lebih sedikit data. Di tabel besar, perbedaannya terasa. Aturannya: **syarat baris → WHERE, syarat agregat → HAVING.**

> 📌 **Wajib ingat (Bab 4)**
> ```sql
> SELECT kolom, COUNT(*)
> FROM tabel
> WHERE syarat_baris
> GROUP BY kolom
> HAVING COUNT(*) > 1;
> ```
> - **WHERE = saring baris sebelum dikelompokkan. HAVING = saring kelompok sesudahnya.**
> - Fungsi agregat **tidak boleh di WHERE**, **boleh di HAVING**.
> - Alias SELECT **tidak bisa dipakai di HAVING** (PostgreSQL, SQL Server): tulis ulang agregatnya.
> - Syarat baris taruh di WHERE, walaupun HAVING juga bisa.

## Bab 5: Urutan eksekusi lengkap

Dengan GROUP BY dan HAVING, kamu sekarang mengenal semua klausa utama SELECT. Inilah urutan lengkapnya.

| Urutan menulis | Urutan eksekusi | Yang terjadi | Boleh pakai alias SELECT? | Boleh pakai agregat? |
| --- | --- | --- | --- | --- |
| 1. SELECT | 1. **FROM** | ambil tabel | | |
| 2. FROM | 2. **WHERE** | saring baris | Tidak | **Tidak** |
| 3. WHERE | 3. **GROUP BY** | bentuk kelompok | PG/MySQL ya, SQL Server tidak | Tidak |
| 4. GROUP BY | 4. **HAVING** | saring kelompok | Tidak (kecuali MySQL) | **Ya** |
| 5. HAVING | 5. **SELECT** | hitung kolom, agregat, alias | | Ya |
| 6. ORDER BY | 6. **DISTINCT** | buang duplikat | | |
| 7. LIMIT | 7. **ORDER BY** | urutkan | **Ya** | Ya |
| | 8. **LIMIT** | potong | | |

> **FROM → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT**

Mnemonik urutan menulis: **S**ay **F**ine **W**e **G**ot **H**ome **O**n **L**ate (SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT).

Hampir semua error yang kamu temui di [Section 2](/learn/sql/where) dan 3 bisa dijelaskan dengan tabel ini:

- Agregat di WHERE error, karena kelompok belum terbentuk di langkah 2.
- Alias di WHERE atau HAVING error, karena alias baru lahir di langkah 5.
- Alias di ORDER BY bekerja, karena ORDER BY ada di langkah 7.

## Bab 6: Agregasi bersyarat (conditional aggregation)

### 6.1 Masalahnya

**Permintaan:** dalam **satu baris**, tampilkan jumlah karyawan di Jakarta, di Bandung, dan di kota lain.

GROUP BY menghasilkan satu baris **per kota** (vertikal). Permintaan ini ingin angka-angka itu **berdampingan dalam satu baris** (horizontal), seperti tabel pivot di Excel. Teknik untuk ini disebut **agregasi bersyarat**: fungsi agregat yang hanya menghitung baris yang memenuhi syarat tertentu.

Teknik ini sangat berguna di dunia kerja untuk membuat laporan ringkas.

### 6.2 Cara 1: FILTER (PostgreSQL)

```sql
SELECT COUNT(*) FILTER (WHERE city = 'Jakarta')                AS jakarta,
       COUNT(*) FILTER (WHERE city = 'Bandung')                AS bandung,
       COUNT(*) FILTER (WHERE city NOT IN ('Jakarta', 'Bandung')) AS lainnya
FROM employees;
```

| jakarta | bandung | lainnya |
| --- | --- | --- |
| 4 | 2 | 2 |

`FILTER (WHERE ...)` membuat fungsi agregat hanya melihat baris yang memenuhi syarat di dalamnya. Ini cara paling mudah dibaca, tetapi **hanya ada di PostgreSQL** (dan SQLite modern).

🔍 **Di balik layar: tiga angka, satu kali baca**
Query dengan tiga `COUNT(*) FILTER (...)` tetap membaca tabel hanya sekali. Executor menyiapkan tiga wadah, dan setiap baris yang lewat diperiksa terhadap ketiga syarat: kalau lolos syarat Jakarta, wadah Jakarta bertambah, dan seterusnya. Bandingkan dengan menjalankan tiga query terpisah, yang berarti membaca tabel tiga kali. Di tabel berisi jutaan transaksi, perbedaan ini sangat terasa.

### 6.3 Cara 2: CASE WHEN (semua database)

`CASE WHEN` adalah logika "jika ... maka ..." di SQL. Pembahasan lengkapnya ada di [Section 6](/learn/sql/case-functions); untuk sekarang cukup pahami bentuk ini:

```sql
CASE WHEN syarat THEN nilai_jika_benar ELSE nilai_jika_tidak END
```

Triknya: ubah setiap baris menjadi 1 (memenuhi syarat) atau 0 (tidak), lalu jumlahkan.

```sql
SELECT SUM(CASE WHEN city = 'Jakarta' THEN 1 ELSE 0 END) AS jakarta,
       SUM(CASE WHEN city = 'Bandung' THEN 1 ELSE 0 END) AS bandung,
       SUM(CASE WHEN city NOT IN ('Jakarta', 'Bandung') THEN 1 ELSE 0 END) AS lainnya
FROM employees;
-- 4, 2, 2
```

Cara melihatnya untuk kolom `jakarta`:

| name | city | CASE menghasilkan |
| --- | --- | --- |
| Andi | Jakarta | 1 |
| Budi | Bandung | 0 |
| Ayu | Jakarta | 1 |
| Citra | Surabaya | 0 |
| Agus | Bandung | 0 |
| Dewi | Jakarta | 1 |
| Eko | Medan | 0 |
| Fajar | Jakarta | 1 |
| | **SUM** | **4** |

Variasi yang juga umum: `COUNT(CASE WHEN city = 'Jakarta' THEN 1 END)`. Tanpa ELSE, baris yang tidak cocok menghasilkan NULL, dan COUNT mengabaikan NULL, sehingga hasilnya sama.

**Agregasi bersyarat untuk angka, bukan hanya hitungan:**

```sql
SELECT SUM(CASE WHEN city = 'Jakarta' THEN salary ELSE 0 END) AS gaji_jakarta,
       SUM(CASE WHEN city = 'Bandung' THEN salary ELSE 0 END) AS gaji_bandung
FROM employees;
-- 21000, 17500
```

### 6.4 Menggabungkan dengan GROUP BY

Agregasi bersyarat paling kuat bila digabung dengan GROUP BY.

**Permintaan:** untuk setiap kota, berapa karyawan yang gajinya minimal 7500 dan berapa yang di bawahnya?

```sql
SELECT city,
       COUNT(*) AS total,
       SUM(CASE WHEN salary >= 7500 THEN 1 ELSE 0 END) AS gaji_tinggi,
       SUM(CASE WHEN salary <  7500 THEN 1 ELSE 0 END) AS gaji_biasa
FROM employees
GROUP BY city
ORDER BY city;
```

| city | total | gaji_tinggi | gaji_biasa |
| --- | --- | --- | --- |
| Bandung | 2 | 2 | 0 |
| Jakarta | 4 | 2 | 1 |
| Medan | 1 | 0 | 1 |
| Surabaya | 1 | 0 | 1 |

Perhatikan Jakarta: total 4, tetapi 2 + 1 = 3. Fajar (gaji NULL) tidak masuk ke kolom mana pun, karena `NULL >= 7500` dan `NULL < 7500` sama-sama tidak TRUE, sehingga CASE memilih ELSE 0 di keduanya. Kalau kolom-kolommu tidak menjumlah ke total, carilah NULL.

### 6.5 Menghitung persentase dan rasio

**Permintaan:** berapa persen karyawan yang tinggal di Jakarta?

```sql
SELECT ROUND(
         SUM(CASE WHEN city = 'Jakarta' THEN 1 ELSE 0 END) * 100.0 / COUNT(*),
         2) AS persen_jakarta
FROM employees;
-- 50.00
```

⚠️ Perhatikan `100.0`, bukan `100`. Tanpa desimal, PostgreSQL dan SQL Server melakukan pembagian bilangan bulat ([Section 1](/learn/sql/select), Bab 7.3), dan `4 * 100 / 8` kebetulan tetap 50, tetapi `3 * 100 / 8` akan menjadi 37, bukan 37,5. Biasakan selalu menulis `100.0`.

**Trik rata-rata dari 0 dan 1.** Rata-rata dari kolom yang berisi 0 dan 1 adalah proporsi.

```sql
SELECT ROUND(AVG(CASE WHEN salary >= 7500 THEN 1.0 ELSE 0 END), 2) AS proporsi_gaji_tinggi
FROM employees;
-- 0.50  (4 dari 8 orang: Budi, Ayu, Agus, Dewi)
```

**Persentase per kelompok terhadap total** (misalnya "berapa persen karyawan ada di setiap kota") membutuhkan total keseluruhan di setiap baris. Itu dikerjakan dengan subquery ([Section 5](/learn/sql/subquery-cte)) atau window function ([Section 7](/learn/sql/window-functions)): `COUNT(*) * 100.0 / SUM(COUNT(*)) OVER ()`.

> 📌 **Wajib ingat (Bab 6)**
> ```sql
> SUM(CASE WHEN syarat THEN 1 ELSE 0 END)       -- hitung bersyarat, semua DB
> COUNT(*) FILTER (WHERE syarat)               -- hitung bersyarat, PostgreSQL
> SUM(CASE WHEN syarat THEN kolom ELSE 0 END)   -- jumlah bersyarat
> SUM(CASE WHEN syarat THEN 1 ELSE 0 END) * 100.0 / COUNT(*)   -- persentase
> ```
> - Pakai **`100.0`** untuk persentase agar tidak terkena pembagian bilangan bulat.
> - Kolom bersyarat tidak menjumlah ke total? **Cari NULL.**

## Bab 7: Pola permintaan klasik

Pola-pola ini muncul berulang kali di pekerjaan sehari-hari. Hafalkan bentuknya.

### 7.1 Mencari data duplikat

**Permintaan:** gaji berapa yang dimiliki lebih dari satu orang?

```sql
SELECT salary, COUNT(*) AS jumlah
FROM employees
GROUP BY salary
HAVING COUNT(*) > 1;
```

| salary | jumlah |
| --- | --- |
| 7500 | 2 |

Pola ini dipakai untuk mendeteksi email ganda, transaksi ganda, nomor KTP ganda, dan lain-lain. Bentuk umumnya:

```sql
SELECT kolom_yang_dicek, COUNT(*)
FROM tabel
GROUP BY kolom_yang_dicek
HAVING COUNT(*) > 1;
```

Untuk duplikat berdasarkan beberapa kolom (misalnya nama **dan** tanggal lahir sama), masukkan semua kolom itu ke GROUP BY.

Menampilkan **baris lengkap** dari data duplikat (siapa saja yang bergaji 7500) membutuhkan subquery ([Section 5](/learn/sql/subquery-cte)) atau window function ([Section 7](/learn/sql/window-functions)).

### 7.2 Kelompok dengan nilai tertinggi

**Permintaan:** kota mana yang total gajinya paling besar?

```sql
SELECT city, SUM(salary) AS total
FROM employees
GROUP BY city
ORDER BY total DESC NULLS LAST
LIMIT 1;
-- Jakarta, 21000
```

`NULLS LAST` diperlukan di PostgreSQL bila ada kelompok yang total gajinya NULL (misalnya kota yang semua karyawannya belum punya data gaji).

### 7.3 Distribusi per periode

**Permintaan:** jumlah karyawan baru per tahun.

```sql
SELECT EXTRACT(YEAR FROM hired_at) AS tahun, COUNT(*) AS jumlah
FROM employees
GROUP BY EXTRACT(YEAR FROM hired_at)
ORDER BY tahun;
```

Hasilnya di Bab 3.6. Pola ini adalah dasar semua laporan tren: penjualan per bulan, pengguna baru per minggu, transaksi per hari.

### 7.4 Ringkasan kelengkapan data

**Permintaan:** berapa karyawan yang data gajinya atau departemennya belum lengkap?

```sql
SELECT COUNT(*)                 AS total,
       COUNT(*) - COUNT(salary)  AS gaji_kosong,
       COUNT(*) - COUNT(dept_id) AS departemen_kosong
FROM employees;
-- 8, 1, 1
```

Ini pola yang sangat berguna di hari pertama bekerja dengan dataset baru: cek dulu seberapa banyak data yang kosong sebelum menghitung apa pun.

### 7.5 Bonus: total keseluruhan dengan ROLLUP

**Permintaan:** jumlah karyawan per kota, ditambah satu baris total di akhir.

```sql
SELECT city, COUNT(*) AS jumlah
FROM employees
GROUP BY ROLLUP (city)
ORDER BY city;
```

| city | jumlah |
| --- | --- |
| Bandung | 2 |
| Jakarta | 4 |
| Medan | 1 |
| Surabaya | 1 |
| NULL | 8 |

Baris dengan `city` NULL adalah baris total. `ROLLUP` tersedia di PostgreSQL dan SQL Server; MySQL memakai `GROUP BY city WITH ROLLUP`. Ini tidak selalu dibutuhkan, tetapi sangat berguna untuk laporan.

### 7.6 Bonus: median

AVG mudah terdistorsi oleh nilai ekstrem. Median (nilai tengah) sering lebih representatif untuk gaji. PostgreSQL menghitungnya dengan:

```sql
SELECT PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY salary) AS median_gaji
FROM employees;
-- 7500   (urutan: 4500, 5000, 6000, 7500, 7500, 8500, 9000; nilai tengahnya 7500)
```

NULL diabaikan, sama seperti agregat lain. Dukungan fungsi ini berbeda antar database: SQL Server memilikinya sebagai window function, sedangkan MySQL tidak memilikinya secara bawaan. Cukup tahu bahwa median ada dan berbeda dari rata-rata. Kalau atasanmu bertanya "gaji karyawan kita umumnya berapa?", median sering menjadi jawaban yang lebih jujur.

🔍 **Di balik layar: kenapa median lebih berat dari rata-rata**
Untuk rata-rata, wadah sementara cukup berisi dua angka. Untuk median, tidak ada jalan pintas seperti itu. PostgreSQL harus mengumpulkan **semua** nilai gaji, mengurutkannya, lalu mengambil yang di tengah. Di tabel kecil perbedaannya tidak terasa, tapi di tabel jutaan baris, median butuh memori dan waktu jauh lebih banyak.

> 📌 **Wajib ingat (Bab 7)**
> ```sql
> -- Duplikat
> SELECT kolom, COUNT(*) FROM tabel GROUP BY kolom HAVING COUNT(*) > 1;
> -- Kelompok teratas
> SELECT kolom, SUM(x) AS total FROM tabel GROUP BY kolom ORDER BY total DESC LIMIT 1;
> -- Per tahun
> SELECT EXTRACT(YEAR FROM tgl), COUNT(*) FROM tabel GROUP BY EXTRACT(YEAR FROM tgl);
> -- Data kosong
> SELECT COUNT(*) - COUNT(kolom) FROM tabel;
> ```

## Bab 8: Strategi menulis query agregasi

Gunakan lima pertanyaan ini setiap kali menerima permintaan ringkasan. Urutannya mengikuti urutan eksekusi, sehingga kamu menulis query dengan logika yang sama seperti database menjalankannya.

| No | Pertanyaan | Masuk ke |
| --- | --- | --- |
| 1 | Data dari tabel mana? | `FROM` |
| 2 | Baris mana yang **tidak** boleh ikut dihitung? | `WHERE` |
| 3 | Diringkas **per apa**? ("per kota", "setiap departemen", "tiap tahun") | `GROUP BY` |
| 4 | Angka **apa** yang dihitung? ("jumlah", "total", "rata-rata") | fungsi agregat di `SELECT` |
| 5 | Kelompok mana yang **tidak** boleh ditampilkan? ("yang lebih dari", "minimal") | `HAVING` |
| 6 | Diurutkan bagaimana, berapa banyak? | `ORDER BY`, `LIMIT` |

**Contoh permintaan:** di antara karyawan yang gajinya sudah diisi, tampilkan rata-rata gaji setiap kota, hanya untuk kota yang punya minimal 2 karyawan bergaji, urutkan dari rata-rata tertinggi.

| No | Jawaban |
| --- | --- |
| 1 | `FROM employees` |
| 2 | `WHERE salary IS NOT NULL` |
| 3 | `GROUP BY city` |
| 4 | `ROUND(AVG(salary), 2)` |
| 5 | `HAVING COUNT(*) >= 2` |
| 6 | `ORDER BY rata DESC` |

```sql
SELECT city, ROUND(AVG(salary), 2) AS rata
FROM employees
WHERE salary IS NOT NULL
GROUP BY city
HAVING COUNT(*) >= 2
ORDER BY rata DESC;
```

| city | rata |
| --- | --- |
| Bandung | 8750.00 |
| Jakarta | 7000.00 |

Jakarta tetap lolos karena setelah Fajar dibuang oleh WHERE, masih ada 3 karyawan bergaji.

**Kamus kata permintaan ke SQL:**

| Kata di permintaan | SQL |
| --- | --- |
| "berapa jumlah", "banyaknya" | `COUNT(*)` |
| "berapa yang terisi/ada datanya" | `COUNT(kolom)` |
| "berapa macam", "berapa yang berbeda" | `COUNT(DISTINCT kolom)` |
| "total", "jumlah keseluruhan (nilai)" | `SUM()` |
| "rata-rata" | `AVG()` |
| "tertinggi/terbesar", "terendah/terkecil" | `MAX()`, `MIN()` |
| "terbaru", "pertama kali", "terakhir" (tanggal) | `MAX(tgl)`, `MIN(tgl)` |
| "per", "setiap", "masing-masing", "tiap" | `GROUP BY` |
| "yang jumlahnya lebih dari", "yang rata-ratanya minimal" | `HAVING` |
| "muncul lebih dari sekali", "ganda", "duplikat" | `GROUP BY ... HAVING COUNT(*) > 1` |
| "dalam satu baris", "berdampingan" | agregasi bersyarat (`CASE`/`FILTER`) |
| "persentase", "proporsi" | `... * 100.0 / COUNT(*)` |

## Bab 9: Ringkasan satu halaman

### Kerangka query lengkap

```sql
SELECT   kolom_kelompok,
         COUNT(*)                                  AS jumlah,
         ROUND(AVG(kolom_angka), 2)                AS rata,
         SUM(CASE WHEN syarat THEN 1 ELSE 0 END)   AS jumlah_bersyarat
FROM     tabel
WHERE    syarat_baris
GROUP BY kolom_kelompok
HAVING   COUNT(*) > 1
ORDER BY jumlah DESC
LIMIT    10;
```

### Urutan eksekusi

> **FROM → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT**

### Dua belas aturan emas Section 3

1. Agregasi = **banyak baris jadi satu nilai**. Tanpa GROUP BY → 1 baris; dengan GROUP BY → 1 baris per kelompok.
2. `COUNT(*)` = semua baris; `COUNT(kolom)` = yang bukan NULL; `COUNT(DISTINCT kolom)` = nilai unik.
3. **Semua agregat kecuali `COUNT(*)` mengabaikan NULL.**
4. `AVG(x) = SUM(x) / COUNT(x)`. Untuk NULL dianggap 0: `AVG(COALESCE(x, 0))`.
5. Data kosong: COUNT = 0, SUM/AVG/MIN/MAX = NULL. Pakai `COALESCE(SUM(x), 0)`.
6. **Kolom di SELECT harus ada di GROUP BY atau dibungkus agregat.**
7. NULL membentuk **satu kelompok** di GROUP BY.
8. Kelompok hanya dari nilai yang **ada**; kelompok kosong butuh JOIN.
9. **WHERE saring baris (sebelum), HAVING saring kelompok (sesudah).**
10. Agregat **tidak boleh di WHERE**; alias **tidak boleh di WHERE/HAVING**.
11. Persentase pakai **`100.0`**.
12. Cek hasil: total COUNT semua kelompok = jumlah baris; kolom bersyarat tidak cocok total → cari NULL.

### Perbandingan antar database

| Kebutuhan | PostgreSQL | MySQL | SQL Server |
| --- | --- | --- | --- |
| Hitung bersyarat | `FILTER (WHERE ...)` atau `CASE` | `CASE` | `CASE` |
| Gabung teks per kelompok | `STRING_AGG(x, ', ')` | `GROUP_CONCAT(x SEPARATOR ', ')` | `STRING_AGG(x, ', ')` (2017+) |
| AVG dari kolom INT | desimal | desimal | **INT (dibulatkan ke bawah)** |
| Alias di GROUP BY | boleh | boleh | tidak |
| Alias di HAVING | tidak | boleh | tidak |
| Kolom tidak di-GROUP BY | error | error (ONLY_FULL_GROUP_BY), dulu acak | error |
| Baris total | `ROLLUP (x)` | `WITH ROLLUP` | `ROLLUP (x)` |
| Per bulan | `DATE_TRUNC('month', d)` | `DATE_FORMAT(d, '%Y-%m')` | `FORMAT(d, 'yyyy-MM')` |

## Bab 10: Latihan ketelitian

Angka ringkasan berbahaya karena terlihat meyakinkan. Satu angka "rata-rata gaji 6.857" langsung dipercaya, padahal di baliknya ada karyawan yang tidak ikut dihitung. Latihan ini melatihmu bertanya: **angka ini dihitung dari siapa saja?**

Untuk setiap tugas, lakukan tiga hal:

1. Tulis query-nya dan jalankan di Supabase.
2. Periksa hasilnya dengan lima pertanyaan ketelitian, lalu catat keanehan yang kamu temukan.
3. Tulis satu pertanyaan atau catatan yang sebaiknya kamu sertakan saat mengirim hasilnya.

**Lima pertanyaan ketelitian:** ada NULL? ada nilai kembar? permintaannya bisa dibaca dua cara? ada yang seharusnya muncul tapi tidak muncul? jumlah barisnya masuk akal?

Untuk Section 3, tambahkan satu pertanyaan lagi: **angka ini dibagi atau dijumlah dari berapa baris?** Kebiasaan paling sederhana untuk menjawabnya: selalu tampilkan `COUNT(*)` di samping angka ringkasanmu.

### 10.1 Permintaan kerja

**Tugas 1. Pesan dari Bu Rina (HR)**
> "Ada berapa karyawan kita? Sekalian, berapa yang datanya sudah lengkap?"

**Tugas 2. Pesan dari Pak Dodi (Keuangan)**
> "Berapa rata-rata gaji karyawan kita?"

**Tugas 3. Pesan lanjutan dari Pak Dodi**
> "Total gaji per bulan berapa? Mau saya pakai untuk anggaran."

**Tugas 4. Pesan dari Bu Rina**
> "Tolong hitung jumlah karyawan di setiap departemen."

**Tugas 5. Pesan dari Mbak Sinta (tim fasilitas)**
> "Kota mana yang karyawannya paling sedikit? Kantor di sana mau kami evaluasi."

**Tugas 6. Pesan dari Pak Dodi**
> "Saya butuh rata-rata gaji per kota, tapi hanya untuk kota yang karyawannya minimal 2 orang."

**Tugas 7. Pesan dari Mas Yoga (tim orientasi)**
> "Berapa karyawan baru setiap tahun? Mau saya pakai untuk grafik tren rekrutmen."

**Tugas 8. Pesan dari Pak Dodi**
> "Ada nominal gaji yang dimiliki lebih dari satu orang? Saya curiga ada salah input."

**Tugas 9. Pesan dari Bu Rina**
> "Berapa persen karyawan yang gajinya 7.500 ke atas?"

**Tugas 10. Pesan dari Pak Dodi**
> "Departemen mana yang total gajinya di atas 15.000?"

### 10.2 Periksa query rekanmu

**Tugas 11.** Query ini error. Kenapa, dan bagaimana memperbaikinya?

```sql
SELECT city, name, COUNT(*)
FROM employees
GROUP BY city;
```

**Tugas 12.** Query ini juga error. Kenapa?

```sql
SELECT city, COUNT(*)
FROM employees
WHERE COUNT(*) >= 2
GROUP BY city;
```

**Tugas 13.** Rekanmu melaporkan "jumlah karyawan kita 7 orang" berdasarkan query ini. Apa yang salah?

```sql
SELECT COUNT(salary) AS jumlah_karyawan
FROM employees;
```

**Tugas 14.** Query ini jalan dan hasilnya benar. Tapi ada yang kurang tepat. Apa?

```sql
SELECT city, COUNT(*)
FROM employees
GROUP BY city
HAVING city = 'Jakarta';
```

**Tugas 15.** Rekanmu menjalankan query ini dan heran kenapa hasilnya kosong, bukan nol.

```sql
SELECT AVG(salary) AS rata_rata, SUM(salary) AS total
FROM employees
WHERE city = 'Bogor';
```

### 10.3 Pembahasan

**Tugas 1**

```sql
SELECT COUNT(*) AS total_karyawan,
       COUNT(*) FILTER (WHERE salary IS NOT NULL AND dept_id IS NOT NULL) AS data_lengkap
FROM employees;
```

| total_karyawan | data_lengkap |
| --- | --- |
| 8 | 6 |

🔎 Dua dari delapan karyawan datanya belum lengkap: Fajar tanpa gaji, Eko tanpa departemen. "Lengkap" juga bisa dibaca dua cara. Kami menganggap lengkap berarti gaji dan departemen terisi, karena hanya dua kolom itu yang bisa kosong di data kita.

💬 "Bu, total 8 orang. Dua belum lengkap: Fajar belum ada gajinya, Eko belum ada departemennya."

**Tugas 2**

```sql
SELECT ROUND(AVG(salary), 2) AS rata_rata,
       COUNT(salary)          AS dihitung_dari,
       COUNT(*)               AS total_karyawan
FROM employees;
```

| rata_rata | dihitung_dari | total_karyawan |
| --- | --- | --- |
| 6857.14 | 7 | 8 |

🔎 Rata-rata ini dihitung dari **7 orang**, bukan 8. AVG mengabaikan Fajar karena gajinya NULL. Itu sudah benar, karena gaji Fajar bukan nol, melainkan belum diketahui. Kalau Fajar dianggap bergaji 0, rata-ratanya turun menjadi 6000, dan itu jelas menyesatkan. Yang penting, penerima laporan harus tahu angkanya dari berapa orang.

💬 "Pak, rata-ratanya 6.857 dari 7 karyawan. Satu karyawan, Fajar, belum tercatat gajinya sehingga belum ikut dihitung."

**Tugas 3**

```sql
SELECT SUM(salary) AS total_gaji,
       COUNT(*) - COUNT(salary) AS gaji_belum_tercatat
FROM employees;
```

| total_gaji | gaji_belum_tercatat |
| --- | --- |
| 48000 | 1 |

🔎 Total 48.000 **belum termasuk gaji Fajar**. Untuk anggaran, angka ini terlalu kecil, dan kekurangannya baru terasa saat gaji Fajar harus dibayar. Inilah bedanya dengan Tugas 2: untuk rata-rata, mengabaikan NULL masih masuk akal, tapi untuk total anggaran, NULL berarti ada biaya yang belum terhitung.

💬 "Pak, total yang tercatat 48.000 per bulan, tapi gaji Fajar belum ada di sistem. Anggaran sebaiknya ditambah gajinya setelah datanya masuk."

**Tugas 4**

```sql
SELECT dept_id, COUNT(*) AS jumlah
FROM employees
GROUP BY dept_id
ORDER BY dept_id;
```

| dept_id | jumlah |
| --- | --- |
| 1 | 3 |
| 2 | 3 |
| 3 | 1 |
| NULL | 1 |

🔎 Ada dua keanehan. Pertama, ada kelompok **NULL** berisi satu orang (Eko). GROUP BY mengumpulkan semua NULL menjadi satu kelompok, dan baris ini mudah disalahartikan sebagai "departemen tanpa nama". Kedua, **Finance (departemen 4) tidak muncul**. GROUP BY hanya membentuk kelompok dari nilai yang ada di tabel `employees`. Untuk menampilkan Finance dengan angka 0, kamu butuh JOIN ke tabel `departments`, yang dibahas di [Section 4](/learn/sql/join). Satu lagi: Bu Rina mungkin ingin nama departemen, bukan nomornya. Itu juga butuh JOIN.

💬 "Bu, ini jumlah per nomor departemen. Satu orang belum punya departemen, dan Finance belum punya karyawan sehingga belum muncul. Versi dengan nama departemen menyusul."

**Tugas 5**

```sql
SELECT city, COUNT(*) AS jumlah
FROM employees
GROUP BY city
ORDER BY jumlah ASC, city;
```

| city | jumlah |
| --- | --- |
| Medan | 1 |
| Surabaya | 1 |
| Bandung | 2 |
| Jakarta | 4 |

🔎 **Ada dua kota yang seri**, Medan dan Surabaya, masing-masing satu orang. Kalau kamu menulis `ORDER BY jumlah LIMIT 1`, database memilih salah satunya secara acak, dan satu kantor lolos dari evaluasi tanpa alasan. Kami sengaja tidak memakai `LIMIT` dan menampilkan semua kota. Ingat juga: karyawan Medan adalah Eko, yang belum punya departemen. Mungkin ia bekerja jarak jauh, bukan di kantor Medan.

💬 "Mbak, ada dua kota dengan jumlah paling sedikit, Medan dan Surabaya, masing-masing satu orang. Yang di Medan belum tercatat departemennya, jadi perlu dicek apakah memang ada kantor di sana."

**Tugas 6**

```sql
SELECT city,
       COUNT(*)               AS jumlah_karyawan,
       COUNT(salary)          AS gaji_tercatat,
       ROUND(AVG(salary), 2)  AS rata_rata
FROM employees
GROUP BY city
HAVING COUNT(*) >= 2
ORDER BY rata_rata DESC;
```

| city | jumlah_karyawan | gaji_tercatat | rata_rata |
| --- | --- | --- | --- |
| Bandung | 2 | 2 | 8750.00 |
| Jakarta | 4 | 3 | 7000.00 |

🔎 Jakarta punya 4 karyawan, tapi rata-ratanya dihitung dari 3 orang saja. Permintaan "minimal 2 orang" juga bisa dibaca dua cara: minimal 2 karyawan (`COUNT(*)`), atau minimal 2 karyawan yang gajinya tercatat (`COUNT(salary)`). Di data kita kedua tafsiran memberi kota yang sama, tapi di data lain bisa berbeda. Menampilkan kolom `jumlah_karyawan` dan `gaji_tercatat` membuat semuanya transparan.

💬 "Pak, rata-rata Jakarta dihitung dari 3 dari 4 karyawan, karena satu gaji belum tercatat."

**Tugas 7**

```sql
SELECT EXTRACT(YEAR FROM hired_at) AS tahun, COUNT(*) AS karyawan_baru
FROM employees
GROUP BY EXTRACT(YEAR FROM hired_at)
ORDER BY tahun;
```

| tahun | karyawan_baru |
| --- | --- |
| 2020 | 1 |
| 2021 | 1 |
| 2022 | 2 |
| 2023 | 1 |
| 2024 | 1 |
| 2025 | 2 |

🔎 **Tahun 2026 tidak muncul.** GROUP BY tidak pernah membuat kelompok untuk tahun yang tidak punya data. Di grafik tren, tahun yang hilang bisa membuat garis melompat dari 2025 ke tahun berikutnya seolah tidak ada yang terlewat. Kalau Mas Yoga butuh tahun 2026 tampil dengan angka 0, kamu perlu deret tahun buatan (`GENERATE_SERIES`) yang digabung dengan LEFT JOIN, dibahas di [Section 4](/learn/sql/join) dan 6. Ingat juga bahwa 2026 belum berakhir.

💬 "Mas, tahun ini belum ada karyawan baru yang tercatat, jadi 2026 tidak muncul di tabel. Kalau untuk grafik, mau saya tampilkan sebagai 0?"

**Tugas 8**

```sql
SELECT salary, COUNT(*) AS jumlah_orang
FROM employees
GROUP BY salary
HAVING COUNT(*) > 1;
```

| salary | jumlah_orang |
| --- | --- |
| 7500 | 2 |

🔎 Nominal 7.500 dimiliki dua orang, Ayu dan Dewi. Tapi gaji yang sama **belum tentu salah input**. Dua orang di posisi yang sama wajar bergaji sama. Query ini menemukan kandidat, bukan kesalahan. Untuk menilai, tampilkan siapa orangnya dan departemennya: `SELECT name, dept_id, salary FROM employees WHERE salary = 7500;`. Keduanya ternyata di departemen 1, sehingga kesamaan ini masuk akal.

💬 "Pak, gaji 7.500 dimiliki Ayu dan Dewi, keduanya di departemen yang sama. Kelihatannya wajar, tapi silakan dicek kalau posisi mereka berbeda."

**Tugas 9**

```sql
SELECT COUNT(*) FILTER (WHERE salary >= 7500) AS gaji_7500_ke_atas,
       COUNT(*)      AS semua_karyawan,
       COUNT(salary) AS gaji_tercatat,
       ROUND(100.0 * COUNT(*) FILTER (WHERE salary >= 7500) / COUNT(*), 1)      AS persen_dari_semua,
       ROUND(100.0 * COUNT(*) FILTER (WHERE salary >= 7500) / COUNT(salary), 1) AS persen_dari_tercatat
FROM employees;
```

| gaji_7500_ke_atas | semua_karyawan | gaji_tercatat | persen_dari_semua | persen_dari_tercatat |
| --- | --- | --- | --- | --- |
| 4 | 8 | 7 | 50.0 | 57.1 |

🔎 Persentase bergantung pada **penyebutnya**. Dibagi semua karyawan, hasilnya 50%. Dibagi karyawan yang gajinya tercatat, hasilnya 57,1%. Dua-duanya bisa dibenarkan, tapi maknanya berbeda. Perhatikan juga angka `100.0`: tanpa titik desimal, pembagian bilangan bulat di PostgreSQL akan membuang desimalnya ([Section 1](/learn/sql/select), Bab 7.3).

💬 "Bu, hasilnya 50% dari semua karyawan, atau 57,1% kalau hanya menghitung yang gajinya sudah tercatat. Mau dipakai yang mana?"

**Tugas 10**

```sql
SELECT dept_id,
       SUM(salary)   AS total_gaji,
       COUNT(*)      AS jumlah_karyawan,
       COUNT(salary) AS gaji_tercatat
FROM employees
GROUP BY dept_id
HAVING SUM(salary) > 15000
ORDER BY total_gaji DESC;
```

| dept_id | total_gaji | jumlah_karyawan | gaji_tercatat |
| --- | --- | --- | --- |
| 1 | 21000 | 3 | 3 |
| 2 | 17500 | 3 | 2 |

🔎 Departemen 2 punya 3 karyawan, tapi totalnya hanya dari 2 orang, karena gaji Fajar belum tercatat. Total sebenarnya pasti lebih besar dari 17.500. Di sini hasilnya tetap lolos, tapi bayangkan kalau totalnya 14.000: departemen itu akan tersaring keluar hanya karena datanya belum lengkap.

💬 "Pak, departemen 1 dan 2. Total departemen 2 belum termasuk gaji Fajar."

**Tugas 11**

Error *must appear in the GROUP BY clause*. Satu kelompok kota berisi beberapa nama, jadi database tidak tahu nama mana yang harus ditampilkan di satu baris itu. Perbaikannya tergantung maksudnya. Kalau ingin jumlah per kota, buang `name`. Kalau ingin daftar nama per kota, gabungkan namanya dengan `STRING_AGG(name, ', ')`.

**Tugas 12**

Error *aggregate functions are not allowed in WHERE*. WHERE dikerjakan sebelum GROUP BY, saat kelompok belum terbentuk, sehingga `COUNT(*)` belum bisa dihitung. Syarat atas hasil agregat ditulis di HAVING:

```sql
SELECT city, COUNT(*)
FROM employees
GROUP BY city
HAVING COUNT(*) >= 2;
-- Bandung 2, Jakarta 4
```

**Tugas 13**

`COUNT(salary)` hanya menghitung baris yang gajinya terisi, jadi hasilnya 7. Jumlah karyawan yang sebenarnya 8, dihitung dengan `COUNT(*)`. Kesalahan ini tidak menimbulkan error, sehingga mudah lolos ke laporan. Nama alias `jumlah_karyawan` juga membuatnya tampak meyakinkan.

**Tugas 14**

`HAVING city = 'Jakarta'` adalah syarat tentang baris, bukan tentang hasil ringkasan. Tempat yang tepat adalah WHERE:

```sql
SELECT city, COUNT(*)
FROM employees
WHERE city = 'Jakarta'
GROUP BY city;
```

PostgreSQL cukup cerdas untuk memindahkan syarat seperti ini ke tahap WHERE secara otomatis, jadi hasil dan kecepatannya sama. Tapi tidak semua database melakukannya, dan rekan yang membaca query-mu akan lebih mudah paham kalau syarat baris ada di WHERE.

**Tugas 15**

Tidak ada karyawan di Bogor, jadi tidak ada baris yang masuk ke perhitungan. `AVG` dan `SUM` dari nol baris menghasilkan NULL, bukan 0, sedangkan `COUNT` menghasilkan 0. Kalau laporan butuh angka 0, bungkus dengan `COALESCE(SUM(salary), 0)`. Untuk AVG, NULL justru lebih jujur: rata-rata dari nol orang memang tidak ada.

### 10.4 Menilai dirimu sendiri

| Yang dihitung | Cara menghitung |
| --- | --- |
| **Query benar** | Berapa tugas yang query-nya menghasilkan angka yang tepat (dari 15) |
| **Keanehan ditemukan sendiri** | Berapa keanehan di Tugas 1-10 yang kamu catat **sebelum** membaca pembahasan |

Perhatian khusus untuk Tugas 3, 4, 5, dan 9. Keempatnya mewakili angka ringkasan yang tampak benar tapi menyesatkan: total yang kurang karena NULL, kelompok yang hilang, pemenang acak karena seri, dan persentase dengan penyebut yang tidak disebut.

| Hasil | Langkah berikutnya |
| --- | --- |
| Query hampir semua benar, keanehan banyak ditemukan | Siap lanjut ke [Section 4](/learn/sql/join) |
| Query benar, keanehan sedikit ditemukan | Ulangi latihan besok, dan biasakan menampilkan `COUNT(*)` di samping setiap angka ringkasan |
| Query banyak yang salah | Baca ulang Bab 2, 3, dan 4, lalu coba lagi |

## Bab 11: Jelaskan dengan kata-katamu

Bayangkan rekan baru di timmu bertanya hal-hal berikut. Jawab dengan suara, satu sampai tiga kalimat, tanpa melihat catatan. Setelah itu, bandingkan dengan contoh jawaban.

| Pertanyaan rekan baru | Contoh jawaban |
| --- | --- |
| "Fungsi agregat itu apa?" | Fungsi yang meringkas banyak baris menjadi satu nilai, seperti COUNT, SUM, AVG, MIN, dan MAX. |
| "`COUNT(*)`, `COUNT(kolom)`, `COUNT(DISTINCT kolom)` bedanya apa?" | COUNT(*) menghitung semua baris. COUNT(kolom) hanya baris yang kolomnya tidak NULL. COUNT(DISTINCT) menghitung nilai unik yang tidak NULL. |
| "Agregat itu ngapain sama NULL?" | Semuanya mengabaikan NULL kecuali COUNT(*). Karena itu AVG membagi dengan jumlah nilai yang tidak NULL. |
| "WHERE sama HAVING bedanya apa?" | WHERE menyaring baris sebelum dikelompokkan dan tidak bisa memakai agregat. HAVING menyaring kelompok setelah GROUP BY dan bisa memakai agregat. |
| "Kenapa muncul error *must appear in the GROUP BY clause*?" | Karena ada kolom di SELECT yang tidak dikelompokkan dan tidak dibungkus agregat, sehingga database tidak tahu nilai mana yang ditampilkan untuk satu kelompok. |
| "Urutan kerja query SELECT gimana?" | FROM, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT. Itu sebabnya alias tidak bisa dipakai di WHERE dan HAVING, tapi bisa di ORDER BY. |
| "Gimana cara cari data kembar?" | GROUP BY kolom yang dicek, lalu HAVING COUNT(*) > 1. |
| "NULL kalau di-GROUP BY jadi apa?" | Semua NULL dikumpulkan menjadi satu kelompok. |
| "SUM dari tabel kosong hasilnya apa?" | NULL, bukan 0. COUNT menghasilkan 0. Untuk menampilkan 0, pakai COALESCE. |
| "Gimana bikin beberapa hitungan dalam satu baris?" | Dengan agregasi bersyarat: `COUNT(*) FILTER (WHERE syarat)` di PostgreSQL, atau `SUM(CASE WHEN syarat THEN 1 ELSE 0 END)` di semua database. |
| "Kapan pakai median, bukan rata-rata?" | Saat data punya nilai ekstrem, seperti gaji atau harga rumah, karena median tidak mudah tertarik oleh nilai yang terlalu besar atau kecil. |
| "GROUP BY sama DISTINCT bedanya apa?" | Untuk menampilkan nilai unik hasilnya sama. GROUP BY dipakai ketika kamu juga ingin menghitung sesuatu per kelompok. |

## Penutup

Dengan Section 3, kamu sudah menguasai semua klausa utama untuk membaca data dari **satu tabel**: SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT. Sebagian besar permintaan data sehari-hari bisa dilayani hanya dengan tiga section pertama.

**Checklist sebelum lanjut.** Pastikan kamu bisa melakukan semua ini **tanpa melihat catatan**:

- [ ] Memakai COUNT, SUM, AVG, MIN, MAX dan membulatkan dengan ROUND.
- [ ] Menjelaskan beda `COUNT(*)`, `COUNT(kolom)`, `COUNT(DISTINCT kolom)` beserta hasilnya di data contoh.
- [ ] Menjelaskan kenapa `AVG(salary)` = 6857,14 dan bukan 6000.
- [ ] Menulis GROUP BY satu kolom, beberapa kolom, dan per tahun.
- [ ] Mematuhi aturan emas GROUP BY dan tahu cara memperbaiki error-nya.
- [ ] Memilih WHERE atau HAVING dengan benar untuk setiap syarat.
- [ ] Menulis urutan eksekusi lengkap dari ingatan.
- [ ] Mencari duplikat dengan GROUP BY dan HAVING.
- [ ] Membuat hitungan bersyarat dan persentase dengan CASE WHEN.
- [ ] Menghindari NULL pada SUM kosong dengan COALESCE.
- [ ] Selalu menampilkan `COUNT(*)` di samping angka ringkasan, supaya jelas dihitung dari berapa baris.

**Rutinitas harian (15 menit):** tulis ulang Bab 9 dari ingatan, lalu kerjakan ulang Tugas 2, 3, 5, 9, dan 13 tanpa melihat pembahasan.

**Berikutnya, [Section 4](/learn/sql/join): JOIN.** Sampai sekarang kamu hanya bisa menampilkan `dept_id`, berupa angka 1, 2, 3. Laporan sungguhan tentu ingin menampilkan "Sales", "IT", "HR". Nama itu ada di tabel lain, `departments`. Di [Section 4](/learn/sql/join) kamu akan belajar menggabungkan tabel dengan JOIN, dan akhirnya bisa menjawab pertanyaan yang tertunda sejak Bab 3.4: bagaimana menampilkan departemen Finance yang tidak punya karyawan dengan jumlah 0. Kamu juga akan melihat jebakan besar berikutnya: JOIN yang diam-diam menggandakan baris sehingga SUM dan COUNT menjadi terlalu besar.

### Catatan sumber

Perilaku fungsi agregat dan GROUP BY di halaman ini (urutan pemrosesan SELECT, HAVING yang menyaring kelompok, aturan kolom di GROUP BY, perlakuan NULL oleh agregat) merujuk pada dokumentasi PostgreSQL untuk SELECT yang tercantum di daftar sumber halaman [Cheat Sheet](/learn/sql/cheatsheet) (S10). Contoh hasil query dihitung dari data tabel contoh dan konsisten dengan [Section 1](/learn/sql/select) dan 2. Fitur dan perbedaan berikut berasal dari pengetahuan umum dan belum diverifikasi ulang ke manual masing-masing di sesi ini: klausa `FILTER`, `STRING_AGG`, `PERCENTILE_CONT`, `ROLLUP`, dan izin GROUP BY berdasarkan primary key di PostgreSQL; `GROUP_CONCAT`, `WITH ROLLUP`, alias di HAVING, dan `ONLY_FULL_GROUP_BY` di MySQL; serta AVG bilangan bulat, `STRING_AGG`, dan larangan alias di GROUP BY pada SQL Server. Cek manual database yang kamu pakai bila ragu. Penjelasan "Di balik layar" (simpul `Aggregate`, `width=0` pada `COUNT(*)`, HashAggregate dan GroupAggregate, letak Filter WHERE dan HAVING di EXPLAIN, serta pemindahan syarat HAVING tanpa agregat ke tahap WHERE) diverifikasi langsung di PostgreSQL 16. Gaya penulisan mengikuti *Pedoman Gaya Penulisan Kursus SQL*.
