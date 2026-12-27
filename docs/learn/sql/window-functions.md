---
title: "Window Functions"
description: "ROW_NUMBER, RANK, top N per kelompok, running total, frame, LAG dan LEAD."
---

Di section-section sebelumnya, beberapa permintaan terasa "hampir bisa", tapi canggung:

- "Tiga gaji tertinggi **di setiap departemen**", bukan cuma satu.
- "Selisih penjualan bulan ini **dengan bulan lalu**."
- "**Total berjalan** penjualan dari awal tahun."
- "Rata-rata gaji departemen, ditampilkan **di samping setiap karyawan**."

Semua permintaan itu punya satu kesamaan: setiap baris perlu **melihat baris-baris lain** (yang sekelompok, yang sebelumnya, yang sesudahnya), tapi barisnya sendiri **tidak boleh hilang**. GROUP BY tidak bisa, karena ia meringkas banyak baris menjadi satu. Subquery bisa, tapi berbelit. Window function dibuat persis untuk kebutuhan ini.

Di balik layar, kamu akan melihat bagaimana database "membuka jendela" di atas data yang sudah diurutkan, dan satu trik cerdas PostgreSQL: saat kamu hanya butuh tiga teratas, ia berhenti menghitung peringkat setelah tiga.

## Sebelum mulai

### Peta seri

Halaman ini adalah section 7 dari seri [Learn SQL](/learn/sql/). Daftar lengkapnya ada di halaman ringkasan seri.

### Yang akan kamu kuasai

Setelah section ini, kamu bisa:

1. Menjelaskan beda window function dan GROUP BY, dan menulis `OVER (PARTITION BY ... ORDER BY ...)`.
2. Memberi peringkat dengan `ROW_NUMBER`, `RANK`, dan `DENSE_RANK`, dan memilih yang tepat saat ada nilai kembar.
3. Mengambil N teratas di setiap kelompok, permintaan window yang paling sering muncul di pekerjaan.
4. Menampilkan rata-rata kelompok dan persentase terhadap total di setiap baris.
5. Menghitung total berjalan dan rata-rata bergerak, dan memahami frame.
6. Membandingkan baris dengan baris sebelumnya atau sesudahnya dengan `LAG` dan `LEAD`, termasuk pertumbuhan bulan ke bulan.

### Cara belajar dengan halaman ini

Alurnya sama dengan section sebelumnya: kenapa penting, konsep, bentuk penulisan, contoh, 🔍 di balik layar, ⚠️ jebakan, dan 📌 wajib ingat. Window function terasa asing di awal. Setelah tiga atau empat contoh, polanya akan terasa sangat konsisten: pilih fungsinya, tentukan kelompoknya, tentukan urutannya.

**Waktu yang dibutuhkan:** 2-3 jam membaca dan mencoba, ditambah 60 menit latihan.

**Bekal yang dibutuhkan:** GROUP BY ([Section 3](/learn/sql/group-by)) dan CTE ([Section 5](/learn/sql/subquery-cte)).

### Data latihan kita

Section ini hanya memakai `employees` dan `orders`.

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

**Tabel `orders`**

| id | employee_id | amount | order_date |
| --- | --- | --- | --- |
| 101 | 1 | 500 | 2025-01-05 |
| 102 | 1 | 300 | 2025-01-20 |
| 103 | 3 | 700 | 2025-02-02 |
| 104 | 5 | 400 | 2025-02-10 |
| 105 | 1 | 200 | 2025-03-01 |
| 106 | 9 | 100 | 2025-03-05 |

### Angka untuk memeriksa hasil

| Ukuran | Nilai |
| --- | --- |
| Rata-rata gaji perusahaan | 6857,14 |
| Total gaji per departemen | 1 (Sales): 21000, 2 (IT): 17500, 3 (HR): 5000, NULL: 4500 |
| Rata-rata gaji per kota | Bandung 8750, Jakarta 7000, Medan 4500, Surabaya 5000 |
| Total penjualan | 2200 (semua pesanan) |
| Penjualan per bulan | 2025-01: 800, 2025-02: 1100, 2025-03: 300 |

Keanehan lama tetap berlaku dan akan muncul dengan wajah baru: nilai kembar Ayu dan Dewi akan menguji fungsi peringkat, gaji kosong Fajar akan menguji pengurutan, Eko yang tanpa departemen akan membentuk "departemen" sendiri, dan data penjualan Maret yang hanya sampai tanggal 5 akan menguji kejelianmu membaca tren.

## Bab 1: Memahami window function

### 1.1 Masalah yang diselesaikan

**Permintaan:** tampilkan setiap karyawan, gajinya, dan rata-rata gaji departemennya, berdampingan.

Dengan GROUP BY, kamu mendapat rata-rata per departemen, tetapi **nama karyawan hilang**, karena GROUP BY meringkas:

```sql
SELECT dept_id, AVG(salary) FROM employees GROUP BY dept_id;
-- 4 baris, satu per departemen. Tidak ada nama.
```

Dengan subquery ([Section 5](/learn/sql/subquery-cte)), bisa, tetapi panjang:

```sql
SELECT e.name, e.salary,
       (SELECT AVG(e2.salary) FROM employees e2 WHERE e2.dept_id = e.dept_id) AS rata_dept
FROM employees e;
```

Dengan window function, cukup satu baris tambahan:

```sql
SELECT name,
       dept_id,
       salary,
       AVG(salary) OVER (PARTITION BY dept_id) AS rata_dept
FROM employees
ORDER BY dept_id, name;
```

| name | dept_id | salary | rata_dept |
| --- | --- | --- | --- |
| Andi | 1 | 6000 | 7000 |
| Ayu | 1 | 7500 | 7000 |
| Dewi | 1 | 7500 | 7000 |
| Agus | 2 | 8500 | 8750 |
| Budi | 2 | 9000 | 8750 |
| Fajar | 2 | NULL | 8750 |
| Citra | 3 | 5000 | 5000 |
| Eko | NULL | 4500 | 4500 |

**Semua 8 baris tetap ada**, dan setiap baris membawa rata-rata kelompoknya. Itulah inti window function.

### 1.2 Definisi

**Konsep.** Window function adalah fungsi yang menghitung sesuatu **di atas sekumpulan baris yang berhubungan dengan baris saat ini** (disebut "window" atau jendela), dan hasilnya ditempelkan **ke setiap baris**, tanpa menggabungkan baris-baris itu menjadi satu.

**Analogi rapor kelas.** Rapor setiap siswa mencantumkan nilainya sendiri, **dan** di sampingnya tertulis "rata-rata kelas: 78" serta "peringkat: 5 dari 40". Setiap siswa tetap punya rapornya sendiri (baris tidak hilang), tetapi rapor itu memuat informasi yang dihitung dari seluruh kelas (jendela). GROUP BY seperti laporan wali kelas ke kepala sekolah: hanya rata-rata, tanpa nama siswa. Window function seperti rapor.

### 1.3 GROUP BY vs window function

| | GROUP BY | Window function |
| --- | --- | --- |
| Jumlah baris hasil | **berkurang**: 1 baris per kelompok | **tetap**: sama dengan jumlah baris awal |
| Bisa menampilkan kolom detail (nama)? | Tidak (aturan emas GROUP BY) | **Ya** |
| Ditulis dengan | `GROUP BY kolom` | `fungsi() OVER (PARTITION BY kolom)` |
| Kegunaan | ringkasan | detail + konteks kelompok, peringkat, perbandingan antarbaris |

Kata yang membedakan: **PARTITION BY membagi, GROUP BY meringkas.**

### 1.4 Anatomi OVER (...)

Setiap window function ditandai kata kunci `OVER`. Isi kurung setelah OVER menentukan **jendela** untuk setiap baris, dan terdiri dari tiga bagian yang semuanya opsional:

```sql
fungsi(...) OVER (
  PARTITION BY kolom_kelompok      -- 1. bagi baris jadi kelompok
  ORDER BY kolom_urutan            -- 2. urutan di dalam kelompok
  ROWS BETWEEN ... AND ...         -- 3. bingkai: baris mana saja yang dihitung
)
```

| Bagian | Pertanyaan yang dijawab | Jika tidak ditulis |
| --- | --- | --- |
| `PARTITION BY` | "Dihitung bersama baris yang mana?" | seluruh hasil query = satu jendela |
| `ORDER BY` | "Dalam urutan apa?" | tidak ada urutan; agregat dihitung atas seluruh partisi |
| Frame (`ROWS`/`RANGE`) | "Dari baris ke berapa sampai ke berapa?" | ada aturan bawaan (Bab 6) |

**`OVER ()` kosong** berarti jendelanya seluruh hasil query:

```sql
SELECT name, salary, ROUND(AVG(salary) OVER (), 2) AS rata_perusahaan
FROM employees;
-- setiap baris: 6857.14
```

**`PARTITION BY` mirip GROUP BY, tetapi tidak meringkas.** Bayangkan tabel dipotong-potong menjadi beberapa "jendela" berdasarkan nilai kolom, lalu fungsi dihitung di setiap jendela, dan hasilnya dibagikan ke setiap baris di jendela itu.

Untuk `PARTITION BY dept_id`:

| Jendela | Baris di dalamnya | AVG(salary) |
| --- | --- | --- |
| dept_id = 1 | Andi, Ayu, Dewi | 7000 |
| dept_id = 2 | Budi, Agus, Fajar | 8750 |
| dept_id = 3 | Citra | 5000 |
| dept_id = NULL | Eko | 4500 |

Perhatikan bahwa **NULL membentuk satu partisi sendiri**, sama seperti GROUP BY ([Section 3](/learn/sql/group-by), Bab 3.4). Eko punya jendelanya sendiri.

### 1.5 Posisi window function dalam urutan eksekusi

Ingat urutan eksekusi dari [Section 3](/learn/sql/group-by). Window function dihitung **setelah** WHERE, GROUP BY, dan HAVING, dan **sebelum** ORDER BY dan LIMIT:

> FROM → WHERE → GROUP BY → HAVING → **window function** (bersama SELECT) → DISTINCT → ORDER BY → LIMIT

Tiga konsekuensi penting:

1. **Window function hanya melihat baris yang lolos WHERE.** Baris yang dibuang WHERE tidak ikut dihitung.
2. **Window function tidak boleh ditulis di WHERE, GROUP BY, atau HAVING**, karena saat langkah-langkah itu berjalan, window function belum dihitung. Untuk memfilter hasil window function, bungkus dengan CTE atau subquery (Bab 3).
3. **Window function boleh di ORDER BY**, dan boleh dipakai **di atas hasil GROUP BY** (Bab 4.4).

```sql
-- ERROR
SELECT name, ROW_NUMBER() OVER (ORDER BY salary DESC) AS rn
FROM employees
WHERE ROW_NUMBER() OVER (ORDER BY salary DESC) <= 3;
-- ERROR: window functions are not allowed in WHERE
```

🔍 **Di balik layar: WindowAgg duduk di atas data yang sudah diurutkan**
Jalankan `EXPLAIN` pada query "rata-rata gaji departemen di setiap baris":

```
WindowAgg
  ->  Sort
        Sort Key: dept_id
        ->  Seq Scan on employees
```

Bacalah dari bawah. PostgreSQL membaca tabel, lalu **mengurutkan** baris berdasarkan `dept_id`, sehingga karyawan sedepartemen berdampingan. Setelah itu simpul `WindowAgg` menyapu dari atas. Setiap kali `dept_id` berganti, ia tahu satu "jendela" sudah selesai, menghitung rata-ratanya, lalu menempelkan angka itu ke setiap baris di jendela tersebut. Tidak ada baris yang dibuang, dan itulah bedanya dengan HashAggregate di [Section 3](/learn/sql/group-by).

> 📌 **Wajib ingat (Bab 1)**
> ```sql
> fungsi() OVER (PARTITION BY kolom ORDER BY kolom ROWS BETWEEN ... AND ...)
> AVG(salary) OVER ()                         -- seluruh hasil
> AVG(salary) OVER (PARTITION BY dept_id)     -- per kelompok
> ```
> - Window function **tidak mengurangi jumlah baris**. GROUP BY mengurangi.
> - **PARTITION BY membagi, GROUP BY meringkas.**
> - `OVER ()` = jendela seluruh hasil. NULL = **satu partisi** sendiri.
> - Dihitung **setelah WHERE/GROUP BY/HAVING**: tidak boleh di WHERE; filter lewat **CTE**.

## Bab 2: Fungsi peringkat

### 2.1 Tiga fungsi peringkat utama

**Konsep.** Fungsi peringkat memberi nomor pada setiap baris berdasarkan urutan yang ditentukan `ORDER BY` di dalam `OVER`. Ketiganya berbeda hanya pada cara menangani **nilai kembar** (ties).

| Fungsi | Nilai kembar | Setelah kembar | Analogi |
| --- | --- | --- | --- |
| `ROW_NUMBER()` | tetap diberi nomor **berbeda** | lanjut berurutan | nomor antrean: tidak ada dua orang bernomor sama |
| `RANK()` | diberi nomor **sama** | **meloncat** | juara olimpiade: dua emas, tidak ada perak, langsung perunggu |
| `DENSE_RANK()` | diberi nomor **sama** | **tidak meloncat** | tingkat gaji: golongan 1, 1, 2 tanpa celah |

Dokumentasi PostgreSQL mendefinisikannya begini: `rank` menghasilkan peringkat dengan celah, sama dengan `row_number` dari baris pertama di kelompok kembarnya; `dense_rank` menghitung kelompok kembar tanpa celah.

### 2.2 Contoh: peringkat gaji seluruh perusahaan

```sql
SELECT name,
       salary,
       ROW_NUMBER() OVER (ORDER BY salary DESC NULLS LAST, name) AS row_num,
       RANK()       OVER (ORDER BY salary DESC NULLS LAST)       AS rnk,
       DENSE_RANK() OVER (ORDER BY salary DESC NULLS LAST)       AS dense_rnk
FROM employees
ORDER BY row_num;
```

| name | salary | row_num | rnk | dense_rnk |
| --- | --- | --- | --- | --- |
| Budi | 9000 | 1 | 1 | 1 |
| Agus | 8500 | 2 | 2 | 2 |
| Ayu | 7500 | 3 | **3** | **3** |
| Dewi | 7500 | 4 | **3** | **3** |
| Andi | 6000 | 5 | **5** | **4** |
| Citra | 5000 | 6 | 6 | 5 |
| Eko | 4500 | 7 | 7 | 6 |
| Fajar | NULL | 8 | 8 | 7 |

Fokus pada Ayu, Dewi, dan Andi:

- **ROW_NUMBER**: Ayu 3, Dewi 4. Walaupun gajinya sama, nomornya berbeda. Siapa yang mendapat 3 ditentukan kolom tambahan `name` di ORDER BY (tie-breaker).
- **RANK**: Ayu dan Dewi sama-sama 3. Andi mendapat **5**, karena posisi 4 "terpakai" oleh Dewi. Ada celah.
- **DENSE_RANK**: Ayu dan Dewi sama-sama 3. Andi mendapat **4**, tanpa celah.

`NULLS LAST` membuat Fajar (gaji kosong) di posisi terakhir. Tanpa itu, PostgreSQL menaruh NULL di **posisi pertama** saat DESC ([Section 1](/learn/sql/select), Bab 7.6), dan Fajar akan menjadi "peringkat 1". Ini jebakan nyata di setiap laporan peringkat.

### 2.3 ROW_NUMBER tanpa tie-breaker: hasil tidak pasti

```sql
ROW_NUMBER() OVER (ORDER BY salary DESC NULLS LAST)
```

Tanpa `name` sebagai penentu, Ayu dan Dewi sama-sama bergaji 7500, dan database bebas memberi nomor 3 ke salah satunya. Hasilnya bisa berbeda antara satu eksekusi dan eksekusi lain. **Selalu tambahkan kolom unik** (`id` atau `name` yang unik) di akhir ORDER BY saat memakai ROW_NUMBER, kalau hasilnya harus konsisten.

### 2.4 Peringkat per kelompok dengan PARTITION BY

**Permintaan:** peringkat gaji di dalam setiap departemen.

```sql
SELECT name,
       dept_id,
       salary,
       ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST, name) AS row_num,
       RANK()       OVER (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST)       AS rnk,
       DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST)       AS dense_rnk
FROM employees
ORDER BY dept_id, row_num;
```

| name | dept_id | salary | row_num | rnk | dense_rnk |
| --- | --- | --- | --- | --- | --- |
| Ayu | 1 | 7500 | 1 | 1 | 1 |
| Dewi | 1 | 7500 | 2 | 1 | 1 |
| Andi | 1 | 6000 | 3 | **3** | **2** |
| Budi | 2 | 9000 | 1 | 1 | 1 |
| Agus | 2 | 8500 | 2 | 2 | 2 |
| Fajar | 2 | NULL | 3 | 3 | 3 |
| Citra | 3 | 5000 | 1 | 1 | 1 |
| Eko | NULL | 4500 | 1 | 1 | 1 |

**Nomor dimulai ulang dari 1 di setiap departemen.** PARTITION BY membuat setiap departemen punya "lomba" sendiri.

🔍 **Di balik layar: peringkat hanyalah penghitung yang direset**
Setelah baris diurutkan per departemen dan gaji, menghitung `ROW_NUMBER` sangat murah. WindowAgg cukup menyimpan satu penghitung: tambah satu di setiap baris, kembalikan ke 1 setiap kali departemen berganti. `RANK` dan `DENSE_RANK` sedikit lebih cerdas: penghitungnya hanya naik saat nilai gaji berubah. Yang mahal bukan peringkatnya, melainkan pengurutan di bawahnya. Itulah kenapa index yang sudah urut ([Section 9](/learn/sql/indexes-explain)) bisa mempercepat window function.

### 2.5 Fungsi peringkat lainnya

| Fungsi | Arti | Contoh kegunaan |
| --- | --- | --- |
| `NTILE(n)` | membagi baris menjadi n kelompok sama besar, diberi nomor 1 sampai n | kuartil, desil, membagi pelanggan ke 4 segmen |
| `PERCENT_RANK()` | (rank - 1) ÷ (jumlah baris - 1), antara 0 dan 1 | "berada di persentil berapa" |
| `CUME_DIST()` | proporsi baris yang kurang dari atau sama dengan baris ini | distribusi kumulatif |

**Contoh NTILE: bagi karyawan menjadi 4 kelompok gaji.**

```sql
SELECT name,
       salary,
       NTILE(4) OVER (ORDER BY salary DESC NULLS LAST, name) AS kuartil
FROM employees;
```

| name | salary | kuartil |
| --- | --- | --- |
| Budi | 9000 | 1 |
| Agus | 8500 | 1 |
| Ayu | 7500 | 2 |
| Dewi | 7500 | 2 |
| Andi | 6000 | 3 |
| Citra | 5000 | 3 |
| Eko | 4500 | 4 |
| Fajar | NULL | 4 |

8 baris dibagi 4 kelompok, masing-masing 2 baris. Jika jumlah baris tidak habis dibagi, kelompok awal mendapat satu baris lebih banyak. NTILE membagi berdasarkan **jumlah baris**, bukan nilai, sehingga dua orang bergaji sama bisa jatuh ke kelompok berbeda jika kebetulan berada di batas.

> 📌 **Wajib ingat (Bab 2)**
> ```sql
> ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST, name)
> RANK()       OVER (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST)
> DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST)
> ```
> - Nilai kembar 7500, 7500, lalu 6000:
>   - **ROW_NUMBER: 3, 4, 5** (selalu unik)
>   - **RANK: 3, 3, 5** (sama, lalu meloncat)
>   - **DENSE_RANK: 3, 3, 4** (sama, tanpa loncatan)
> - Fungsi peringkat **wajib ORDER BY** di dalam OVER.
> - ROW_NUMBER: tambahkan **tie-breaker unik** agar hasil konsisten.
> - PostgreSQL DESC menaruh NULL di atas: tulis **NULLS LAST**.

## Bab 3: Top N per kelompok

Ini **permintaan window function yang paling sering muncul di pekerjaan**. Polanya selalu sama: beri peringkat per kelompok di CTE, lalu saring peringkatnya di query luar.

### 3.1 Pola dasar

```sql
WITH berperingkat AS (
  SELECT ...,
         FUNGSI_PERINGKAT() OVER (PARTITION BY kelompok ORDER BY nilai DESC) AS rk
  FROM tabel
)
SELECT *
FROM berperingkat
WHERE rk <= N;
```

CTE diperlukan karena window function **tidak boleh di WHERE** (Bab 1.5). CTE menghitung peringkat lebih dulu, lalu query luar memperlakukan `rk` sebagai kolom biasa yang bisa disaring.

🔍 **Di balik layar: PostgreSQL berhenti setelah tiga teratas**
Coba `EXPLAIN` pada pola "tiga gaji tertinggi" dengan `WHERE rn <= 3` di luar CTE:

```
Subquery Scan on t
  ->  WindowAgg
        Run Condition: (row_number() OVER (?) <= 3)
        ->  Sort
              Sort Key: employees.salary DESC NULLS LAST
```

Baris `Run Condition` artinya PostgreSQL membawa syarat `rn <= 3` ke dalam WindowAgg. Begitu nomor urut melewati 3, ia berhenti menghitung untuk sisa baris, karena nomor urut hanya bisa naik dan tidak mungkin kembali di bawah 3. Fitur ini ada sejak PostgreSQL 15. Kamu cukup menulis pola CTE yang biasa, dan database yang mengurus efisiensinya.

### 3.2 Memilih fungsi yang tepat

Ketiga fungsi peringkat memberi hasil **berbeda** untuk permintaan yang sama ketika ada nilai kembar. Memilih yang salah adalah kesalahan yang sangat umum.

**Permintaan A:** "Tampilkan **tepat 2** karyawan bergaji tertinggi di setiap departemen."

```sql
WITH r AS (
  SELECT name, dept_id, salary,
         ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST, name) AS rk
  FROM employees
)
SELECT name, dept_id, salary FROM r WHERE rk <= 2 ORDER BY dept_id, rk;
```

| name | dept_id | salary |
| --- | --- | --- |
| Ayu | 1 | 7500 |
| Dewi | 1 | 7500 |
| Budi | 2 | 9000 |
| Agus | 2 | 8500 |
| Citra | 3 | 5000 |
| Eko | NULL | 4500 |

**Permintaan B:** "Tampilkan karyawan dengan **2 tingkat gaji tertinggi** di setiap departemen" (semua yang gajinya termasuk dua nilai teratas).

```sql
WITH r AS (
  SELECT name, dept_id, salary,
         DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST) AS rk
  FROM employees
)
SELECT name, dept_id, salary FROM r WHERE rk <= 2 ORDER BY dept_id, rk, name;
```

| name | dept_id | salary |
| --- | --- | --- |
| Ayu | 1 | 7500 |
| Dewi | 1 | 7500 |
| **Andi** | 1 | 6000 |
| Budi | 2 | 9000 |
| Agus | 2 | 8500 |
| Citra | 3 | 5000 |
| Eko | NULL | 4500 |

Andi ikut, karena di departemen 1 ada dua tingkat gaji: 7500 (tingkat 1) dan 6000 (tingkat 2).

**Panduan memilih:**

| Kalimat permintaan | Fungsi |
| --- | --- |
| "tepat N baris per kelompok", "N orang saja", "ambil satu baris per kelompok" | `ROW_NUMBER` |
| "N peringkat teratas, nilai kembar ikut semua" (aturan olimpiade) | `RANK` |
| "N nilai/tingkat tertinggi yang berbeda", "gaji tertinggi ke-N" | `DENSE_RANK` |

Jika permintaannya tidak jelas, **tanyakan** atau sebutkan asumsimu ("saya pakai DENSE_RANK agar karyawan bergaji sama ikut semua"). Peminta jarang memikirkan nilai kembar sampai kamu menunjukkannya.

### 3.3 Gaji tertinggi ke-N dengan DENSE_RANK

Ini cara ketiga (setelah LIMIT OFFSET dan correlated subquery di [Section 5](/learn/sql/subquery-cte)) untuk permintaan klasik "gaji tertinggi ke-N", dan yang paling banyak dipakai di pekerjaan.

**Permintaan:** siapa yang gajinya tertinggi ketiga di perusahaan?

```sql
WITH r AS (
  SELECT name, salary,
         DENSE_RANK() OVER (ORDER BY salary DESC) AS rk
  FROM employees
  WHERE salary IS NOT NULL
)
SELECT name, salary FROM r WHERE rk = 3;
-- Ayu 7500, Dewi 7500
```

Kelebihannya dibanding cara lain: menampilkan **semua orang** pada tingkat itu, mudah diubah ke "per departemen" dengan menambah `PARTITION BY dept_id`, dan mudah dibaca.

### 3.4 Teratas per kelompok, termasuk kelompok NULL

**Permintaan:** karyawan bergaji tertinggi di setiap departemen (nilai kembar ikut semua).

```sql
WITH r AS (
  SELECT name, dept_id, salary,
         RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST) AS rk
  FROM employees
)
SELECT name, dept_id, salary FROM r WHERE rk = 1 ORDER BY dept_id, name;
-- Ayu, Dewi (1); Budi (2); Citra (3); Eko (NULL)
```

Bandingkan dengan correlated subquery di [Section 5](/learn/sql/subquery-cte) (Bab 5.3), yang **tidak** menampilkan Eko, karena `e2.dept_id = e.dept_id` tidak pernah TRUE untuk NULL. PARTITION BY menganggap semua NULL satu kelompok, sehingga Eko menjadi "tertinggi" di kelompoknya. Mana yang benar tergantung permintaannya; kalau karyawan tanpa departemen tidak boleh ikut, tambahkan `WHERE dept_id IS NOT NULL` di CTE.

### 3.5 Satu baris terbaru per kelompok (deduplikasi)

Pola yang sangat sering dipakai di pekerjaan nyata: dari banyak baris per kunci, ambil **satu** yang terbaru.

**Permintaan:** pesanan terakhir setiap karyawan.

```sql
WITH r AS (
  SELECT id, employee_id, amount, order_date,
         ROW_NUMBER() OVER (PARTITION BY employee_id ORDER BY order_date DESC, id DESC) AS rn
  FROM orders
)
SELECT id, employee_id, amount, order_date
FROM r
WHERE rn = 1
ORDER BY employee_id;
```

| id | employee_id | amount | order_date |
| --- | --- | --- | --- |
| 105 | 1 | 200 | 2025-03-01 |
| 103 | 3 | 700 | 2025-02-02 |
| 104 | 5 | 400 | 2025-02-10 |
| 106 | 9 | 100 | 2025-03-05 |

Ganti `DESC` menjadi `ASC` untuk pesanan **pertama** setiap karyawan (101, 103, 104, 106). Pola yang sama dipakai untuk "status terakhir setiap pengiriman", "harga terbaru setiap produk", atau membersihkan data duplikat hasil impor (menyimpan `rn = 1`, menghapus `rn > 1`, dibahas di [Section 8](/learn/sql/modifying-data)).

PostgreSQL punya jalan pintas `DISTINCT ON (employee_id) ... ORDER BY employee_id, order_date DESC` ([Section 1](/learn/sql/select), Bab 7.5), tetapi pola ROW_NUMBER bekerja di semua database dan lebih mudah diubah menjadi "2 terakhir", "3 terakhir", dan seterusnya.

> 📌 **Wajib ingat (Bab 3)**
> ```sql
> WITH r AS (
>   SELECT *,
>          DENSE_RANK() OVER (PARTITION BY kelompok ORDER BY nilai DESC) AS rk
>   FROM tabel
> )
> SELECT * FROM r WHERE rk <= N;
> ```
> - Window function tidak bisa di WHERE: **peringkat di CTE, saring di luar**.
> - **Tepat N baris → ROW_NUMBER. Kembar ikut, dengan loncatan → RANK. N tingkat nilai → DENSE_RANK.**
> - Satu baris terbaru per kelompok: `ROW_NUMBER() ... ORDER BY tanggal DESC` lalu `rn = 1`.
> - PARTITION BY memperlakukan NULL sebagai **satu kelompok**.

## Bab 4: Agregat sebagai window function

### 4.1 Semua agregat bisa menjadi window

Fungsi agregat biasa, `SUM`, `AVG`, `COUNT`, `MIN`, `MAX`, menjadi window function begitu diikuti `OVER (...)`. Tanpa OVER, mereka meringkas baris. Dengan OVER, mereka menempelkan hasil ke setiap baris.

```sql
SELECT name,
       dept_id,
       salary,
       COUNT(*)    OVER (PARTITION BY dept_id) AS jumlah_dept,
       SUM(salary) OVER (PARTITION BY dept_id) AS total_dept,
       MAX(salary) OVER (PARTITION BY dept_id) AS max_dept,
       MIN(salary) OVER (PARTITION BY dept_id) AS min_dept
FROM employees
ORDER BY dept_id, name;
```

| name | dept_id | salary | jumlah_dept | total_dept | max_dept | min_dept |
| --- | --- | --- | --- | --- | --- | --- |
| Andi | 1 | 6000 | 3 | 21000 | 7500 | 6000 |
| Ayu | 1 | 7500 | 3 | 21000 | 7500 | 6000 |
| Dewi | 1 | 7500 | 3 | 21000 | 7500 | 6000 |
| Agus | 2 | 8500 | 3 | 17500 | 9000 | 8500 |
| Budi | 2 | 9000 | 3 | 17500 | 9000 | 8500 |
| Fajar | 2 | NULL | 3 | 17500 | 9000 | 8500 |
| Citra | 3 | 5000 | 1 | 5000 | 5000 | 5000 |
| Eko | NULL | 4500 | 1 | 4500 | 4500 | 4500 |

Aturan NULL dari [Section 3](/learn/sql/group-by) tetap berlaku: `COUNT(*)` menghitung Fajar, `SUM` dan `MAX` mengabaikan gajinya.

**Tidak ada ORDER BY di dalam OVER**, sehingga setiap agregat dihitung atas **seluruh partisi**. Begitu ORDER BY ditambahkan, perilakunya berubah menjadi "berjalan" (Bab 5). Ini perbedaan yang sangat penting.

### 4.2 Membandingkan baris dengan kelompoknya

**Permintaan:** karyawan yang gajinya di atas rata-rata kotanya (permintaan dari [Section 5](/learn/sql/subquery-cte), Bab 5.2, kini dengan window).

```sql
WITH x AS (
  SELECT name, city, salary,
         AVG(salary) OVER (PARTITION BY city) AS rata_kota
  FROM employees
)
SELECT name, city, salary, ROUND(rata_kota, 2) AS rata_kota
FROM x
WHERE salary > rata_kota
ORDER BY city, name;
-- Budi (Bandung, 8750.00); Ayu, Dewi (Jakarta, 7000.00)
```

Rata-rata setiap kota dihitung **sekali**, bukan per baris seperti correlated subquery. Di tabel besar, ini biasanya jauh lebih cepat.

**Selisih dari rata-rata dan dari nilai tertinggi:**

```sql
SELECT name, dept_id, salary,
       salary - AVG(salary) OVER (PARTITION BY dept_id) AS beda_rata,
       MAX(salary) OVER (PARTITION BY dept_id) - salary AS kurang_dari_tertinggi
FROM employees
WHERE dept_id = 1;
```

| name | dept_id | salary | beda_rata | kurang_dari_tertinggi |
| --- | --- | --- | --- | --- |
| Andi | 1 | 6000 | -1000 | 1500 |
| Ayu | 1 | 7500 | 500 | 0 |
| Dewi | 1 | 7500 | 500 | 0 |

Perhatikan bahwa `WHERE dept_id = 1` berjalan **sebelum** window function, sehingga jendelanya hanya berisi departemen 1. Itu benar di sini. Tetapi kalau kamu ingin membandingkan dengan rata-rata **perusahaan** sambil hanya menampilkan departemen 1, filter harus dilakukan **setelah** window (di query luar CTE), bukan di WHERE yang sama.

### 4.3 Persentase terhadap total

**Permintaan:** kontribusi gaji setiap karyawan terhadap total gaji departemennya.

```sql
SELECT name, dept_id, salary,
       ROUND(salary * 100.0 / SUM(salary) OVER (PARTITION BY dept_id), 2) AS persen_dept
FROM employees
ORDER BY dept_id, persen_dept DESC NULLS LAST;
```

| name | dept_id | salary | persen_dept |
| --- | --- | --- | --- |
| Ayu | 1 | 7500 | 35.71 |
| Dewi | 1 | 7500 | 35.71 |
| Andi | 1 | 6000 | 28.57 |
| Budi | 2 | 9000 | 51.43 |
| Agus | 2 | 8500 | 48.57 |
| Fajar | 2 | NULL | NULL |
| Citra | 3 | 5000 | 100.00 |
| Eko | NULL | 4500 | 100.00 |

Ingat `100.0` agar tidak terkena pembagian bilangan bulat ([Section 1](/learn/sql/select), Bab 7.3).

### 4.4 Window di atas GROUP BY

Window function dihitung **setelah** GROUP BY. Artinya, kamu bisa menghitung agregat per kelompok dengan GROUP BY, lalu menghitung window **di atas hasil kelompok itu**. Ini cara paling ringkas untuk "persentase setiap kelompok terhadap total" (permintaan yang tertunda sejak [Section 3](/learn/sql/group-by), Bab 6.5).

```sql
SELECT city,
       COUNT(*) AS jumlah,
       ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) AS persen
FROM employees
GROUP BY city
ORDER BY jumlah DESC, city;
```

| city | jumlah | persen |
| --- | --- | --- |
| Jakarta | 4 | 50.00 |
| Bandung | 2 | 25.00 |
| Medan | 1 | 12.50 |
| Surabaya | 1 | 12.50 |

**Cara membaca `SUM(COUNT(*)) OVER ()`:** GROUP BY menghasilkan 4 baris dengan `COUNT(*)` = 4, 2, 1, 1. Lalu `SUM(...) OVER ()` menjumlahkan nilai-nilai itu di **seluruh** 4 baris: 4 + 2 + 1 + 1 = 8. Agregat di dalam (`COUNT`) bekerja per kelompok; agregat luar (`SUM ... OVER`) bekerja di atas hasil kelompok.

Bentuk ini terlihat aneh pertama kali, tetapi sangat berguna. Bandingkan dengan versi subquery di [Section 5](/learn/sql/subquery-cte) (Bab 2.3), yang membaca tabel dua kali.

**Peringkat kelompok:** kota dengan karyawan terbanyak.

```sql
SELECT city,
       COUNT(*) AS jumlah,
       RANK() OVER (ORDER BY COUNT(*) DESC) AS peringkat
FROM employees
GROUP BY city;
-- Jakarta 1, Bandung 2, Medan 3, Surabaya 3
```

> 📌 **Wajib ingat (Bab 4)**
> ```sql
> AVG(salary) OVER (PARTITION BY city)                             -- rata-rata kelompok di setiap baris
> salary * 100.0 / SUM(salary) OVER (PARTITION BY dept_id)         -- persen terhadap kelompok
> COUNT(*) * 100.0 / SUM(COUNT(*)) OVER ()                         -- persen kelompok terhadap total (dengan GROUP BY)
> ```
> - SUM/AVG/COUNT/MIN/MAX + **OVER** = window function.
> - **Tanpa ORDER BY di OVER: dihitung atas seluruh partisi.** Dengan ORDER BY: berjalan (Bab 5).
> - Window dihitung **setelah GROUP BY**: `SUM(COUNT(*)) OVER ()` sah.
> - WHERE menyaring **sebelum** window: hati-hati jika window harus melihat seluruh data.

## Bab 5: Running total (total berjalan)

### 5.1 ORDER BY di dalam OVER mengubah segalanya

**Konsep.** Begitu kamu menambahkan `ORDER BY` di dalam OVER pada fungsi agregat, perhitungannya tidak lagi atas seluruh partisi, melainkan **dari baris pertama sampai baris saat ini**. Hasilnya: total berjalan (running total), hitungan berjalan, rata-rata berjalan.

**Analogi saldo tabungan.** Buku tabungan tidak hanya mencatat setiap transaksi, tetapi juga saldo setelah setiap transaksi. Saldo itu adalah running total: jumlah semua transaksi dari awal sampai baris itu.

```sql
SELECT id,
       order_date,
       amount,
       SUM(amount) OVER (ORDER BY order_date, id) AS running_total,
       SUM(amount) OVER ()                        AS total_semua
FROM orders
ORDER BY order_date, id;
```

| id | order_date | amount | running_total | total_semua |
| --- | --- | --- | --- | --- |
| 101 | 2025-01-05 | 500 | 500 | 2200 |
| 102 | 2025-01-20 | 300 | 800 | 2200 |
| 103 | 2025-02-02 | 700 | 1500 | 2200 |
| 104 | 2025-02-10 | 400 | 1900 | 2200 |
| 105 | 2025-03-01 | 200 | 2100 | 2200 |
| 106 | 2025-03-05 | 100 | 2200 | 2200 |

Dua kolom, satu-satunya perbedaan adalah `ORDER BY` di dalam OVER:

- `SUM(amount) OVER ()`: total seluruh pesanan, sama di setiap baris.
- `SUM(amount) OVER (ORDER BY ...)`: total dari pesanan pertama sampai pesanan saat ini.

Baris terakhir running total selalu sama dengan total keseluruhan. Ini cara cepat memeriksa hasilmu.

### 5.2 Running total per kelompok

Tambahkan PARTITION BY, dan running total dimulai ulang di setiap kelompok.

**Permintaan:** total penjualan berjalan untuk setiap karyawan.

```sql
SELECT employee_id,
       id,
       order_date,
       amount,
       SUM(amount) OVER (PARTITION BY employee_id ORDER BY order_date, id) AS running_karyawan
FROM orders
ORDER BY employee_id, order_date;
```

| employee_id | id | order_date | amount | running_karyawan |
| --- | --- | --- | --- | --- |
| 1 | 101 | 2025-01-05 | 500 | 500 |
| 1 | 102 | 2025-01-20 | 300 | 800 |
| 1 | 105 | 2025-03-01 | 200 | 1000 |
| 3 | 103 | 2025-02-02 | 700 | 700 |
| 5 | 104 | 2025-02-10 | 400 | 400 |
| 9 | 106 | 2025-03-05 | 100 | 100 |

### 5.3 Hitungan dan rata-rata berjalan

```sql
SELECT id, order_date, amount,
       COUNT(*)    OVER (ORDER BY order_date, id)              AS pesanan_ke,
       ROUND(AVG(amount) OVER (ORDER BY order_date, id), 2)    AS rata_berjalan
FROM orders
ORDER BY order_date, id;
```

| id | amount | pesanan_ke | rata_berjalan |
| --- | --- | --- | --- |
| 101 | 500 | 1 | 500.00 |
| 102 | 300 | 2 | 400.00 |
| 103 | 700 | 3 | 500.00 |
| 104 | 400 | 4 | 475.00 |
| 105 | 200 | 5 | 420.00 |
| 106 | 100 | 6 | 366.67 |

### 5.4 Running total bulanan: menggabungkan GROUP BY dan window

**Permintaan:** total penjualan per bulan dan total kumulatif sampai bulan itu.

```sql
SELECT DATE_TRUNC('month', order_date)::date AS bulan,
       SUM(amount) AS total_bulan,
       SUM(SUM(amount)) OVER (ORDER BY DATE_TRUNC('month', order_date)) AS kumulatif
FROM orders
GROUP BY DATE_TRUNC('month', order_date)
ORDER BY bulan;
```

| bulan | total_bulan | kumulatif |
| --- | --- | --- |
| 2025-01-01 | 800 | 800 |
| 2025-02-01 | 1100 | 1900 |
| 2025-03-01 | 300 | 2200 |

`SUM(SUM(amount))` terlihat aneh tetapi logis: `SUM(amount)` di dalam dihitung per bulan oleh GROUP BY; `SUM(...) OVER (ORDER BY ...)` di luar menjumlahkan hasil bulanan secara berjalan. Kalau ini membingungkan, versi CTE lebih mudah dibaca:

```sql
WITH bulanan AS (
  SELECT DATE_TRUNC('month', order_date)::date AS bulan, SUM(amount) AS total_bulan
  FROM orders
  GROUP BY 1
)
SELECT bulan, total_bulan,
       SUM(total_bulan) OVER (ORDER BY bulan) AS kumulatif
FROM bulanan
ORDER BY bulan;
```

> 📌 **Wajib ingat (Bab 5)**
> ```sql
> SUM(amount) OVER (ORDER BY order_date, id)                              -- running total
> SUM(amount) OVER (PARTITION BY employee_id ORDER BY order_date, id)     -- running total per kelompok
> SUM(SUM(amount)) OVER (ORDER BY bulan)                                  -- kumulatif setelah GROUP BY
> ```
> - **Agregat + ORDER BY di OVER = berjalan** (awal sampai baris ini).
> - **Agregat tanpa ORDER BY di OVER = seluruh partisi.**
> - Baris terakhir running total = total keseluruhan.
> - Tambahkan **kolom unik** di ORDER BY (lihat jebakan nilai kembar di Bab 6.3).

## Bab 6: Frame (bingkai jendela)

### 6.1 Konsep

**Konsep.** Frame menentukan **baris mana saja** di dalam partisi yang ikut dihitung untuk baris saat ini. PARTITION BY memilih kelompok; frame memilih **potongan** dari kelompok itu, relatif terhadap baris saat ini.

**Analogi kereta.** Partisi adalah satu rangkaian kereta. Kamu duduk di satu gerbong (baris saat ini). Frame adalah "gerbong mana saja yang kamu lihat": hanya gerbongmu, dua gerbong di depanmu sampai gerbongmu, atau seluruh rangkaian.

**Syntax:**

```sql
ROWS BETWEEN awal AND akhir
```

| Batas | Arti |
| --- | --- |
| `UNBOUNDED PRECEDING` | baris pertama partisi |
| `n PRECEDING` | n baris sebelum baris saat ini |
| `CURRENT ROW` | baris saat ini |
| `n FOLLOWING` | n baris sesudah baris saat ini |
| `UNBOUNDED FOLLOWING` | baris terakhir partisi |

Contoh frame yang paling sering dipakai:

| Frame | Arti | Kegunaan |
| --- | --- | --- |
| `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` | awal sampai baris ini | running total |
| `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW` | 3 baris terakhir | moving average 3 periode |
| `ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING` | baris sebelum, ini, sesudah | penghalusan (smoothing) |
| `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING` | seluruh partisi | LAST_VALUE yang benar |

### 6.2 Moving average

**Permintaan:** rata-rata nilai 3 pesanan terakhir (termasuk pesanan saat ini).

```sql
SELECT id, order_date, amount,
       ROUND(AVG(amount) OVER (ORDER BY order_date, id
                               ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS ma3
FROM orders
ORDER BY order_date, id;
```

| id | amount | baris yang dihitung | ma3 |
| --- | --- | --- | --- |
| 101 | 500 | 500 | 500.00 |
| 102 | 300 | 500, 300 | 400.00 |
| 103 | 700 | 500, 300, 700 | 500.00 |
| 104 | 400 | 300, 700, 400 | 466.67 |
| 105 | 200 | 700, 400, 200 | 433.33 |
| 106 | 100 | 400, 200, 100 | 233.33 |

Dua baris pertama dihitung dari baris yang tersedia saja (1 dan 2 baris). Moving average dipakai luas untuk melihat tren penjualan tanpa terganggu lonjakan harian.

🔍 **Di balik layar: jendela yang bergeser**
Untuk total berjalan, PostgreSQL tidak menjumlahkan ulang semua baris dari awal setiap kali pindah baris. Ia menyimpan total sementara dan cukup menambahkan baris baru. Untuk rata-rata bergerak tiga baris, jendelanya bergeser: satu baris masuk di depan, satu baris keluar di belakang. Untuk fungsi seperti SUM dan AVG, PostgreSQL bisa "mengurangkan" baris yang keluar alih-alih menghitung ulang seluruh jendela. Itulah kenapa rata-rata bergerak tetap cepat walaupun jendelanya lebar.

### 6.3 Frame bawaan dan jebakan nilai kembar

Ketika kamu menulis ORDER BY di OVER **tanpa** menulis frame, database memakai frame bawaan. Dokumentasi PostgreSQL menyebutkan bahwa dengan ORDER BY, frame bawaan membentang **dari awal partisi sampai "peer" terakhir dari baris saat ini**. Peer adalah baris-baris yang nilainya **sama** menurut ORDER BY.

Frame bawaan ini secara lengkap adalah `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`. Kata kuncinya **RANGE**, bukan ROWS:

| | `ROWS` | `RANGE` |
| --- | --- | --- |
| Menghitung berdasarkan | **posisi baris** fisik | **nilai** di ORDER BY |
| Baris dengan nilai sama (peers) | diproses satu per satu | **masuk bersamaan** |

**Akibatnya: running total dengan nilai kembar.** Urutkan gaji naik dan hitung total berjalan:

```sql
SELECT name, salary,
       SUM(salary) OVER (ORDER BY salary)                    AS bawaan_range,
       SUM(salary) OVER (ORDER BY salary, name
                         ROWS BETWEEN UNBOUNDED PRECEDING
                         AND CURRENT ROW)                    AS dengan_rows
FROM employees
ORDER BY salary, name;
```

| name | salary | bawaan_range | dengan_rows |
| --- | --- | --- | --- |
| Eko | 4500 | 4500 | 4500 |
| Citra | 5000 | 9500 | 9500 |
| Andi | 6000 | 15500 | 15500 |
| Ayu | 7500 | **30500** | **23000** |
| Dewi | 7500 | **30500** | **30500** |
| Agus | 8500 | 39000 | 39000 |
| Budi | 9000 | 48000 | 48000 |
| Fajar | NULL | 48000 | 48000 |

Dengan frame bawaan (RANGE), Ayu dan Dewi adalah peers (sama-sama 7500), sehingga keduanya ikut dihitung bersamaan: **30500 di kedua baris**. Running total "meloncat" dan Ayu tidak pernah mendapat 23000. Dengan `ROWS` dan tie-breaker `name`, setiap baris diproses satu per satu.

Dokumentasi PostgreSQL sendiri memperingatkan bahwa agregat dengan ORDER BY dan frame bawaan berperilaku seperti "running sum" yang mungkin bukan yang kamu inginkan.

**Aturan praktis untuk running total:** pakai ORDER BY dengan **kolom unik** (`order_date, id`), atau tulis eksplisit `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`. Di contoh Bab 5, kita menulis `ORDER BY order_date, id`, sehingga tidak ada peers dan hasilnya aman.

### 6.4 FIRST_VALUE dan LAST_VALUE: jebakan frame paling terkenal

**Konsep.** `FIRST_VALUE(x)` mengambil nilai x dari baris **pertama** di frame. `LAST_VALUE(x)` mengambil dari baris **terakhir** di frame. `NTH_VALUE(x, n)` dari baris ke-n.

**Permintaan:** untuk setiap karyawan, tampilkan nama karyawan bergaji tertinggi dan terendah di departemennya.

Percobaan yang terlihat wajar:

```sql
SELECT name, dept_id, salary,
       FIRST_VALUE(name) OVER (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST, name) AS tertinggi,
       LAST_VALUE(name)  OVER (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST, name) AS terendah
FROM employees
WHERE dept_id IN (1, 2)
ORDER BY dept_id, salary DESC NULLS LAST, name;
```

| name | dept_id | salary | tertinggi | terendah |
| --- | --- | --- | --- | --- |
| Ayu | 1 | 7500 | Ayu | **Ayu** |
| Dewi | 1 | 7500 | Ayu | **Dewi** |
| Andi | 1 | 6000 | Ayu | Andi |
| Budi | 2 | 9000 | Budi | **Budi** |
| Agus | 2 | 8500 | Budi | **Agus** |
| Fajar | 2 | NULL | Budi | Fajar |

`FIRST_VALUE` benar. `LAST_VALUE` salah: ia hanya mengembalikan **baris itu sendiri**. Kenapa? Frame bawaan berhenti di baris saat ini (atau peer terakhirnya). Dari sudut pandang Ayu, "baris terakhir di frame" adalah Ayu sendiri, karena frame belum menjangkau Dewi dan Andi. Dokumentasi PostgreSQL menyebut bahwa `last_value` dan kadang `nth_value` memberi hasil yang tidak berguna dengan frame bawaan.

**Perbaikan: perluas frame ke seluruh partisi.**

```sql
LAST_VALUE(name) OVER (
  PARTITION BY dept_id
  ORDER BY salary DESC NULLS LAST, name
  ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
) AS terendah
-- departemen 1: Andi di semua baris; departemen 2: Fajar di semua baris
```

Departemen 2 menghasilkan Fajar, karena gajinya NULL dan ditaruh terakhir oleh NULLS LAST. Kalau maksudnya "gaji terendah yang diketahui", pilih urutan yang menaruh NULL di awal, atau saring NULL lebih dulu.

**Trik yang lebih sederhana:** untuk "nilai terakhir", pakai FIRST_VALUE dengan urutan dibalik. `FIRST_VALUE(name) OVER (PARTITION BY dept_id ORDER BY salary ASC NULLS LAST)` langsung memberi gaji terendah tanpa perlu mengatur frame.

> 📌 **Wajib ingat (Bab 6)**
> ```sql
> AVG(x) OVER (ORDER BY tgl, id ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)       -- moving average 3
> SUM(x) OVER (ORDER BY tgl, id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) -- running total eksplisit
> LAST_VALUE(x) OVER (PARTITION BY k ORDER BY y
>                     ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING)
> ```
> - Frame = **baris mana di dalam partisi** yang dihitung untuk baris saat ini.
> - Frame bawaan dengan ORDER BY = **RANGE dari awal sampai peer terakhir**: nilai kembar masuk bersamaan.
> - Running total aman: **ORDER BY kolom unik** atau `ROWS BETWEEN ...`.
> - **LAST_VALUE dengan frame bawaan = baris itu sendiri.** Perluas frame, atau pakai FIRST_VALUE dengan urutan dibalik.

## Bab 7: LAG dan LEAD, membandingkan dengan baris lain

### 7.1 Konsep

**Konsep.** `LAG(kolom)` mengambil nilai kolom dari **baris sebelumnya**. `LEAD(kolom)` mengambil dari **baris sesudahnya**. "Sebelum" dan "sesudah" ditentukan ORDER BY di dalam OVER.

**Analogi antrean.** Setiap orang di antrean bisa menoleh ke belakang (LAG) atau melihat ke depan (LEAD). Orang paling depan tidak punya siapa-siapa di depannya; orang paling belakang tidak punya siapa-siapa di belakangnya. Di posisi itu, hasilnya NULL.

**Syntax lengkap:**

```sql
LAG(kolom, jarak, nilai_default)  OVER (PARTITION BY ... ORDER BY ...)
LEAD(kolom, jarak, nilai_default) OVER (PARTITION BY ... ORDER BY ...)
```

- `jarak` opsional, bawaan 1. `LAG(amount, 2)` mengambil dua baris sebelumnya.
- `nilai_default` opsional, dipakai jika tidak ada baris di jarak itu. Tanpa default, hasilnya NULL.

### 7.2 Selisih dengan pesanan sebelumnya

```sql
SELECT id, order_date, amount,
       LAG(amount)  OVER (ORDER BY order_date, id) AS sebelumnya,
       LEAD(amount) OVER (ORDER BY order_date, id) AS sesudahnya,
       amount - LAG(amount) OVER (ORDER BY order_date, id) AS selisih
FROM orders
ORDER BY order_date, id;
```

| id | order_date | amount | sebelumnya | sesudahnya | selisih |
| --- | --- | --- | --- | --- | --- |
| 101 | 2025-01-05 | 500 | NULL | 300 | NULL |
| 102 | 2025-01-20 | 300 | 500 | 700 | -200 |
| 103 | 2025-02-02 | 700 | 300 | 400 | 400 |
| 104 | 2025-02-10 | 400 | 700 | 200 | -300 |
| 105 | 2025-03-01 | 200 | 400 | 100 | -200 |
| 106 | 2025-03-05 | 100 | 200 | NULL | -100 |

Pesanan pertama tidak punya "sebelumnya", sehingga selisihnya NULL. Jika ingin 0: `LAG(amount, 1, 0)`. Tetapi pikirkan maknanya: selisih "500 dari 0" mungkin menyesatkan; NULL justru jujur bahwa tidak ada pembanding.

### 7.3 Jarak waktu antar kejadian

**Permintaan:** berapa hari sejak pesanan sebelumnya?

```sql
SELECT id, order_date,
       order_date - LAG(order_date) OVER (ORDER BY order_date, id) AS hari_sejak_sebelumnya
FROM orders
ORDER BY order_date, id;
```

| id | order_date | hari_sejak_sebelumnya |
| --- | --- | --- |
| 101 | 2025-01-05 | NULL |
| 102 | 2025-01-20 | 15 |
| 103 | 2025-02-02 | 13 |
| 104 | 2025-02-10 | 8 |
| 105 | 2025-03-01 | 19 |
| 106 | 2025-03-05 | 4 |

**Per kelompok:** jarak antar pesanan **milik karyawan yang sama**.

```sql
SELECT employee_id, id, order_date,
       order_date - LAG(order_date) OVER (PARTITION BY employee_id ORDER BY order_date) AS jeda_hari
FROM orders
ORDER BY employee_id, order_date;
-- Karyawan 1: 101 NULL, 102 15, 105 40. Karyawan lain: NULL (hanya satu pesanan)
```

Dengan PARTITION BY, LAG tidak "menyeberang" ke karyawan lain. Tanpa PARTITION BY, pesanan pertama Ayu akan dibandingkan dengan pesanan terakhir Andi, yang tidak bermakna.

Pola ini dipakai untuk analisis churn ("pelanggan yang jeda pembeliannya lebih dari 60 hari"), retensi, dan mendeteksi aktivitas mencurigakan ("dua transaksi dalam 1 menit").

### 7.4 Pertumbuhan dari bulan ke bulan

Ini permintaan analitik yang sangat sering muncul: **month-over-month growth**.

```sql
WITH bulanan AS (
  SELECT DATE_TRUNC('month', order_date)::date AS bulan,
         SUM(amount) AS total
  FROM orders
  GROUP BY 1
)
SELECT bulan,
       total,
       LAG(total) OVER (ORDER BY bulan) AS bulan_lalu,
       total - LAG(total) OVER (ORDER BY bulan) AS selisih,
       ROUND((total - LAG(total) OVER (ORDER BY bulan)) * 100.0
             / NULLIF(LAG(total) OVER (ORDER BY bulan), 0), 2) AS pertumbuhan_persen
FROM bulanan
ORDER BY bulan;
```

| bulan | total | bulan_lalu | selisih | pertumbuhan_persen |
| --- | --- | --- | --- | --- |
| 2025-01-01 | 800 | NULL | NULL | NULL |
| 2025-02-01 | 1100 | 800 | 300 | 37.50 |
| 2025-03-01 | 300 | 1100 | -800 | -72.73 |

Rumus pertumbuhan: (sekarang - sebelumnya) ÷ sebelumnya × 100. `NULLIF(..., 0)` mencegah error bila bulan lalu bernilai 0 ([Section 6](/learn/sql/case-functions), Bab 2.2).

⚠️ **Bulan yang hilang.** LAG mengambil **baris** sebelumnya, bukan **bulan** sebelumnya. Kalau tidak ada penjualan di bulan April, baris Mei akan dibandingkan dengan Maret, dan "pertumbuhan bulanan" sebenarnya adalah pertumbuhan dua bulan. Di data nyata, buat dulu daftar semua bulan (misalnya dengan `generate_series`, [Section 5](/learn/sql/subquery-cte)) lalu LEFT JOIN, agar bulan kosong muncul sebagai 0.

> 📌 **Wajib ingat (Bab 7)**
> ```sql
> LAG(x)  OVER (ORDER BY tgl)                          -- nilai baris sebelumnya
> LEAD(x) OVER (ORDER BY tgl)                          -- nilai baris sesudahnya
> x - LAG(x) OVER (ORDER BY tgl)                       -- selisih
> tgl - LAG(tgl) OVER (PARTITION BY k ORDER BY tgl)    -- jeda per kelompok
> (x - LAG(x) OVER w) * 100.0 / NULLIF(LAG(x) OVER w, 0)   -- pertumbuhan %
> ```
> - Baris pertama: LAG = **NULL**; baris terakhir: LEAD = **NULL**. Default: `LAG(x, 1, 0)`.
> - **PARTITION BY** agar tidak membandingkan antar kelompok.
> - LAG = baris sebelumnya, **bukan periode sebelumnya**: waspadai periode yang hilang.

## Bab 8: Merapikan dan menggabungkan

### 8.1 Named window (WINDOW)

Kalau beberapa window function memakai OVER yang sama, menulis ulang isinya membuat query panjang dan rawan salah ketik. Klausa `WINDOW` memberi nama pada definisi jendela:

```sql
SELECT name, dept_id, salary,
       ROW_NUMBER() OVER w AS row_num,
       RANK()       OVER w AS rnk,
       DENSE_RANK() OVER w AS dense_rnk
FROM employees
WINDOW w AS (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST)
ORDER BY dept_id, rnk;
```

`WINDOW` ditulis setelah WHERE/GROUP BY/HAVING dan sebelum ORDER BY. Fitur ini ada di PostgreSQL dan MySQL 8; SQL Server menambahkannya pada versi 2022.

### 8.2 Satu query, banyak pertanyaan

Window function bisa digabung bebas dalam satu SELECT. Contoh laporan karyawan lengkap:

```sql
SELECT name,
       dept_id,
       salary,
       RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST)   AS peringkat_dept,
       ROUND(AVG(salary) OVER (PARTITION BY dept_id), 2)                     AS rata_dept,
       ROUND(salary * 100.0 / SUM(salary) OVER (), 2)                       AS persen_perusahaan
FROM employees
WHERE dept_id IS NOT NULL
ORDER BY dept_id, peringkat_dept;
```

| name | dept_id | salary | peringkat_dept | rata_dept | persen_perusahaan |
| --- | --- | --- | --- | --- | --- |
| Ayu | 1 | 7500 | 1 | 7000.00 | 17.24 |
| Dewi | 1 | 7500 | 1 | 7000.00 | 17.24 |
| Andi | 1 | 6000 | 3 | 7000.00 | 13.79 |
| Budi | 2 | 9000 | 1 | 8750.00 | 20.69 |
| Agus | 2 | 8500 | 2 | 8750.00 | 19.54 |
| Fajar | 2 | NULL | 3 | 8750.00 | NULL |
| Citra | 3 | 5000 | 1 | 5000.00 | 11.49 |

Perhatikan `persen_perusahaan`: WHERE membuang Eko **sebelum** window dihitung, sehingga total yang dipakai adalah 43500 (48000 dikurangi gaji Eko 4500), bukan 48000. Contoh nyata dari Bab 1.5: **window hanya melihat baris yang lolos WHERE**. Jika persentase harus terhadap seluruh perusahaan termasuk Eko, hitung window di CTE tanpa WHERE, lalu saring di query luar.

🔍 **Di balik layar: satu urutan berarti satu kali mengurutkan**
Setiap `OVER (...)` dengan PARTITION BY atau ORDER BY yang berbeda butuh urutan yang berbeda. Jalankan `EXPLAIN` pada query yang memakai `RANK() OVER (ORDER BY salary DESC)` sekaligus `ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC)`:

```
WindowAgg
  ->  Sort
        Sort Key: salary DESC
        ->  WindowAgg
              ->  Sort
                    Sort Key: dept_id, salary DESC
```

Dua window, dua kali mengurutkan. Kalau beberapa window memakai `OVER` yang sama, PostgreSQL cukup mengurutkan sekali. Named window (Bab 8.1) tidak hanya membuat query lebih rapi, tapi juga membantumu melihat window mana yang sebenarnya sama.

### 8.3 Bonus: urutan berturut-turut (gaps and islands)

Permintaan tingkat lanjut yang kadang muncul: "pelanggan yang aktif 3 hari berturut-turut", "rentang hari tanpa gangguan". Polanya memakai trik: **tanggal dikurangi nomor urut** menghasilkan nilai yang sama untuk tanggal-tanggal yang berurutan.

```sql
WITH hari AS (
  SELECT DISTINCT customer_id, order_date::date AS tgl
  FROM transaksi
),
kelompok AS (
  SELECT customer_id, tgl,
         tgl - (ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY tgl))::int AS grp
  FROM hari
)
SELECT customer_id, MIN(tgl) AS mulai, MAX(tgl) AS selesai, COUNT(*) AS jumlah_hari
FROM kelompok
GROUP BY customer_id, grp
HAVING COUNT(*) >= 3;
```

Contoh: tanggal 1, 2, 3, 5 Maret dengan nomor urut 1, 2, 3, 4 → dikurangi menghasilkan 28 Feb, 28 Feb, 28 Feb, 1 Mar. Tiga tanggal pertama punya `grp` sama (satu "pulau"), tanggal 5 Maret pulau baru. Tabel `transaksi` di sini hanya ilustrasi; cukup pahami polanya.

## Bab 9: Strategi menulis window function

### 9.1 Empat pertanyaan untuk menyusun OVER

| No | Pertanyaan | Hasilnya |
| --- | --- | --- |
| 1 | Apakah setiap baris asli harus tetap muncul? | ya → window function; tidak → GROUP BY |
| 2 | Dihitung bersama baris mana? ("per departemen", "untuk setiap pelanggan") | `PARTITION BY` |
| 3 | Apakah urutan penting? (peringkat, berjalan, sebelumnya/sesudahnya) | `ORDER BY` di OVER, dengan tie-breaker |
| 4 | Hanya sebagian baris di partisi? (3 terakhir, seluruh partisi untuk LAST_VALUE) | frame `ROWS BETWEEN` |

Lalu satu pertanyaan tambahan: **perlu menyaring hasil window?** Jika ya, bungkus dengan CTE.

### 9.2 Kamus kata permintaan ke window function

| Kata di permintaan | Alat |
| --- | --- |
| "beri peringkat", "urutan ke-berapa" | `RANK` / `DENSE_RANK` / `ROW_NUMBER` |
| "N teratas di setiap ...", "top N per ..." | peringkat + `PARTITION BY` di CTE, `WHERE rk <= N` |
| "tertinggi ke-N" | `DENSE_RANK() ... WHERE rk = N` |
| "terbaru/pertama untuk setiap ...", "hapus duplikat, simpan satu" | `ROW_NUMBER() ... WHERE rn = 1` |
| "dibanding rata-rata kelompoknya", "di samping total kelompok" | `AVG/SUM(...) OVER (PARTITION BY ...)` |
| "kontribusi", "persentase dari total" | `x * 100.0 / SUM(x) OVER (...)` |
| "persentase setiap kelompok dari total" | `COUNT(*) * 100.0 / SUM(COUNT(*)) OVER ()` |
| "kumulatif", "running total", "saldo berjalan" | `SUM(...) OVER (ORDER BY ...)` |
| "rata-rata N hari/periode terakhir", "moving average" | `AVG(...) OVER (ORDER BY ... ROWS BETWEEN N-1 PRECEDING AND CURRENT ROW)` |
| "dibanding sebelumnya", "selisih dari kemarin/bulan lalu" | `LAG` |
| "pertumbuhan", "growth", "MoM" | `(x - LAG(x)) * 100.0 / NULLIF(LAG(x), 0)` |
| "jeda", "berapa hari sejak terakhir" | `tgl - LAG(tgl) OVER (PARTITION BY ... ORDER BY tgl)` |
| "bagi menjadi 4/10 kelompok", "kuartil", "desil" | `NTILE(n)` |
| "berturut-turut" | gaps and islands |

## Bab 10: Ringkasan satu halaman

### Kerangka

```sql
fungsi() OVER (
  PARTITION BY kelompok
  ORDER BY urutan, kolom_unik
  ROWS BETWEEN awal AND akhir
)
```

### Pola wajib

```sql
-- 1. Peringkat per kelompok
DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST)

-- 2. Top N per kelompok
WITH r AS (SELECT *, ROW_NUMBER() OVER (PARTITION BY k ORDER BY x DESC) AS rn FROM t)
SELECT * FROM r WHERE rn <= N;

-- 3. Nilai kelompok di setiap baris
AVG(salary) OVER (PARTITION BY dept_id)

-- 4. Persen terhadap total
salary * 100.0 / SUM(salary) OVER ()
COUNT(*) * 100.0 / SUM(COUNT(*)) OVER ()          -- bersama GROUP BY

-- 5. Running total
SUM(amount) OVER (ORDER BY order_date, id)

-- 6. Moving average
AVG(amount) OVER (ORDER BY order_date, id ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)

-- 7. Dibanding sebelumnya
amount - LAG(amount) OVER (ORDER BY order_date, id)

-- 8. Satu baris terbaru per kelompok
ROW_NUMBER() OVER (PARTITION BY k ORDER BY tgl DESC) = 1   -- disaring di CTE
```

### Peringkat dengan nilai kembar (7500, 7500, 6000)

| ROW_NUMBER | RANK | DENSE_RANK |
| --- | --- | --- |
| 1, 2, 3 | 1, 1, 3 | 1, 1, 2 |

### Dua belas aturan emas Section 7

1. Window function **tidak mengurangi baris**; GROUP BY mengurangi.
2. **PARTITION BY membagi, GROUP BY meringkas.** NULL membentuk satu partisi.
3. Window dihitung **setelah WHERE/GROUP BY/HAVING**, sebelum ORDER BY/LIMIT.
4. **Tidak boleh di WHERE/HAVING**: hitung di CTE, saring di luar.
5. WHERE menyaring **sebelum** window: window hanya melihat baris yang lolos.
6. Tepat N → **ROW_NUMBER**; kembar ikut dengan loncatan → **RANK**; N tingkat nilai → **DENSE_RANK**.
7. ROW_NUMBER butuh **tie-breaker unik** agar konsisten.
8. PostgreSQL DESC menaruh NULL di atas: **NULLS LAST** di peringkat.
9. Agregat **tanpa ORDER BY** di OVER = seluruh partisi; **dengan ORDER BY** = berjalan.
10. Frame bawaan = **RANGE sampai peer terakhir**: nilai kembar masuk bersamaan. Pakai ORDER BY unik atau `ROWS`.
11. **LAST_VALUE butuh frame sampai UNBOUNDED FOLLOWING.**
12. LAG/LEAD: NULL di ujung; **PARTITION BY** agar tidak lintas kelompok; LAG = baris sebelumnya, bukan periode sebelumnya.

### Perbandingan antar database

| Kebutuhan | PostgreSQL | MySQL | SQL Server |
| --- | --- | --- | --- |
| Window function | ya | ya (8.0+) | ya (2012+ lengkap) |
| `ROW_NUMBER`, `RANK`, `DENSE_RANK`, `NTILE` | ya | ya | ya |
| `LAG`, `LEAD`, `FIRST_VALUE`, `LAST_VALUE` | ya | ya | ya |
| Frame `ROWS` / `RANGE` | ya | ya | ya (`RANGE` terbatas) |
| `NULLS LAST` di ORDER BY | ya | tidak | tidak |
| Named `WINDOW` | ya | ya | 2022+ |
| `FILTER (WHERE ...)` pada agregat window | ya | tidak | tidak |

Di MySQL dan SQL Server, ganti `NULLS LAST` dengan menyaring NULL di WHERE, atau menambah kunci urutan `CASE WHEN salary IS NULL THEN 1 ELSE 0 END` sebelum kolom utama.

## Bab 11: Latihan ketelitian

Window function menghasilkan angka di **setiap baris**, dan itu membuatnya terlihat sangat meyakinkan. Peringkat 1, 2, 3 tersusun rapi. Persentase pertumbuhan muncul di setiap bulan. Padahal peringkat bisa disusun dengan NULL di posisi teratas, dan pertumbuhan bisa dihitung dari bulan yang datanya belum lengkap. Latihan ini melatihmu meragukan angka yang terlalu rapi.

Untuk setiap tugas, lakukan tiga hal:

1. Tulis query-nya dan jalankan di Supabase.
2. Periksa hasilnya dengan lima pertanyaan ketelitian, lalu catat keanehan yang kamu temukan.
3. Tulis satu pertanyaan atau catatan untuk peminta.

**Lima pertanyaan ketelitian:** ada NULL? ada nilai kembar? permintaannya bisa dibaca dua cara? ada yang seharusnya muncul tapi tidak muncul? jumlah barisnya masuk akal?

Untuk Section 7, tambahkan dua pertanyaan:

- **Di mana NULL berada dalam urutanku?** Setiap `ORDER BY` di dalam `OVER` menentukan posisi NULL. Tulis `NULLS LAST` atau `NULLS FIRST` dengan sengaja.
- **Apakah kelompok dan periode yang kubandingkan setara?** Satu orang tidak bisa dibandingkan dengan rata-rata kelompoknya sendiri, dan bulan yang baru berjalan lima hari tidak bisa dibandingkan dengan bulan penuh.

### 11.1 Permintaan kerja

**Tugas 1. Pesan dari Pak Dodi (Keuangan)**
> "Tolong buatkan peringkat gaji seluruh karyawan, dari yang tertinggi."

**Tugas 2. Pesan dari Bu Rina (HR)**
> "Siapa dua karyawan dengan gaji tertinggi di setiap departemen? Mau kami undang ke rapat kompensasi."

**Tugas 3. Pesan dari Mas Yoga (tim operasional)**
> "Saya butuh pesanan terakhir dari setiap karyawan."

**Tugas 4. Pesan dari Pak Dodi**
> "Berapa persen kontribusi gaji setiap karyawan terhadap total gaji departemennya?"

**Tugas 5. Pesan dari Pak Dodi**
> "Tampilkan total penjualan per bulan dan total kumulatifnya."

**Tugas 6. Pesan lanjutan dari Pak Dodi**
> "Sekalian, pertumbuhan penjualan bulan ke bulan dalam persen. Saya mau lapor ke direksi."

**Tugas 7. Pesan dari Mbak Sinta (tim penjualan)**
> "Berapa hari jarak antarpesanan untuk setiap karyawan?"

**Tugas 8. Pesan dari Mbak Sinta**
> "Buatkan rata-rata bergerak tiga pesanan, diurutkan dari pesanan paling awal."

**Tugas 9. Pesan dari Pak Dodi**
> "Untuk setiap karyawan, tampilkan juga nama orang bergaji tertinggi dan terendah di departemennya."

**Tugas 10. Pesan dari Bu Rina**
> "Tandai karyawan yang gajinya di atas rata-rata departemennya sendiri."

### 11.2 Periksa query rekanmu

**Tugas 11.** Query ini error. Kenapa?

```sql
SELECT name, salary
FROM employees
WHERE ROW_NUMBER() OVER (ORDER BY salary DESC) <= 3;
```

**Tugas 12.** Rekanmu membuat total berjalan gaji. Ayu dan Dewi mendapat angka yang sama, 30.500, padahal mereka dua orang berbeda. Kenapa?

```sql
SELECT name, salary, SUM(salary) OVER (ORDER BY salary) AS total_berjalan
FROM employees
WHERE salary IS NOT NULL;
```

**Tugas 13.** Rekanmu ingin "karyawan dengan **dua tingkat** gaji tertinggi di setiap departemen", tapi Andi tidak muncul. Kenapa?

```sql
WITH r AS (
  SELECT name, dept_id, salary,
         ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST) AS rn
  FROM employees
)
SELECT * FROM r WHERE rn <= 2;
```

**Tugas 14.** Rekanmu ingin nama karyawan bergaji terendah di departemen IT. Setiap baris malah menampilkan namanya sendiri. Kenapa?

```sql
SELECT name, salary,
       LAST_VALUE(name) OVER (PARTITION BY dept_id ORDER BY salary DESC) AS terendah
FROM employees
WHERE dept_id = 2;
```

### 11.3 Pembahasan

**Tugas 1**

```sql
SELECT name, salary,
       RANK() OVER (ORDER BY salary DESC NULLS LAST) AS peringkat
FROM employees
ORDER BY peringkat, name;
```

| name | salary | peringkat |
| --- | --- | --- |
| Budi | 9000 | 1 |
| Agus | 8500 | 2 |
| Ayu | 7500 | 3 |
| Dewi | 7500 | 3 |
| Andi | 6000 | 5 |
| Citra | 5000 | 6 |
| Eko | 4500 | 7 |
| Fajar | NULL | 8 |

🔎 Ada tiga hal. Pertama, tanpa `NULLS LAST`, **Fajar menjadi peringkat 1**, karena PostgreSQL menaruh NULL di atas saat DESC. Kedua, **Fajar tetap mendapat peringkat 8**, seolah gajinya paling rendah. Lebih jujur untuk mengecualikannya (`WHERE salary IS NOT NULL`) atau memberinya label tersendiri. Ketiga, Ayu dan Dewi sama-sama peringkat 3, lalu loncat ke 5. Itu sifat `RANK`. Kalau Pak Dodi ingin tanpa loncatan, pakai `DENSE_RANK`.

💬 "Pak, Ayu dan Dewi seri di peringkat 3. Fajar belum punya data gaji, jadi saya taruh di akhir dengan catatan, bukan sebagai peringkat terendah."

**Tugas 2**

```sql
WITH r AS (
  SELECT name, dept_id, salary,
         ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST, name) AS rn,
         DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST)       AS tingkat
  FROM employees
)
SELECT * FROM r
WHERE rn <= 2
ORDER BY dept_id, rn;
```

| name | dept_id | salary | rn | tingkat |
| --- | --- | --- | --- | --- |
| Ayu | 1 | 7500 | 1 | 1 |
| Dewi | 1 | 7500 | 2 | 1 |
| Budi | 2 | 9000 | 1 | 1 |
| Agus | 2 | 8500 | 2 | 2 |
| Citra | 3 | 5000 | 1 | 1 |
| Eko | NULL | 4500 | 1 | 1 |

🔎 Ada tiga keanehan. Pertama, di Sales, **dua orang teratas sama-sama di tingkat gaji pertama**. Kalau maksud Bu Rina "dua tingkat gaji tertinggi", Andi (6.000) juga seharusnya ikut. Kedua, **Eko muncul sebagai "departemen NULL"**. PARTITION BY mengumpulkan semua NULL menjadi satu kelompok, sehingga Eko tampil seolah memimpin sebuah departemen. Ketiga, HR hanya punya satu orang, jadi hanya satu nama yang tampil. Kami menampilkan kolom `tingkat` supaya Bu Rina bisa melihat sendiri siapa yang seri.

💬 "Bu, di Sales posisi teratas seri antara Ayu dan Dewi. Kalau yang dimaksud dua tingkat gaji, Andi juga ikut. Eko belum punya departemen, jadi saya pisahkan."

**Tugas 3**

```sql
WITH r AS (
  SELECT o.*,
         ROW_NUMBER() OVER (PARTITION BY employee_id ORDER BY order_date DESC, id DESC) AS rn
  FROM orders o
)
SELECT id, employee_id, amount, order_date
FROM r
WHERE rn = 1
ORDER BY employee_id;
```

Hasilnya: pesanan 105 (karyawan 1), 103 (karyawan 3), 104 (karyawan 5), dan 106 (karyawan 9).

🔎 Ada tiga hal. Pertama, **karyawan 9 muncul**, padahal ia tidak terdaftar ([Section 4](/learn/sql/join)). Kalau laporan ini memakai nama karyawan dengan INNER JOIN, baris itu hilang tanpa suara. Kedua, **karyawan tanpa pesanan tidak muncul sama sekali**, karena kita mulai dari tabel `orders`. Ketiga, kami menambahkan `id DESC` sebagai penentu terakhir. Di data kita tidak ada dua pesanan dari orang yang sama di tanggal yang sama, tapi di data sungguhan itu sangat mungkin, dan tanpa penentu terakhir "pesanan terakhir" bisa berganti-ganti setiap kali query dijalankan.

💬 "Mas, satu pesanan terakhir tercatat atas karyawan nomor 9 yang tidak ada di data karyawan. Karyawan yang belum pernah menangani pesanan tidak muncul."

**Tugas 4**

```sql
SELECT name, dept_id, salary,
       ROUND(100.0 * salary / SUM(salary) OVER (PARTITION BY dept_id), 1) AS persen
FROM employees
ORDER BY dept_id, salary DESC NULLS LAST;
```

Hasilnya: Sales Ayu 35,7, Dewi 35,7, Andi 28,6; IT Budi 51,4, Agus 48,6, Fajar NULL; HR Citra 100; NULL Eko 100.

🔎 Ada tiga hal. Pertama, **total IT belum termasuk Fajar**, jadi Budi dan Agus terlihat menanggung 100% padahal belum. Kedua, **Citra dan Eko 100%**, karena masing-masing sendirian di kelompoknya. Angka 100% ini benar secara hitungan, tapi tidak bermakna. Ketiga, Eko lagi-lagi membentuk kelompok NULL.

💬 "Pak, persentase IT belum termasuk Fajar. HR dan Eko masing-masing 100% karena hanya satu orang di kelompoknya."

**Tugas 5**

```sql
WITH bulanan AS (
  SELECT DATE_TRUNC('month', order_date)::date AS bulan, SUM(amount) AS total
  FROM orders
  GROUP BY 1
)
SELECT bulan, total,
       SUM(total) OVER (ORDER BY bulan) AS kumulatif
FROM bulanan
ORDER BY bulan;
```

| bulan | total | kumulatif |
| --- | --- | --- |
| 2025-01-01 | 800 | 800 |
| 2025-02-01 | 1100 | 1900 |
| 2025-03-01 | 300 | 2200 |

🔎 Kumulatif akhir 2.200, termasuk pesanan 106 dari karyawan yang tidak terdaftar. Kalau ada bulan tanpa penjualan, bulan itu tidak muncul, dan kumulatifnya akan "melompat" tanpa terlihat. Di data ini ketiga bulan lengkap.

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
             / NULLIF(LAG(total) OVER (ORDER BY bulan), 0), 1) AS pertumbuhan_persen
FROM bulanan
ORDER BY bulan;
```

| bulan | total | bulan_lalu | pertumbuhan_persen |
| --- | --- | --- | --- |
| 2025-01-01 | 800 | NULL | NULL |
| 2025-02-01 | 1100 | 800 | 37.5 |
| 2025-03-01 | 300 | 1100 | -72.7 |

🔎 **Penurunan 72,7% di bulan Maret hampir pasti menyesatkan.** Cek tanggal pesanan terakhir: `SELECT MAX(order_date) FROM orders;` menghasilkan 5 Maret 2025. Data Maret baru berisi lima hari pertama, sementara Februari berisi satu bulan penuh. Membandingkan keduanya seperti membandingkan gaji seminggu dengan gaji sebulan. Laporan seperti ini, kalau langsung dibawa ke direksi, bisa memicu kepanikan yang tidak perlu.

💬 "Pak, data Maret baru sampai tanggal 5, jadi penurunan 72,7% belum bisa dibandingkan dengan Februari. Saya sarankan bandingkan bulan penuh saja, atau bandingkan 5 hari pertama setiap bulan."

**Tugas 7**

```sql
SELECT employee_id, id, order_date,
       order_date - LAG(order_date) OVER (PARTITION BY employee_id ORDER BY order_date) AS jarak_hari
FROM orders
ORDER BY employee_id, order_date;
```

Hasilnya: Andi 15 hari (101 ke 102) dan 40 hari (102 ke 105). Pesanan pertama setiap karyawan bernilai NULL. Karyawan 3, 5, dan 9 hanya punya satu pesanan.

🔎 Hanya Andi yang punya jarak antarpesanan. Dari tiga orang lain, tidak ada yang bisa dihitung. Kalau Mbak Sinta ingin "rata-rata jarak antarpesanan", angkanya hanya akan berasal dari dua jarak milik satu orang, dan itu terlalu sedikit untuk disimpulkan. NULL di pesanan pertama juga jangan diganti 0, karena 0 berarti "pesanan di hari yang sama".

💬 "Mbak, hanya Andi yang punya lebih dari satu pesanan, jadi data jaraknya baru dua angka. Belum cukup untuk dijadikan pola."

**Tugas 8**

```sql
SELECT id, order_date, amount,
       ROUND(AVG(amount) OVER (ORDER BY order_date, id
                               ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS rata_bergerak,
       COUNT(*) OVER (ORDER BY order_date, id
                      ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS dari_berapa_pesanan
FROM orders
ORDER BY order_date, id;
```

| id | amount | rata_bergerak | dari_berapa_pesanan |
| --- | --- | --- | --- |
| 101 | 500 | 500.00 | 1 |
| 102 | 300 | 400.00 | 2 |
| 103 | 700 | 500.00 | 3 |
| 104 | 400 | 466.67 | 3 |
| 105 | 200 | 433.33 | 3 |
| 106 | 100 | 233.33 | 3 |

🔎 **Dua baris pertama bukan rata-rata tiga pesanan.** Baris 101 hanya dari dirinya sendiri, baris 102 dari dua pesanan. Window function tidak memberi peringatan apa pun. Kolom `dari_berapa_pesanan` membuat hal ini terlihat. Kalau grafik hanya boleh memuat rata-rata tiga pesanan penuh, buang baris yang hitungannya kurang dari 3.

💬 "Mbak, dua titik pertama di grafik dihitung dari kurang dari tiga pesanan. Mau tetap ditampilkan atau dibuang?"

**Tugas 9**

```sql
SELECT name, dept_id, salary,
       FIRST_VALUE(name) OVER w AS tertinggi,
       LAST_VALUE(name)  OVER w AS terendah
FROM employees
WINDOW w AS (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST
             ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING)
ORDER BY dept_id, salary DESC NULLS LAST;
```

🔎 Lihat departemen IT: **orang bergaji terendah tercatat Fajar**, padahal gajinya tidak diketahui. `NULLS LAST` menaruhnya di urutan terakhir, dan `LAST_VALUE` mengambil siapa pun yang terakhir. Yang benar-benar bergaji terendah di IT adalah Agus. Di Sales, Ayu tercatat tertinggi, padahal Dewi juga bergaji sama. `FIRST_VALUE` memilih salah satu tanpa alasan. Perbaikan untuk IT: susun window hanya dari karyawan yang gajinya tercatat, atau cari nama orang yang gajinya sama dengan `MIN(salary) OVER (PARTITION BY dept_id)`.

💬 "Pak, di Sales ada dua orang dengan gaji tertinggi yang sama. Di IT, gaji terendah yang tercatat milik Agus, karena gaji Fajar belum ada."

**Tugas 10**

```sql
SELECT name, dept_id, salary,
       ROUND(AVG(salary) OVER (PARTITION BY dept_id), 2) AS rata_departemen,
       salary > AVG(salary) OVER (PARTITION BY dept_id)  AS di_atas_rata_rata
FROM employees
ORDER BY dept_id, salary DESC NULLS LAST;
```

Yang bernilai `true`: Ayu dan Dewi (Sales, rata-rata 7.000) dan Budi (IT, rata-rata 8.750).

🔎 Ada tiga hal. Pertama, **Citra dan Eko tidak akan pernah di atas rata-rata**, karena mereka sendirian di kelompoknya, sehingga rata-ratanya adalah gaji mereka sendiri. Kedua, **rata-rata IT dihitung dari 2 orang**, tanpa Fajar. Ketiga, Fajar mendapat nilai kosong, bukan `false`. Itu benar: tidak diketahui berbeda dengan "tidak di atas".

💬 "Bu, untuk HR dan karyawan tanpa departemen, perbandingan ini tidak bermakna karena hanya ada satu orang. Rata-rata IT belum termasuk Fajar."

**Tugas 11**

Error *window functions are not allowed in WHERE*. Window function dihitung **setelah** WHERE, GROUP BY, dan HAVING, jadi saat WHERE bekerja, nomor urutnya belum ada. Bungkus dengan CTE, lalu saring di luar:

```sql
WITH r AS (
  SELECT name, salary, ROW_NUMBER() OVER (ORDER BY salary DESC NULLS LAST) AS rn
  FROM employees
)
SELECT name, salary FROM r WHERE rn <= 3;
```

**Tugas 12**

Frame bawaan saat ada `ORDER BY` di dalam `OVER` adalah `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`. Dengan RANGE, baris yang nilainya sama dianggap satu kesatuan, sehingga Ayu dan Dewi (sama-sama 7.500) masuk frame bersamaan dan mendapat total yang sama. Untuk total berjalan per baris, pakai kolom unik sebagai penentu terakhir dan frame ROWS:

```sql
SUM(salary) OVER (ORDER BY salary, id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)
```

**Tugas 13**

`ROW_NUMBER` memberi nomor unik. Di Sales, Ayu dan Dewi mengambil nomor 1 dan 2, dan Andi mendapat 3. Permintaannya "dua **tingkat** gaji", jadi pakai `DENSE_RANK()`, yang memberi Ayu dan Dewi tingkat 1 dan Andi tingkat 2. Satu hal lagi: di IT, `DENSE_RANK` dengan `NULLS LAST` memberi Fajar tingkat 3. Untuk dua tingkat ia tidak lolos, tapi untuk tiga tingkat ia akan lolos tanpa punya data gaji. Saring `salary IS NOT NULL` terlebih dulu.

**Tugas 14**

Frame bawaan berakhir di **baris saat ini**, jadi "nilai terakhir dalam frame" adalah baris itu sendiri. Perluas frame sampai akhir partisi: `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`. Tapi ingat juga keanehan di Tugas 9: dengan urutan `DESC` tanpa `NULLS LAST`, Fajar ada di urutan pertama. Dengan frame diperluas dan `NULLS LAST`, Fajar ada di urutan terakhir, dan menjadi "terendah". Gaji kosong harus disingkirkan dulu.

### 11.4 Menilai dirimu sendiri

| Yang dihitung | Cara menghitung |
| --- | --- |
| **Query benar** | Berapa tugas yang query-nya menghasilkan data yang tepat (dari 14) |
| **Keanehan ditemukan sendiri** | Berapa keanehan di Tugas 1-10 yang kamu catat **sebelum** membaca pembahasan |

Perhatian khusus untuk Tugas 2, 6, 8, dan 9. Keempatnya menghasilkan angka di setiap baris yang tampak sah, padahal ada yang seri, ada periode yang tidak setara, ada rata-rata yang kurang anggota, dan ada NULL yang diperlakukan sebagai nilai terendah.

| Hasil | Langkah berikutnya |
| --- | --- |
| Query hampir semua benar, keanehan banyak ditemukan | Siap lanjut ke [Section 8](/learn/sql/modifying-data) |
| Query benar, keanehan sedikit ditemukan | Ulangi latihan besok, dan tulis `NULLS LAST` atau `NULLS FIRST` dengan sengaja di setiap `OVER` |
| Query banyak yang salah | Baca ulang Bab 2, 3, dan 6, lalu coba lagi |

## Bab 12: Jelaskan dengan kata-katamu

Bayangkan rekan baru di timmu bertanya hal-hal berikut. Jawab dengan suara, satu sampai tiga kalimat, tanpa melihat catatan. Setelah itu, bandingkan dengan contoh jawaban.

| Pertanyaan rekan baru | Contoh jawaban |
| --- | --- |
| "Window function itu apa?" | Fungsi yang menghitung nilai dari sekumpulan baris yang berhubungan dengan baris saat ini, tanpa menggabungkan baris. Setiap baris tetap muncul dengan hasil hitungannya. |
| "Bedanya sama GROUP BY?" | GROUP BY meringkas banyak baris menjadi satu per kelompok. Window function mempertahankan semua baris dan menempelkan hasil kelompok ke setiap baris. |
| "PARTITION BY buat apa?" | Membagi baris menjadi kelompok untuk perhitungan window, mirip GROUP BY tapi tanpa meringkas. |
| "ROW_NUMBER, RANK, DENSE_RANK bedanya apa?" | Untuk nilai kembar 7500, 7500, 6000: ROW_NUMBER memberi 1, 2, 3; RANK memberi 1, 1, 3; DENSE_RANK memberi 1, 1, 2. |
| "Gimana ambil N teratas per kelompok?" | Beri peringkat dengan PARTITION BY di dalam CTE, lalu saring peringkatnya di query luar. Pilih fungsi peringkat sesuai cara menangani nilai kembar. |
| "Kenapa window nggak bisa di WHERE?" | Karena dihitung setelah WHERE, GROUP BY, dan HAVING. Untuk menyaringnya, bungkus dengan CTE atau subquery. |
| "Total berjalan gimana?" | `SUM(nilai) OVER (ORDER BY tanggal)`, sebaiknya dengan kolom unik di ORDER BY dan frame ROWS supaya nilai kembar tidak tergabung. |
| "Frame itu apa? ROWS sama RANGE bedanya?" | Frame menentukan baris mana yang ikut dihitung. ROWS berdasarkan posisi baris; RANGE berdasarkan nilai, sehingga baris dengan nilai sama masuk bersamaan. |
| "Kenapa LAST_VALUE hasilnya aneh?" | Frame bawaan berakhir di baris saat ini, sehingga baris terakhir frame adalah baris itu sendiri. Perluas frame sampai UNBOUNDED FOLLOWING. |
| "LAG sama LEAD buat apa?" | Mengambil nilai dari baris sebelumnya (LAG) atau sesudahnya (LEAD). Dipakai untuk selisih, pertumbuhan, dan jarak waktu. |
| "Pertumbuhan bulan ke bulan gimana?" | Ringkas per bulan, lalu `(total - LAG(total))` dibagi `NULLIF(LAG(total), 0)` dikali 100. Pastikan tidak ada bulan yang hilang dan bulan terakhir sudah lengkap. |
| "Gimana hapus duplikat tapi sisakan satu?" | `ROW_NUMBER() OVER (PARTITION BY kolom kunci ORDER BY kriteria)`, simpan yang bernomor 1, hapus sisanya. |
| "Persentase tiap kelompok terhadap total dalam satu query?" | GROUP BY untuk angka per kelompok, lalu `COUNT(*) * 100.0 / SUM(COUNT(*)) OVER ()`. |

## Penutup

Dengan Section 7, kamu sudah menguasai seluruh "bahasa membaca data" di SQL: memilih, menyaring, meringkas, menggabungkan, bertingkat, mengolah, dan kini menganalisis antarbaris. Kemampuan menulis top N per kelompok dan pertumbuhan bulanan dengan lancar adalah tanda yang sangat jelas bahwa kamu sudah melewati level dasar.

**Checklist sebelum lanjut.** Pastikan kamu bisa melakukan semua ini **tanpa melihat catatan**:

- [ ] Menjelaskan beda window function dan GROUP BY dengan satu kalimat.
- [ ] Menuliskan tiga bagian OVER dan fungsi masing-masing.
- [ ] Menulis ROW_NUMBER, RANK, DENSE_RANK dan hasilnya untuk nilai kembar.
- [ ] Menulis top N per kelompok dengan CTE, dan memilih fungsi peringkat yang tepat.
- [ ] Menulis gaji tertinggi ke-N dengan DENSE_RANK.
- [ ] Menampilkan rata-rata kelompok dan persentase terhadap total di setiap baris.
- [ ] Menulis `SUM(COUNT(*)) OVER ()` bersama GROUP BY.
- [ ] Menulis running total dan moving average.
- [ ] Menjelaskan jebakan frame bawaan (RANGE) dan LAST_VALUE.
- [ ] Menulis selisih dan pertumbuhan dengan LAG.
- [ ] Menulis `NULLS LAST` atau `NULLS FIRST` dengan sengaja, dan memeriksa apakah periode yang dibandingkan setara.

**Rutinitas harian (15-20 menit):** tulis ulang delapan pola wajib di Bab 10 dari ingatan, lalu kerjakan ulang Tugas 2, 6, 9, dan 13 tanpa melihat pembahasan.

**Berikutnya, [Section 8](/learn/sql/modifying-data): mengubah data dan transaksi.** Sampai sekarang semua query-mu hanya **membaca**. Di [Section 8](/learn/sql/modifying-data) kamu akan menulis: INSERT, UPDATE, DELETE, membuat dan mengubah tabel, constraint, transaksi dengan BEGIN, COMMIT, ROLLBACK, serta upsert. Dengan pengalamanmu melakukan migrasi dan rollback di Supabase, section ini akan terasa paling dekat dengan pekerjaanmu sehari-hari, dan juga paling penting untuk keamanan data: satu UPDATE tanpa WHERE bisa mengubah seluruh tabel. Kamu juga akan memakai ROW_NUMBER dari section ini untuk menghapus data duplikat dengan aman.

### Catatan sumber

Definisi window function di halaman ini (perhitungan atas baris-baris yang berhubungan dengan baris saat ini tanpa meringkas, agregat biasa menjadi window bila diikuti OVER, definisi row_number, rank, dense_rank, percent_rank, cume_dist, ntile, lag, lead, first_value, last_value, nth_value, frame bawaan dari awal partisi sampai peer terakhir saat ada ORDER BY, peringatan bahwa last_value dan nth_value tidak berguna dengan frame bawaan, perilaku "running sum" pada agregat dengan ORDER BY, dan bahwa baris yang dibuang WHERE tidak terlihat oleh window function) merujuk pada dokumentasi PostgreSQL bab Window Functions dan tutorialnya (S12), dan posisi klausa WINDOW serta urutan pemrosesan merujuk pada manual SELECT (S10); keduanya tercantum di daftar sumber halaman [Cheat Sheet](/learn/sql/cheatsheet). Bahwa window function dihitung setelah JOIN, WHERE, GROUP BY, dan HAVING dan sebelum ORDER BY akhir juga merujuk pada S12 dan S22 di daftar yang sama. Hasil contoh dihitung dari data tabel contoh. Fakta berikut berasal dari pengetahuan umum dan belum diverifikasi ulang ke manual masing-masing di sesi ini: dukungan window function di MySQL 8.0 dan SQL Server, named WINDOW di SQL Server 2022, keterbatasan RANGE di SQL Server, dan ketiadaan NULLS LAST di MySQL dan SQL Server. Cek manual database yang kamu pakai bila ragu. Pembagian sisa baris pada NTILE dijalankan langsung di PostgreSQL 16.15: `NTILE(3)` atas 8 baris membentuk kelompok berisi 3, 3, dan 2 baris. Penjelasan "Di balik layar" (WindowAgg di atas Sort, `Run Condition` untuk ROW_NUMBER sejak PostgreSQL 15, dan dua kali pengurutan untuk dua window berbeda) diverifikasi langsung di PostgreSQL 16. Gaya penulisan mengikuti *Pedoman Gaya Penulisan Kursus SQL*.
