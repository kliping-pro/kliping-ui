---
title: "Subqueries & CTE"
description: "Scalar subquery, IN, EXISTS, correlated subquery, derived table, WITH, dan CTE rekursif."
---

Ada pertanyaan yang tidak bisa dijawab dalam satu langkah. Coba ini: "Siapa karyawan yang gajinya di atas rata-rata?" Untuk menjawabnya, kamu harus tahu dulu berapa rata-ratanya, baru membandingkan setiap orang dengan angka itu. Dua langkah, satu pertanyaan.

Section ini mengajarimu menulis pertanyaan bertingkat seperti itu: query di dalam query (**subquery**), dan cara menyusunnya menjadi langkah-langkah bernama yang rapi (**CTE**, lewat kata kunci `WITH`). Di akhir, kamu juga akan belajar membaca struktur organisasi yang bertingkat, seperti "siapa saja bawahan Tono sampai ke paling bawah?".

Di balik layar, kami akan menunjukkan sesuatu yang penting untuk kecepatan query-mu: ada subquery yang dihitung **sekali saja**, dan ada yang dihitung **ulang untuk setiap baris**. Kamu akan melihat perbedaannya langsung di `EXPLAIN`.

## Sebelum mulai

### Peta seri

Halaman ini adalah section 5 dari seri [Learn SQL](/learn/sql/). Daftar lengkapnya ada di halaman ringkasan seri.

### Yang akan kamu kuasai

Setelah section ini, kamu bisa:

1. Menulis subquery di WHERE, SELECT, dan FROM, dan tahu bentuk hasil yang cocok untuk masing-masing.
2. Memakai `IN`, `EXISTS`, dan `NOT EXISTS` dengan aman dari jebakan NULL.
3. Menulis correlated subquery untuk perbandingan per kelompok, seperti "di atas rata-rata kotanya sendiri".
4. Menyusun query panjang menjadi beberapa langkah CTE yang mudah dibaca dan diperiksa.
5. Menelusuri data bertingkat dengan CTE rekursif.
6. Memilih antara JOIN, subquery, dan CTE dengan alasan yang jelas.

### Cara belajar dengan halaman ini

Alurnya sama dengan section sebelumnya: kenapa penting, konsep, bentuk penulisan, contoh, 🔍 di balik layar, ⚠️ jebakan, dan 📌 wajib ingat. Section ini mulai menuntut cara berpikir bertahap. Kalau sebuah query terasa rumit, pecah dulu di kertas: langkah pertama menghitung apa, langkah kedua memakai hasilnya untuk apa.

**Waktu yang dibutuhkan:** 2-3 jam membaca dan mencoba, ditambah 60 menit latihan. Kami sarankan membaginya menjadi dua hari, dengan CTE rekursif di hari kedua.

**Bekal yang dibutuhkan:** WHERE, GROUP BY, HAVING, dan JOIN dari [Section 1](/learn/sql/select) sampai 4.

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

**Tabel `orders`** (dari [Section 4](/learn/sql/join))

| id | employee_id | amount | order_date |
| --- | --- | --- | --- |
| 101 | 1 | 500 | 2025-01-05 |
| 102 | 1 | 300 | 2025-01-20 |
| 103 | 3 | 700 | 2025-02-02 |
| 104 | 5 | 400 | 2025-02-10 |
| 105 | 1 | 200 | 2025-03-01 |
| 106 | 9 | 100 | 2025-03-05 |

**Tabel baru: `org`** (struktur organisasi)

Tabel ini sengaja kami pisahkan dari `employees` dan diberi nama-nama berbeda supaya tidak tercampur. Kolom `manager_id` menyimpan `id` atasan langsung.

| id | name | manager_id |
| --- | --- | --- |
| 1 | Rina | NULL |
| 2 | Sari | 1 |
| 3 | Tono | 1 |
| 4 | Umar | 2 |
| 5 | Vina | 2 |
| 6 | Wawan | 3 |
| 7 | Yudi | 6 |

Bentuk hierarkinya:

```
Rina (direktur, tanpa atasan)
├── Sari
│   ├── Umar
│   └── Vina
└── Tono
    └── Wawan
        └── Yudi
```

Perhatikan bahwa **Rina** punya `manager_id` NULL. Satu NULL kecil ini akan menjadi jebakan penting di latihan nanti.

### Angka yang sering dipakai di section ini

Supaya kamu bisa memeriksa hasil dengan cepat:

| Ukuran | Nilai |
| --- | --- |
| Rata-rata gaji perusahaan `AVG(salary)` | 6857,14 (48000 ÷ 7) |
| Gaji tertinggi | 9000 (Budi) |
| Gaji tertinggi kedua | 8500 (Agus) |
| Rata-rata gaji per kota | Bandung 8750, Jakarta 7000, Medan 4500, Surabaya 5000 |
| Rata-rata gaji per departemen | 1 (Sales) 7000, 2 (IT) 8750, 3 (HR) 5000, NULL 4500 |
| Gaji tertinggi per departemen | 1: 7500, 2: 9000, 3: 5000 |

### Siapkan tabel `org` di Supabase

Tabel `employees` dan `departments` dibuat di [Section 1](/learn/sql/select), Bab 5. Tabel `orders` dibuat di [Section 4](/learn/sql/join). Jalankan ini untuk tabel `org`:

```sql
CREATE TABLE org (
  id INT PRIMARY KEY,
  name TEXT NOT NULL,
  manager_id INT REFERENCES org(id)
);

INSERT INTO org (id, name, manager_id) VALUES
  (1, 'Rina',  NULL),
  (2, 'Sari',  1),
  (3, 'Tono',  1),
  (4, 'Umar',  2),
  (5, 'Vina',  2),
  (6, 'Wawan', 3),
  (7, 'Yudi',  6);
```

`REFERENCES org(id)` adalah foreign key yang menunjuk ke tabelnya sendiri. Inilah bentuk tabel hierarki yang paling umum di dunia kerja.

## Bab 1: Memahami subquery

### 1.1 Apa itu subquery?

**Konsep.** Subquery (atau inner query, nested query) adalah **query SELECT yang ditulis di dalam query lain**, selalu dibungkus **tanda kurung**. Database menjalankan subquery untuk mendapatkan hasil, lalu memakai hasil itu di query luar (outer query).

**Analogi bertanya ke resepsionis.** Kamu ingin bertemu "karyawan yang gajinya di atas rata-rata". Kamu tidak tahu rata-ratanya. Jadi kamu tanya dulu ke bagian HR: "berapa rata-rata gaji?" (subquery). HR menjawab "6857". Lalu kamu cari karyawan dengan gaji di atas 6857 (query luar). Subquery adalah pertanyaan kecil yang harus dijawab dulu sebelum pertanyaan besar bisa dijawab.

Tanpa subquery, kamu harus menjalankan dua query terpisah dan menyalin angkanya secara manual:

```sql
-- Langkah 1: cari rata-rata
SELECT AVG(salary) FROM employees;
-- 6857.14...

-- Langkah 2: salin angkanya secara manual
SELECT name, salary FROM employees WHERE salary > 6857.14;
```

Masalahnya, begitu ada karyawan baru, angka 6857.14 sudah salah. Dengan subquery, keduanya digabung dan selalu dihitung ulang:

```sql
SELECT name, salary
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees);
```

### 1.2 Tiga bentuk hasil subquery

Ini konsep kunci untuk tahu **di mana** subquery boleh ditaruh. Bentuk hasil subquery menentukan cara memakainya.

| Bentuk | Hasil | Contoh | Dipakai dengan |
| --- | --- | --- | --- |
| **Scalar** (skalar) | tepat **1 baris, 1 kolom** (satu nilai) | `(SELECT AVG(salary) FROM employees)` | `=`, `>`, `<`, di SELECT, di WHERE |
| **List** (daftar) | **1 kolom**, banyak baris | `(SELECT id FROM departments WHERE ...)` | `IN`, `NOT IN`, `ANY`, `ALL` |
| **Table** (tabel) | banyak kolom, banyak baris | `(SELECT city, COUNT(*) ... GROUP BY city)` | di `FROM`, sebagai tabel sementara |

Dan ada satu bentuk khusus yang hanya peduli **ada atau tidak ada baris**: subquery untuk `EXISTS`.

### 1.3 Di mana saja subquery bisa ditulis

| Lokasi | Bentuk | Kegunaan | Bagian |
| --- | --- | --- | --- |
| `WHERE kolom > (subquery)` | scalar | membandingkan dengan nilai hasil perhitungan | B |
| `WHERE kolom IN (subquery)` | list | memfilter dengan daftar dari tabel lain | C |
| `WHERE EXISTS (subquery)` | ada/tidak | mengecek keberadaan pasangan | D |
| `SELECT ..., (subquery) AS x` | scalar | menambah kolom hasil perhitungan | Bab 2.3, Bab 5.4 |
| `FROM (subquery) alias` | table | membuat tabel sementara | F |
| `HAVING agregat > (subquery)` | scalar | membandingkan kelompok dengan nilai keseluruhan | Bab 9.4 |

> 📌 **Wajib ingat (Bab 1)**
> - Subquery = **SELECT di dalam query lain**, selalu dalam **tanda kurung**.
> - Tiga bentuk: **scalar** (1 nilai), **list** (1 kolom), **table** (banyak kolom).
> - Scalar → `=`, `>`, `<`. List → `IN`. Table → `FROM`. Ada/tidak → `EXISTS`.

## Bab 2: Scalar subquery, satu nilai

### 2.1 Di WHERE: membandingkan dengan hasil perhitungan

**Permintaan:** karyawan yang gajinya di atas rata-rata perusahaan.

```sql
SELECT name, salary
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees)
ORDER BY salary DESC;
```

| name | salary |
| --- | --- |
| Budi | 9000 |
| Agus | 8500 |
| Ayu | 7500 |
| Dewi | 7500 |

**Cara database menjalankannya:**

1. Jalankan subquery: `SELECT AVG(salary) FROM employees` → 6857,14.
2. Query luar menjadi seperti `WHERE salary > 6857.14`.
3. Saring baris seperti biasa.

**Ingat dari [Section 3](/learn/sql/group-by):** kamu **tidak bisa** menulis `WHERE salary > AVG(salary)` karena fungsi agregat tidak boleh di WHERE. Scalar subquery adalah jalan keluarnya: perhitungan agregat dibungkus menjadi satu nilai yang siap dibandingkan.

🔍 **Di balik layar: InitPlan, dihitung sekali di awal**
Jalankan `EXPLAIN` pada query "di atas rata-rata perusahaan", dan kamu akan melihat:

```
Seq Scan on employees
  Filter: (salary > $0)
  InitPlan 1 (returns $0)
    ->  Aggregate
          ->  Seq Scan on employees employees_1
```

`InitPlan` adalah pekerjaan pendahuluan. PostgreSQL menghitung rata-rata **sekali saja** sebelum query utama berjalan, menyimpannya dengan nama `$0`, lalu memakai angka itu untuk menguji setiap baris. Subquery ini tidak bergantung pada baris mana pun di luar, jadi tidak ada alasan menghitungnya berulang kali.

### 2.2 Mencari orangnya, bukan hanya nilainya

Di [Section 3](/learn/sql/group-by) kamu belajar bahwa `MAX(salary)` memberi nilai 9000, bukan nama orangnya. Scalar subquery menyelesaikan masalah itu.

**Permintaan:** siapa karyawan dengan gaji tertinggi?

```sql
SELECT name, salary
FROM employees
WHERE salary = (SELECT MAX(salary) FROM employees);
-- Budi, 9000
```

**Kelebihan dibanding `ORDER BY ... LIMIT 1`:** jika ada dua orang bergaji tertinggi yang sama, subquery menampilkan **keduanya**, sedangkan LIMIT 1 hanya salah satu. Coba dengan gaji tertinggi di departemen Sales (7500, dimiliki Ayu dan Dewi):

```sql
SELECT name, salary
FROM employees
WHERE dept_id = 1
  AND salary = (SELECT MAX(salary) FROM employees WHERE dept_id = 1);
-- Ayu 7500, Dewi 7500
```

**Gaji tertinggi kedua** (permintaan yang sangat sering muncul):

```sql
SELECT MAX(salary) AS gaji_kedua
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);
-- 8500
```

Logikanya: "dari semua gaji yang **lebih kecil dari** gaji tertinggi, ambil yang tertinggi". Cara lain untuk N yang lebih besar ada di Bab 9.1.

**Membandingkan dengan nilai milik satu baris tertentu.**

**Permintaan:** karyawan yang masuk setelah Ayu.

```sql
SELECT name, hired_at
FROM employees
WHERE hired_at > (SELECT hired_at FROM employees WHERE name = 'Ayu')
ORDER BY hired_at;
-- Dewi (2024-02-01), Eko (2025-05-12), Fajar (2025-08-01)
```

### 2.3 Di SELECT: menambah kolom perbandingan

Scalar subquery juga bisa menjadi kolom di SELECT. Hasilnya sama untuk setiap baris.

**Permintaan:** tampilkan setiap karyawan, gajinya, dan selisihnya dari rata-rata perusahaan.

```sql
SELECT name,
       salary,
       ROUND(salary - (SELECT AVG(salary) FROM employees), 2) AS selisih
FROM employees
ORDER BY id;
```

| name | salary | selisih |
| --- | --- | --- |
| Andi | 6000 | -857.14 |
| Budi | 9000 | 2142.86 |
| Ayu | 7500 | 642.86 |
| Citra | 5000 | -1857.14 |
| Agus | 8500 | 1642.86 |
| Dewi | 7500 | 642.86 |
| Eko | 4500 | -2357.14 |
| Fajar | NULL | NULL |

**Persentase terhadap total** (permintaan yang tertunda dari [Section 3](/learn/sql/group-by), Bab 6.5):

```sql
SELECT city,
       COUNT(*) AS jumlah,
       ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM employees), 2) AS persen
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

Subquery `(SELECT COUNT(*) FROM employees)` menghasilkan 8 untuk seluruh tabel, sementara `COUNT(*)` di luar menghitung per kota. Total persennya 100.

### 2.4 Dua aturan scalar subquery

**Aturan 1: harus menghasilkan paling banyak satu baris.** Jika subquery yang dipakai dengan `=` atau `>` menghasilkan lebih dari satu baris, query error.

```sql
SELECT name
FROM employees
WHERE dept_id = (SELECT id FROM departments WHERE dept_name IN ('IT', 'HR'));
-- ERROR: more than one row returned by a subquery used as an expression
```

Subquery menghasilkan dua id (2 dan 3), dan database tidak tahu harus membandingkan `dept_id` dengan yang mana. Solusinya: pakai `IN` (Bab 3).

```sql
WHERE dept_id IN (SELECT id FROM departments WHERE dept_name IN ('IT', 'HR'))
-- Budi, Citra, Agus, Fajar
```

⚠️ Jebakan halus: query yang sama bisa berjalan hari ini dan error besok. Misalnya `WHERE salary = (SELECT salary FROM employees WHERE name = 'Andi')` aman selama hanya ada satu Andi. Begitu ada karyawan baru bernama Andi, query itu error. Kalau tidak yakin subquery pasti satu baris, pakai `IN`, atau pastikan filternya memakai kolom unik seperti `id`.

**Aturan 2: jika tidak ada baris, hasilnya NULL.**

```sql
SELECT name
FROM employees
WHERE salary > (SELECT salary FROM employees WHERE name = 'Zaki');
-- 0 baris (tidak error)
```

Tidak ada karyawan bernama Zaki, jadi subquery menghasilkan NULL. `salary > NULL` tidak pernah TRUE ([Section 2](/learn/sql/where)), sehingga tidak ada yang lolos. Query tidak error, hanya diam-diam kosong.

> 📌 **Wajib ingat (Bab 2)**
> ```sql
> WHERE salary > (SELECT AVG(salary) FROM employees)          -- di atas rata-rata
> WHERE salary = (SELECT MAX(salary) FROM employees)          -- orang dengan nilai tertinggi
> WHERE salary < (SELECT MAX(salary) FROM employees)          -- untuk gaji tertinggi kedua
> COUNT(*) * 100.0 / (SELECT COUNT(*) FROM tabel)             -- persentase terhadap total
> ```
> - Scalar subquery = cara memakai **hasil agregat di WHERE**.
> - `= (subquery)` menampilkan **semua** yang kembar; LIMIT 1 hanya satu.
> - Harus **≤ 1 baris**; lebih dari itu **error**, pakai `IN`.
> - Tidak ada baris → **NULL** → hasil query luar bisa kosong tanpa error.

## Bab 3: Subquery daftar dengan IN dan NOT IN

### 3.1 IN dengan subquery

**Konsep.** Di [Section 2](/learn/sql/where), `IN` menerima daftar yang kamu tulis sendiri: `IN (2, 3)`. Dengan subquery, daftarnya dihasilkan oleh query lain. Subquery harus menghasilkan **tepat satu kolom**.

**Permintaan:** karyawan di departemen IT atau HR, berdasarkan **nama** departemen.

```sql
SELECT name, dept_id
FROM employees
WHERE dept_id IN (
  SELECT id
  FROM departments
  WHERE dept_name IN ('IT', 'HR')
);
```

| name | dept_id |
| --- | --- |
| Budi | 2 |
| Citra | 3 |
| Agus | 2 |
| Fajar | 2 |

Cara bacanya dari dalam ke luar: subquery menghasilkan daftar `(2, 3)`, lalu query luar menjadi `WHERE dept_id IN (2, 3)`.

**IN subquery vs JOIN.** Query di atas bisa juga ditulis dengan JOIN:

```sql
SELECT e.name, e.dept_id
FROM employees e
JOIN departments d ON e.dept_id = d.id
WHERE d.dept_name IN ('IT', 'HR');
```

Hasilnya sama. Kapan memakai yang mana?

- **JOIN** bila kamu butuh **kolom** dari tabel lain di hasil (misalnya menampilkan `dept_name`).
- **IN subquery** bila tabel lain hanya dipakai untuk **memfilter**, dan kamu tidak butuh kolomnya. IN juga **tidak pernah menggandakan baris**, sedangkan JOIN ke sisi "banyak" bisa ([Section 4](/learn/sql/join), H).

```sql
-- Karyawan yang punya pesanan: IN tidak menggandakan Andi
SELECT name FROM employees
WHERE id IN (SELECT employee_id FROM orders);
-- Andi, Ayu, Agus  (Andi hanya sekali walaupun punya 3 pesanan)
```

🔍 **Di balik layar: IN diubah menjadi JOIN**
Kamu menulis subquery, tapi `EXPLAIN` sering menampilkan `Hash Join` atau `Hash Semi Join`. Planner mengenali bahwa "karyawan yang `dept_id`-nya ada di daftar departemen IT dan HR" sama artinya dengan menggabungkan dua tabel, lalu mengerjakannya dengan cara JOIN yang sudah kamu kenal di [Section 4](/learn/sql/join). Inilah alasan kenapa kecepatan IN, EXISTS, dan JOIN sering hampir sama di PostgreSQL modern.

### 3.2 NOT IN dengan subquery: jebakan NULL kembali

Ini jebakan dari [Section 2](/learn/sql/where) (Bab 7.5) yang sekarang muncul dalam bentuk paling berbahayanya.

**Permintaan:** departemen mana yang belum punya karyawan?

```sql
SELECT dept_name
FROM departments
WHERE id NOT IN (SELECT dept_id FROM employees);
-- 0 baris!
```

Jawaban seharusnya Finance, tetapi hasilnya kosong. Subquery menghasilkan `(1, 2, 1, 3, 2, 1, NULL, 2)`. Ada **NULL dari Eko**. Untuk Finance (id 4), database menghitung `4 <> 1 AND 4 <> 2 AND ... AND 4 <> NULL`. Bagian `4 <> NULL` bernilai NULL, dan `TRUE AND NULL = NULL`, sehingga Finance tidak lolos. Semua departemen gagal dengan cara yang sama.

Tiga perbaikan, dari yang paling disarankan:

```sql
-- 1. NOT EXISTS (paling aman, Bab 4)
SELECT d.dept_name
FROM departments d
WHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.id);

-- 2. Anti-join (Section 4, Bab 9)
SELECT d.dept_name
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
WHERE e.id IS NULL;

-- 3. NOT IN, tetapi buang NULL di subquery
SELECT dept_name
FROM departments
WHERE id NOT IN (SELECT dept_id FROM employees WHERE dept_id IS NOT NULL);
```

Ketiganya menghasilkan **Finance**.

> **Aturan praktis:** untuk "yang tidak ada di tabel lain", **pakai NOT EXISTS**. Kalau terpaksa NOT IN, **selalu tambahkan `WHERE kolom IS NOT NULL` di subquery**.

### 3.3 ANY dan ALL (pengenalan)

`ANY` dan `ALL` membandingkan satu nilai dengan setiap nilai di daftar.

| Bentuk | Arti | Setara dengan |
| --- | --- | --- |
| `x = ANY (subquery)` | sama dengan **salah satu** | `x IN (subquery)` |
| `x > ANY (subquery)` | lebih besar dari **minimal satu** nilai | `x > (SELECT MIN(...))` |
| `x > ALL (subquery)` | lebih besar dari **semua** nilai | `x > (SELECT MAX(...))` |

**Permintaan:** karyawan yang gajinya lebih tinggi dari **semua** karyawan Sales.

```sql
SELECT name, salary
FROM employees
WHERE salary > ALL (SELECT salary FROM employees WHERE dept_id = 1);
-- Budi 9000, Agus 8500   (gaji Sales: 6000, 7500, 7500)
```

Kebanyakan orang lebih mudah membaca versi `> (SELECT MAX(salary) ...)`, dan versi MAX juga lebih aman. `ALL` membandingkan dengan setiap nilai satu per satu, sehingga jika daftar berisi NULL, `> ALL` tidak pernah bernilai TRUE dan hasilnya kosong, persis seperti jebakan NOT IN. `MAX` justru mengabaikan NULL. Kenali ANY/ALL untuk membaca query orang lain, tetapi utamakan MIN/MAX saat menulis.

> 📌 **Wajib ingat (Bab 3)**
> ```sql
> WHERE dept_id IN (SELECT id FROM departments WHERE dept_name = 'IT')
> WHERE id NOT IN (SELECT dept_id FROM employees WHERE dept_id IS NOT NULL)
> ```
> - Subquery untuk IN harus **satu kolom**.
> - IN **tidak menggandakan** baris; JOIN bisa.
> - **NOT IN + NULL di subquery = 0 baris.** Pakai **NOT EXISTS**, atau tambahkan `IS NOT NULL`.
> - `> ALL (...)` ≈ `> (SELECT MAX(...))`; versi MAX lebih aman dari NULL.

## Bab 4: EXISTS dan NOT EXISTS

### 4.1 Konsep

**Konsep.** `EXISTS (subquery)` bernilai TRUE jika subquery menghasilkan **minimal satu baris**, dan FALSE jika tidak ada baris sama sekali. EXISTS tidak peduli **isi** baris yang dihasilkan, hanya **ada atau tidak**.

**Analogi mengecek kotak surat.** Kamu tidak perlu membaca surat untuk tahu apakah ada surat di kotak. Cukup buka dan lihat: ada atau kosong. EXISTS melakukan itu, dan berhenti begitu menemukan surat pertama.

**Syntax:**

```sql
SELECT kolom
FROM tabel_luar t
WHERE EXISTS (
  SELECT 1
  FROM tabel_lain x
  WHERE x.kolom = t.kolom      -- penghubung ke query luar
);
```

`SELECT 1` adalah kebiasaan umum. Karena EXISTS hanya peduli ada atau tidak, isi SELECT tidak penting. `SELECT *` atau `SELECT x.id` memberi hasil yang sama. `SELECT 1` dipakai agar pembaca langsung paham bahwa isinya memang tidak dipakai.

### 4.2 EXISTS: yang punya minimal satu pasangan (semi-join)

**Permintaan:** karyawan yang pernah menangani minimal satu pesanan.

```sql
SELECT e.name
FROM employees e
WHERE EXISTS (
  SELECT 1
  FROM orders o
  WHERE o.employee_id = e.id
);
-- Andi, Ayu, Agus
```

**Cara database berpikir**, untuk setiap karyawan:

| Karyawan (e.id) | Subquery: pesanan dengan `employee_id = e.id` | EXISTS | Lolos? |
| --- | --- | --- | --- |
| Andi (1) | 101, 102, 105 | TRUE (berhenti di 101) | Ya |
| Budi (2) | tidak ada | FALSE | Tidak |
| Ayu (3) | 103 | TRUE | Ya |
| Citra (4) | tidak ada | FALSE | Tidak |
| Agus (5) | 104 | TRUE | Ya |
| Dewi (6) | tidak ada | FALSE | Tidak |
| Eko (7) | tidak ada | FALSE | Tidak |
| Fajar (8) | tidak ada | FALSE | Tidak |

Perhatikan bahwa subquery merujuk `e.id` dari query luar. Subquery seperti ini disebut **correlated subquery** (Bab 5).

🔍 **Di balik layar: Semi Join, cukup satu bukti**
`EXPLAIN` untuk EXISTS menampilkan `Hash Semi Join`. Kata **Semi** artinya database hanya peduli pada satu hal: apakah ada pasangan atau tidak. Begitu satu pesanan Andi ditemukan, Andi langsung lolos, dan dua pesanan lainnya tidak perlu diperiksa. Karena itu EXISTS tidak pernah menggandakan baris, berbeda dengan JOIN biasa yang mengirim Andi tiga kali.

### 4.3 NOT EXISTS: yang tidak punya pasangan (anti-join)

```sql
-- Karyawan yang belum pernah menangani pesanan
SELECT e.name
FROM employees e
WHERE NOT EXISTS (
  SELECT 1 FROM orders o WHERE o.employee_id = e.id
);
-- Budi, Citra, Dewi, Eko, Fajar

-- Departemen tanpa karyawan
SELECT d.dept_name
FROM departments d
WHERE NOT EXISTS (
  SELECT 1 FROM employees e WHERE e.dept_id = d.id
);
-- Finance
```

**Kenapa NOT EXISTS aman dari NULL?** EXISTS hanya pernah bernilai TRUE atau FALSE, tidak pernah NULL. Untuk Finance, subquery mencari karyawan dengan `dept_id = 4`. Baris Eko memberi `NULL = 4` → NULL → tidak lolos WHERE subquery, jadi Eko tidak ikut dihitung sebagai "ada". Tidak ada baris lain yang cocok, sehingga subquery kosong, EXISTS FALSE, NOT EXISTS TRUE, dan Finance lolos. NULL tidak bisa "meracuni" hasil seperti pada NOT IN.

### 4.4 EXISTS dengan syarat tambahan

Subquery EXISTS bisa berisi syarat apa pun.

**Permintaan:** karyawan yang punya minimal satu pesanan bernilai di atas 400.

```sql
SELECT e.name
FROM employees e
WHERE EXISTS (
  SELECT 1
  FROM orders o
  WHERE o.employee_id = e.id
    AND o.amount > 400
);
-- Andi (pesanan 101 = 500), Ayu (pesanan 103 = 700)
```

Agus tidak lolos karena pesanannya tepat 400, tidak lebih dari 400.

### 4.5 Perbandingan: IN, EXISTS, dan JOIN

| | `IN (subquery)` | `EXISTS` | `JOIN` |
| --- | --- | --- | --- |
| Mengecek | nilai ada di daftar | baris pasangan ada | memasangkan baris |
| Menggandakan baris? | Tidak | Tidak | **Bisa** (satu-ke-banyak) |
| Bisa ambil kolom tabel lain? | Tidak | Tidak | **Ya** |
| Versi negatif aman dari NULL? | **NOT IN tidak aman** | **NOT EXISTS aman** | LEFT JOIN + IS NULL aman |
| Paling cocok untuk | daftar pendek, kolom pasti tidak NULL | "punya" / "tidak punya" | butuh data dari kedua tabel |

Untuk urusan kecepatan: di PostgreSQL modern, optimizer sering mengubah IN, EXISTS, dan JOIN yang setara menjadi rencana eksekusi yang mirip. Pilih berdasarkan **kejelasan maksud dan keamanan terhadap NULL**, bukan mitos kecepatan. Detail performa ada di [Section 9](/learn/sql/indexes-explain).

> 📌 **Wajib ingat (Bab 4)**
> ```sql
> WHERE EXISTS     (SELECT 1 FROM orders o WHERE o.employee_id = e.id)
> WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.employee_id = e.id)
> ```
> - EXISTS = **ada minimal satu baris?** Isi SELECT tidak penting (`SELECT 1`).
> - EXISTS hanya TRUE/FALSE, **tidak pernah NULL**: **NOT EXISTS aman**.
> - Subquery EXISTS biasanya **terhubung ke query luar** (`o.employee_id = e.id`).
> - "Punya" → EXISTS. "Tidak punya" → **NOT EXISTS**.

## Bab 5: Correlated subquery

### 5.1 Konsep

**Konsep.** Ada dua jenis subquery:

| Jenis | Merujuk query luar? | Dijalankan | Contoh |
| --- | --- | --- | --- |
| **Non-correlated** (mandiri) | Tidak | sekali saja | `(SELECT AVG(salary) FROM employees)` |
| **Correlated** (berkorelasi) | **Ya** | **(secara logika) sekali per baris query luar** | `(SELECT AVG(salary) FROM employees e2 WHERE e2.city = e.city)` |

Subquery mandiri bisa kamu jalankan sendiri dan tetap berjalan. Correlated subquery **tidak bisa** dijalankan sendiri, karena ia merujuk kolom milik query luar (seperti `e.city`) yang hanya ada ketika query luar sedang memproses satu baris.

**Analogi wali kelas.** Wali kelas ingin tahu siswa mana yang nilainya di atas rata-rata **kelasnya sendiri**. Untuk setiap siswa, ia melihat kelas siswa itu, menghitung rata-rata kelas tersebut, lalu membandingkan. Rata-rata yang dipakai berbeda tergantung siswa yang sedang diperiksa. Itulah correlated subquery.

### 5.2 Contoh: di atas rata-rata kelompoknya sendiri

**Permintaan:** karyawan yang gajinya di atas rata-rata **kotanya**.

```sql
SELECT e.name, e.city, e.salary
FROM employees e
WHERE e.salary > (
  SELECT AVG(e2.salary)
  FROM employees e2
  WHERE e2.city = e.city          -- korelasi: kota yang sama dengan baris luar
)
ORDER BY e.city, e.name;
```

| name | city | salary |
| --- | --- | --- |
| Budi | Bandung | 9000 |
| Ayu | Jakarta | 7500 |
| Dewi | Jakarta | 7500 |

**Cara database berpikir**, untuk setiap baris luar:

| Baris luar | e.city | Subquery menghitung | Rata-rata | Gaji > rata-rata? |
| --- | --- | --- | --- | --- |
| Andi | Jakarta | AVG gaji Jakarta | 7000 | 6000 > 7000? Tidak |
| Budi | Bandung | AVG gaji Bandung | 8750 | 9000 > 8750? **Ya** |
| Ayu | Jakarta | AVG gaji Jakarta | 7000 | 7500 > 7000? **Ya** |
| Citra | Surabaya | AVG gaji Surabaya | 5000 | 5000 > 5000? Tidak |
| Agus | Bandung | AVG gaji Bandung | 8750 | 8500 > 8750? Tidak |
| Dewi | Jakarta | AVG gaji Jakarta | 7000 | 7500 > 7000? **Ya** |
| Eko | Medan | AVG gaji Medan | 4500 | 4500 > 4500? Tidak |
| Fajar | Jakarta | AVG gaji Jakarta | 7000 | NULL > 7000? Tidak |

**Alias wajib berbeda.** Tabel yang sama dipakai dua kali (`e` di luar, `e2` di dalam), seperti self join. Tanpa alias berbeda, `WHERE city = city` akan membandingkan kolom dengan dirinya sendiri dan selalu TRUE (kecuali NULL), sehingga subquery menghitung rata-rata **seluruh** perusahaan, bukan per kota. Query tetap berjalan tetapi hasilnya salah.

### 5.3 Contoh: nilai tertinggi di setiap kelompok

**Permintaan:** karyawan dengan gaji tertinggi di departemennya masing-masing. Ini salah satu permintaan yang paling sering muncul di pekerjaan.

```sql
SELECT e.name, e.dept_id, e.salary
FROM employees e
WHERE e.salary = (
  SELECT MAX(e2.salary)
  FROM employees e2
  WHERE e2.dept_id = e.dept_id
)
ORDER BY e.dept_id, e.name;
```

| name | dept_id | salary |
| --- | --- | --- |
| Ayu | 1 | 7500 |
| Dewi | 1 | 7500 |
| Budi | 2 | 9000 |
| Citra | 3 | 5000 |

- Departemen 1 menampilkan **dua orang** (Ayu dan Dewi) karena keduanya sama-sama tertinggi. Ini biasanya perilaku yang diinginkan.
- **Eko tidak muncul.** `dept_id`-nya NULL, sehingga `e2.dept_id = NULL` tidak cocok dengan siapa pun, subquery menghasilkan `MAX` dari nol baris = NULL, dan `4500 = NULL` tidak TRUE.

Di [Section 7](/learn/sql/window-functions) kamu akan belajar cara yang lebih fleksibel untuk permintaan ini dengan window function (`RANK`), termasuk "3 tertinggi per kelompok".

### 5.4 Correlated subquery di SELECT

**Permintaan:** setiap karyawan beserta jumlah pesanannya.

```sql
SELECT e.name,
       (SELECT COUNT(*) FROM orders o WHERE o.employee_id = e.id) AS jumlah_pesanan
FROM employees e
ORDER BY jumlah_pesanan DESC, e.name;
```

| name | jumlah_pesanan |
| --- | --- |
| Andi | 3 |
| Agus | 1 |
| Ayu | 1 |
| Budi | 0 |
| Citra | 0 |
| Dewi | 0 |
| Eko | 0 |
| Fajar | 0 |

Ini alternatif dari LEFT JOIN + GROUP BY ([Section 4](/learn/sql/join), Bab 3.5), dan tidak ada risiko fan-out. Karyawan tanpa pesanan otomatis bernilai 0 karena **COUNT dari nol baris adalah 0**.

⚠️ Tetapi kalau kamu memakai SUM:

```sql
(SELECT SUM(o.amount) FROM orders o WHERE o.employee_id = e.id) AS total
-- Budi, Citra, Dewi, Eko, Fajar: NULL, bukan 0
```

SUM dari nol baris adalah NULL ([Section 3](/learn/sql/group-by), Bab 2.5). Bungkus dengan `COALESCE(..., 0)`.

### 5.5 Catatan performa

Secara logika, correlated subquery dijalankan ulang untuk setiap baris luar. Di tabel jutaan baris, itu bisa lambat. Dalam praktik, optimizer PostgreSQL sering mengubah correlated subquery, terutama EXISTS dan NOT EXISTS, menjadi JOIN yang efisien. Untuk subquery di SELECT atau WHERE dengan agregat, alternatif yang sering lebih cepat adalah: hitung agregat per kelompok **sekali** dengan GROUP BY di subquery FROM atau CTE, lalu JOIN (Bab 6 dan G). Kamu akan belajar membuktikan mana yang lebih cepat dengan EXPLAIN di [Section 9](/learn/sql/indexes-explain).

🔍 **Di balik layar: SubPlan, dihitung ulang untuk setiap baris**
Bandingkan dengan InitPlan di Bab 2.1. Jalankan `EXPLAIN ANALYZE` pada query "di atas rata-rata kotanya sendiri":

```
Seq Scan on employees e (actual rows=3 loops=1)
  Filter: (salary > (SubPlan 1))
  SubPlan 1
    ->  Aggregate (actual rows=1 loops=8)
          ->  Seq Scan on employees x (actual rows=3 loops=8)
                Filter: (city = e.city)
```

Perhatikan `loops=8`. Karena subquery bergantung pada `e.city`, PostgreSQL menjalankannya **delapan kali**, sekali untuk setiap karyawan, dan setiap kali membaca tabel `employees` dari awal. Di tabel delapan baris ini tidak terasa. Di tabel 100.000 baris, itu berarti 100.000 kali membaca tabel. Kalau query seperti ini lambat, solusinya biasanya menghitung rata-rata per kota sekali saja di CTE atau derived table, lalu menggabungkannya (Bab 6.4).

> 📌 **Wajib ingat (Bab 5)**
> ```sql
> -- Di atas rata-rata kelompoknya
> WHERE e.salary > (SELECT AVG(e2.salary) FROM employees e2 WHERE e2.city = e.city)
> -- Tertinggi per kelompok
> WHERE e.salary = (SELECT MAX(e2.salary) FROM employees e2 WHERE e2.dept_id = e.dept_id)
> ```
> - Correlated = subquery **merujuk kolom query luar**; secara logika dijalankan **per baris**.
> - Tabel sama di luar dan dalam: **alias wajib berbeda** (`e` dan `e2`).
> - Lupa korelasi = subquery menghitung **seluruh tabel**, hasil salah tanpa error.
> - COUNT kosong = 0; **SUM kosong = NULL** → `COALESCE`.

## Bab 6: Subquery di FROM (derived table)

### 6.1 Konsep

**Konsep.** Subquery di FROM menghasilkan **tabel sementara** yang bisa diperlakukan seperti tabel biasa: di-SELECT, di-WHERE, di-JOIN, di-GROUP BY. Tabel sementara ini sering disebut **derived table** atau **inline view**.

**Syntax:**

```sql
SELECT kolom
FROM (
  SELECT ...
  FROM ...
) AS nama_alias
WHERE ...;
```

**Alias wajib** di MySQL, SQL Server, dan PostgreSQL sebelum versi 16. Di PostgreSQL 16 ke atas alias boleh dihilangkan, tetapi **selalu tulis alias** supaya query berjalan di mana pun dan mudah dirujuk.

### 6.2 Kegunaan 1: memakai alias di WHERE

Di [Section 1](/learn/sql/select) dan 2, alias dari SELECT tidak bisa dipakai di WHERE. Derived table menyelesaikannya, karena query luar melihat alias dari query dalam sebagai **nama kolom biasa**.

```sql
SELECT name, gaji_tahunan
FROM (
  SELECT name, salary * 12 AS gaji_tahunan
  FROM employees
) t
WHERE gaji_tahunan > 100000;
-- Budi 108000, Agus 102000
```

### 6.3 Kegunaan 2: agregasi dua tingkat

**Permintaan:** rata-rata jumlah karyawan per kota.

Kamu perlu dua agregasi berlapis: hitung karyawan per kota (GROUP BY), lalu rata-ratakan hasilnya. Fungsi agregat tidak bisa dibungkus langsung (`AVG(COUNT(*))` error di PostgreSQL), jadi pakai derived table:

```sql
SELECT ROUND(AVG(jumlah), 2) AS rata_karyawan_per_kota
FROM (
  SELECT city, COUNT(*) AS jumlah
  FROM employees
  GROUP BY city
) per_kota;
-- 2.00   (Jakarta 4, Bandung 2, Medan 1, Surabaya 1 → 8 ÷ 4)
```

**Permintaan lain:** rata-rata total penjualan per karyawan, di antara karyawan yang punya pesanan.

```sql
SELECT ROUND(AVG(total), 2) AS rata_penjualan
FROM (
  SELECT employee_id, SUM(amount) AS total
  FROM orders
  WHERE employee_id IN (SELECT id FROM employees)   -- buang pesanan yatim 106
  GROUP BY employee_id
) p;
-- 700.00   (Andi 1000, Ayu 700, Agus 400 → 2100 ÷ 3)
```

### 6.4 Kegunaan 3: agregasi dulu, baru JOIN

Ini teknik anti fan-out dari [Section 4](/learn/sql/join) (Bab 8.3). Bentuk umumnya:

```sql
SELECT e.name, COALESCE(p.total, 0) AS total_penjualan
FROM employees e
LEFT JOIN (
  SELECT employee_id, SUM(amount) AS total
  FROM orders
  GROUP BY employee_id
) p ON p.employee_id = e.id;
```

Derived table `p` berisi tepat satu baris per karyawan, sehingga JOIN aman.

**Contoh lain:** karyawan beserta rata-rata gaji kotanya (alternatif correlated subquery di Bab 5.2).

```sql
SELECT e.name, e.city, e.salary, r.rata_kota
FROM employees e
JOIN (
  SELECT city, AVG(salary) AS rata_kota
  FROM employees
  GROUP BY city
) r ON r.city = e.city
WHERE e.salary > r.rata_kota;
-- Budi, Ayu, Dewi
```

Hasilnya sama dengan Bab 5.2, tetapi rata-rata setiap kota dihitung **sekali**, bukan per baris, dan kamu bisa menampilkan `rata_kota` di hasil.

Kalau derived table mulai bertumpuk dua atau tiga lapis, query menjadi sulit dibaca dari dalam ke luar. Saat itulah CTE masuk.

> 📌 **Wajib ingat (Bab 6)**
> ```sql
> SELECT ... FROM (SELECT ... GROUP BY ...) AS alias WHERE ...;
> ```
> - Derived table = subquery di FROM, diperlakukan seperti **tabel biasa**.
> - **Selalu beri alias** (wajib di MySQL, SQL Server, dan PostgreSQL < 16).
> - Kegunaan: **alias bisa dipakai di WHERE**, **agregasi dua tingkat**, **agregasi dulu baru JOIN**.
> - `AVG(COUNT(*))` tidak bisa langsung: hitung COUNT di derived table, AVG di luar.

## Bab 7: CTE (Common Table Expression) dengan WITH

### 7.1 Konsep

**Konsep.** CTE adalah **subquery yang diberi nama dan ditulis di awal query** dengan kata kunci `WITH`. Setelah didefinisikan, namanya bisa dipakai di query utama seperti tabel biasa. CTE hanya hidup selama query itu berjalan, lalu hilang.

**Analogi resep masakan.** Resep yang baik tidak menulis "masukkan (campuran dari (bawang yang ditumis dengan (minyak yang dipanaskan)))". Resep menulis langkah berurutan: "1. Panaskan minyak. 2. Tumis bawang. 3. Masukkan campuran." Derived table bertumpuk seperti kalimat pertama yang harus dibaca dari dalam ke luar. CTE seperti resep bernomor yang dibaca dari atas ke bawah.

**Syntax:**

```sql
WITH nama_cte AS (
  SELECT ...
)
SELECT ...
FROM nama_cte;
```

### 7.2 Contoh: dari derived table ke CTE

Ambil contoh Bab 6.4 (karyawan di atas rata-rata kotanya):

```sql
-- Versi derived table
SELECT e.name, e.city, e.salary, r.rata_kota
FROM employees e
JOIN (
  SELECT city, AVG(salary) AS rata_kota
  FROM employees
  GROUP BY city
) r ON r.city = e.city
WHERE e.salary > r.rata_kota;

-- Versi CTE
WITH rata_per_kota AS (
  SELECT city, AVG(salary) AS rata_kota
  FROM employees
  GROUP BY city
)
SELECT e.name, e.city, e.salary, ROUND(r.rata_kota, 2) AS rata_kota
FROM employees e
JOIN rata_per_kota r ON r.city = e.city
WHERE e.salary > r.rata_kota
ORDER BY e.city, e.name;
```

| name | city | salary | rata_kota |
| --- | --- | --- | --- |
| Budi | Bandung | 9000 | 8750.00 |
| Ayu | Jakarta | 7500 | 7000.00 |
| Dewi | Jakarta | 7500 | 7000.00 |

Hasilnya identik. Bedanya ada pada keterbacaan: versi CTE bisa dibaca seperti cerita. "Pertama, hitung rata-rata per kota. Lalu, cari karyawan yang gajinya di atas rata-rata kotanya."

### 7.3 Beberapa CTE berurutan

Kekuatan utama CTE: kamu bisa membuat **beberapa langkah**, dipisah koma, dan setiap langkah boleh memakai langkah sebelumnya.

**Permintaan:** laporan per departemen berisi jumlah karyawan, total gaji, dan total penjualan, tanpa fan-out (permintaan dari [Section 4](/learn/sql/join), Bab 8.3), lalu tandai departemen dengan penjualan tertinggi.

```sql
WITH penjualan_karyawan AS (            -- langkah 1: total penjualan per karyawan
  SELECT employee_id, SUM(amount) AS total
  FROM orders
  GROUP BY employee_id
),
laporan_dept AS (                       -- langkah 2: ringkasan per departemen
  SELECT d.dept_name,
         COUNT(e.id)               AS jumlah_karyawan,
         SUM(e.salary)             AS total_gaji,
         COALESCE(SUM(p.total), 0) AS total_penjualan
  FROM departments d
  LEFT JOIN employees e          ON e.dept_id = d.id
  LEFT JOIN penjualan_karyawan p ON p.employee_id = e.id
  GROUP BY d.dept_name
)
SELECT dept_name,                       -- langkah 3: tampilkan dan beri tanda
       jumlah_karyawan,
       total_gaji,
       total_penjualan,
       total_penjualan = (SELECT MAX(total_penjualan) FROM laporan_dept) AS terlaris
FROM laporan_dept
ORDER BY total_penjualan DESC, dept_name;
```

| dept_name | jumlah_karyawan | total_gaji | total_penjualan | terlaris |
| --- | --- | --- | --- | --- |
| Sales | 3 | 21000 | 1700 | true |
| IT | 3 | 17500 | 400 | false |
| Finance | 0 | NULL | 0 | false |
| HR | 1 | 5000 | 0 | false |

Perhatikan:

- `laporan_dept` memakai `penjualan_karyawan` dari langkah sebelumnya.
- Query utama memakai `laporan_dept` **dua kali**: di FROM dan di subquery `MAX`. CTE boleh dirujuk berkali-kali, sedangkan derived table harus ditulis ulang setiap kali dipakai.
- Kolom `terlaris` adalah perbandingan yang menghasilkan BOOLEAN (true/false), fitur PostgreSQL. Di database lain, pakai `CASE WHEN ... THEN 'Ya' ELSE 'Tidak' END` ([Section 6](/learn/sql/case-functions)).

### 7.4 Kebiasaan debugging dengan CTE

CTE membuat debugging jauh lebih mudah. Saat hasil akhir terlihat salah, ganti query utama untuk melihat isi setiap langkah:

```sql
WITH penjualan_karyawan AS (...),
     laporan_dept AS (...)
SELECT * FROM penjualan_karyawan;   -- cek langkah 1 dulu
```

Periksa langkah satu per satu sampai menemukan langkah yang hasilnya tidak sesuai harapan. Kebiasaan ini sangat dihargai di pekerjaan nyata, karena query laporan di perusahaan sering puluhan sampai ratusan baris.

### 7.5 CTE vs subquery vs view

| | Subquery | CTE | View |
| --- | --- | --- | --- |
| Ditulis di | di dalam query | di awal query (`WITH`) | disimpan permanen di database |
| Diberi nama? | hanya alias | ya | ya |
| Bisa dirujuk berkali-kali? | tidak, harus ditulis ulang | ya, dalam satu query | ya, oleh query mana pun |
| Hidup selama | satu query | satu query | sampai di-`DROP` |
| Bisa rekursif? | tidak | **ya** | ya (dengan definisi rekursif) |

Kapan memakai CTE: query dengan lebih dari satu langkah, langkah yang dipakai berulang, atau saat kamu ingin rekanmu bisa mengikuti logikamu.

**Catatan performa PostgreSQL.** Dokumentasi PostgreSQL menjelaskan bahwa query di dalam WITH secara umum dievaluasi sekali per eksekusi query induk. Sejak PostgreSQL 12, CTE yang tidak rekursif dan tidak mengubah data biasanya **dilebur** ke query utama oleh optimizer, sehingga performanya setara subquery. Kamu bisa memaksa perilaku dengan `WITH nama AS MATERIALIZED (...)` atau `AS NOT MATERIALIZED (...)`. Pada PostgreSQL versi lama, CTE selalu dihitung terpisah dan bisa menjadi "penghalang optimasi". Untuk sekarang, cukup tahu bahwa CTE terutama alat **keterbacaan**.

🔍 **Di balik layar: CTE yang dilebur dan CTE yang dibekukan**
Sejak PostgreSQL 12, CTE biasa dilebur ke dalam query utama. Coba tulis CTE berisi rata-rata gaji per kota, lalu saring `WHERE a > 6000` di luar. `EXPLAIN` menampilkan:

```
HashAggregate
  Group Key: employees.city
  Filter: (avg(employees.salary) > '6000'::numeric)
  ->  Seq Scan on employees
```

Tidak ada jejak CTE sama sekali. Planner memindahkan saringanmu ke dalam pengelompokan, seolah kamu menulis HAVING. Sekarang tambahkan `MATERIALIZED` setelah `AS`:

```
CTE Scan on r
  Filter: (a > '6000'::numeric)
  CTE r
    ->  HashAggregate
```

Kali ini CTE dihitung utuh lebih dulu, disimpan sementara, baru disaring. Versi lebur biasanya lebih cepat karena planner bebas mengatur ulang. Versi beku berguna kalau sebuah CTE yang mahal dipakai berkali-kali di query yang sama, atau kamu ingin memaksa urutan kerja tertentu.

> 📌 **Wajib ingat (Bab 7)**
> ```sql
> WITH langkah_1 AS (
>   SELECT ...
> ),
> langkah_2 AS (
>   SELECT ... FROM langkah_1 ...
> )
> SELECT ... FROM langkah_2;
> ```
> - CTE = **subquery bernama** di awal query; dibaca **atas ke bawah**.
> - Beberapa CTE dipisah **koma**; `WITH` hanya ditulis **sekali**.
> - CTE boleh memakai CTE sebelumnya dan boleh **dirujuk berkali-kali**.
> - Debugging: ganti query utama dengan `SELECT * FROM langkah_x`.

## Bab 8: CTE rekursif

### 8.1 Konsep

**Konsep.** CTE rekursif adalah CTE yang **merujuk dirinya sendiri**. Ia dipakai untuk data yang bentuknya seperti pohon atau rantai, yang kedalamannya tidak diketahui sebelumnya: struktur organisasi, kategori produk bertingkat, folder dan subfolder, rute penerbangan dengan transit.

Self join ([Section 4](/learn/sql/join), Bab 7) hanya bisa naik atau turun **satu tingkat** per JOIN. Untuk mencari semua bawahan Rina sampai tingkat paling bawah, kamu harus tahu ada berapa tingkat dan menulis JOIN sebanyak itu. CTE rekursif mengulang sendiri sampai tidak ada lagi yang bisa ditemukan.

**Struktur CTE rekursif selalu sama:**

```sql
WITH RECURSIVE nama AS (
  -- 1. Bagian awal (anchor): titik mulai, dijalankan sekali
  SELECT ...

  UNION ALL

  -- 2. Bagian rekursif: merujuk "nama", dijalankan berulang
  SELECT ...
  FROM tabel t
  JOIN nama n ON ...          -- sambungkan ke hasil langkah sebelumnya
)
SELECT * FROM nama;
```

**Cara kerjanya:**

1. Jalankan bagian awal. Hasilnya menjadi "putaran 1".
2. Jalankan bagian rekursif dengan memakai hasil putaran sebelumnya. Hasilnya menjadi putaran berikutnya.
3. Ulangi langkah 2 sampai bagian rekursif **tidak menghasilkan baris baru**.
4. Gabungkan semua putaran.

Dokumentasi PostgreSQL menyebut bahwa prosesnya sebenarnya **iterasi** (pengulangan), walaupun namanya "recursive"; istilah itu berasal dari komite standar SQL.

Kata kunci `RECURSIVE` wajib di PostgreSQL dan MySQL. SQL Server menulis CTE rekursif tanpa kata `RECURSIVE`.

### 8.2 Contoh paling sederhana: deret angka

```sql
WITH RECURSIVE angka AS (
  SELECT 1 AS n                -- awal: 1
  UNION ALL
  SELECT n + 1                 -- rekursif: tambah 1
  FROM angka
  WHERE n < 5                  -- syarat berhenti
)
SELECT n FROM angka;
-- 1, 2, 3, 4, 5
```

| Putaran | Dari baris | Menghasilkan |
| --- | --- | --- |
| 1 (awal) | | 1 |
| 2 | 1 | 2 |
| 3 | 2 | 3 |
| 4 | 3 | 4 |
| 5 | 4 | 5 |
| 6 | 5 | tidak ada (5 < 5 FALSE), **berhenti** |

⚠️ **Syarat berhenti wajib.** Tanpa `WHERE n < 5`, query berputar tanpa akhir sampai kehabisan memori atau dihentikan. Dokumentasi PostgreSQL menyarankan, saat menguji query rekursif yang belum yakin akan berhenti, menambahkan `LIMIT` di query utama sebagai pengaman sementara. Trik itu untuk menguji saja, bukan untuk query sungguhan.

(Untuk deret angka dan tanggal, PostgreSQL punya fungsi siap pakai `generate_series(1, 5)`. Contoh di atas ada untuk memahami cara kerja rekursi.)

### 8.3 Hierarki ke bawah: semua bawahan

**Permintaan:** siapa saja bawahan Tono, langsung maupun tidak langsung?

```sql
WITH RECURSIVE bawahan AS (
  -- awal: Tono sendiri
  SELECT id, name, manager_id, 1 AS level
  FROM org
  WHERE name = 'Tono'

  UNION ALL

  -- rekursif: siapa pun yang atasannya ada di hasil sebelumnya
  SELECT o.id, o.name, o.manager_id, b.level + 1
  FROM org o
  JOIN bawahan b ON o.manager_id = b.id
)
SELECT name, level
FROM bawahan
ORDER BY level, name;
```

| name | level |
| --- | --- |
| Tono | 1 |
| Wawan | 2 |
| Yudi | 3 |

| Putaran | Hasil sebelumnya | Cari `org.manager_id` = id itu | Menghasilkan |
| --- | --- | --- | --- |
| 1 (awal) | | | Tono (id 3) |
| 2 | Tono (3) | manager_id = 3 | Wawan (id 6) |
| 3 | Wawan (6) | manager_id = 6 | Yudi (id 7) |
| 4 | Yudi (7) | manager_id = 7 | tidak ada, **berhenti** |

Kolom `level` dihitung dengan menambah 1 setiap putaran, sehingga kamu tahu seberapa dalam posisi setiap orang. Kalau Tono sendiri tidak ingin ditampilkan, tambahkan `WHERE level > 1` di query utama.

### 8.4 Seluruh pohon dengan jalur

**Permintaan:** tampilkan seluruh struktur organisasi mulai dari direktur, lengkap dengan level dan jalur atasan.

```sql
WITH RECURSIVE pohon AS (
  SELECT id, name, 1 AS level, name AS jalur
  FROM org
  WHERE manager_id IS NULL                      -- mulai dari puncak

  UNION ALL

  SELECT o.id, o.name, p.level + 1, p.jalur || ' > ' || o.name
  FROM org o
  JOIN pohon p ON o.manager_id = p.id
)
SELECT name, level, jalur
FROM pohon
ORDER BY level, name;
```

| name | level | jalur |
| --- | --- | --- |
| Rina | 1 | Rina |
| Sari | 2 | Rina > Sari |
| Tono | 2 | Rina > Tono |
| Umar | 3 | Rina > Sari > Umar |
| Vina | 3 | Rina > Sari > Vina |
| Wawan | 3 | Rina > Tono > Wawan |
| Yudi | 4 | Rina > Tono > Wawan > Yudi |

⚠️ **Jebakan tipe data.** Di PostgreSQL, tipe kolom bagian awal dan bagian rekursif harus sama. Jika kolom `name` bertipe `VARCHAR(50)`, jalur yang terus memanjang bisa memicu error seperti "recursive query column has type character varying(50) in non-recursive term but type character varying overall". Solusinya, cast di bagian awal: `CAST(name AS TEXT) AS jalur` atau `name::text AS jalur`. Di contoh kita, `name` sudah bertipe TEXT sehingga aman.

### 8.5 Hierarki ke atas: rantai atasan

**Permintaan:** siapa saja atasan Yudi, sampai puncak?

Arah JOIN dibalik: sekarang kita mencari orang yang `id`-nya sama dengan `manager_id` dari hasil sebelumnya.

```sql
WITH RECURSIVE atasan AS (
  SELECT id, name, manager_id, 0 AS jarak
  FROM org
  WHERE name = 'Yudi'

  UNION ALL

  SELECT o.id, o.name, o.manager_id, a.jarak + 1
  FROM org o
  JOIN atasan a ON o.id = a.manager_id          -- naik ke atasan
)
SELECT name, jarak
FROM atasan
ORDER BY jarak;
```

| name | jarak |
| --- | --- |
| Yudi | 0 |
| Wawan | 1 |
| Tono | 2 |
| Rina | 3 |

| Arah | Syarat JOIN di bagian rekursif |
| --- | --- |
| Turun (bawahan) | `o.manager_id = hasil.id` |
| Naik (atasan) | `o.id = hasil.manager_id` |

🔍 **Di balik layar: Recursive Union dan meja kerja sementara**
`EXPLAIN` untuk CTE rekursif "bawahan Tono" menampilkan:

```
CTE Scan on b
  CTE b
    ->  Recursive Union
          ->  Seq Scan on org
                Filter: (name = 'Tono'::text)
          ->  Hash Join
                Hash Cond: (o.manager_id = b_1.id)
                ->  Seq Scan on org o
                ->  Hash
                      ->  WorkTable Scan on b b_1
```

Begini cara kerjanya. Bagian awal (`Seq Scan ... Filter`) menghasilkan baris pertama dan menaruhnya di sebuah meja kerja sementara (*work table*). Lalu bagian rekursif mencari semua orang yang atasannya ada di meja kerja itu (`WorkTable Scan`). Hasilnya menjadi isi meja kerja yang baru, dan langkah ini diulang. Begitu satu putaran tidak menghasilkan baris baru, pengulangan berhenti. Itulah kenapa data yang membentuk lingkaran berbahaya: meja kerjanya tidak pernah kosong.

### 8.6 Bahaya siklus

Jika data rusak dan membentuk lingkaran (A atasan B, B atasan A), query rekursif tidak pernah berhenti. Dokumentasi PostgreSQL menyarankan melacak jalur yang sudah dikunjungi (misalnya dalam array) dan berhenti bila id sudah pernah muncul. PostgreSQL 14 ke atas juga menyediakan klausa `CYCLE` khusus untuk ini. Untuk sekarang, cukup tahu bahwa kamu sadar risikonya dan cara mencegahnya: syarat berhenti dan pelacakan jalur.

> 📌 **Wajib ingat (Bab 8)**
> ```sql
> WITH RECURSIVE nama AS (
>   SELECT ... FROM tabel WHERE titik_awal          -- anchor
>   UNION ALL
>   SELECT ... FROM tabel t JOIN nama n ON t.manager_id = n.id   -- rekursif
> )
> SELECT * FROM nama;
> ```
> - Struktur: **awal + UNION ALL + bagian rekursif** yang JOIN ke dirinya sendiri.
> - Berhenti saat bagian rekursif **tidak menghasilkan baris baru**.
> - Turun: `t.manager_id = n.id`. Naik: `t.id = n.manager_id`.
> - Level: `n.level + 1`. Jalur: `n.jalur || ' > ' || t.name` (cast ke TEXT di awal).
> - **Wajib ada syarat berhenti**; waspadai siklus.

## Bab 9: Pola permintaan klasik

Pola-pola ini adalah "lagu wajib" pekerjaan data. Masing-masing kami tunjukkan dengan beberapa cara, karena mengenal lebih dari satu cara membantumu memeriksa hasil sendiri.

### 9.1 Gaji tertinggi ke-N

**Permintaan:** gaji tertinggi ke-3 (gaji unik: 9000, 8500, 7500, 6000, 5000, 4500 → jawabannya 7500).

```sql
-- Cara 1: LIMIT OFFSET (Section 1), paling mudah
SELECT DISTINCT salary
FROM employees
WHERE salary IS NOT NULL
ORDER BY salary DESC
LIMIT 1 OFFSET 2;                      -- OFFSET = N - 1
-- 7500

-- Cara 2: correlated subquery, berlaku di hampir semua database
SELECT DISTINCT e1.salary
FROM employees e1
WHERE 2 = (                            -- N - 1
  SELECT COUNT(DISTINCT e2.salary)
  FROM employees e2
  WHERE e2.salary > e1.salary
);
-- 7500
```

Logika cara 2: "gaji tertinggi ke-3 adalah gaji yang punya **tepat 2** gaji unik lain yang lebih tinggi darinya". Untuk 7500, gaji unik yang lebih tinggi adalah 9000 dan 8500, tepat 2.

Cara 3 dengan `DENSE_RANK` ([Section 7](/learn/sql/window-functions)) paling fleksibel dan paling banyak dipakai di pekerjaan.

`DISTINCT` di kedua cara penting: tanpa itu, gaji kembar (Ayu dan Dewi 7500) membuat hitungan "ke-N" bergeser.

### 9.2 Nilai tertinggi per kelompok

Sudah dibahas di Bab 5.3. Versi dengan CTE dan JOIN:

```sql
WITH max_dept AS (
  SELECT dept_id, MAX(salary) AS gaji_max
  FROM employees
  GROUP BY dept_id
)
SELECT e.name, e.dept_id, e.salary
FROM employees e
JOIN max_dept m ON m.dept_id = e.dept_id AND m.gaji_max = e.salary
ORDER BY e.dept_id, e.name;
-- Ayu, Dewi (1); Budi (2); Citra (3)
```

### 9.3 Baris lengkap dari data duplikat

Di [Section 3](/learn/sql/group-by) kamu menemukan gaji 7500 dimiliki 2 orang. Sekarang tampilkan orangnya:

```sql
SELECT name, salary
FROM employees
WHERE salary IN (
  SELECT salary
  FROM employees
  GROUP BY salary
  HAVING COUNT(*) > 1
)
ORDER BY salary, name;
-- Ayu 7500, Dewi 7500
```

### 9.4 Kelompok di atas rata-rata keseluruhan (subquery di HAVING)

**Permintaan:** departemen mana yang rata-rata gajinya di atas rata-rata perusahaan (6857,14)?

```sql
SELECT d.dept_name, ROUND(AVG(e.salary), 2) AS rata
FROM employees e
JOIN departments d ON e.dept_id = d.id
GROUP BY d.dept_name
HAVING AVG(e.salary) > (SELECT AVG(salary) FROM employees)
ORDER BY rata DESC;
```

| dept_name | rata |
| --- | --- |
| IT | 8750.00 |
| Sales | 7000.00 |

HR (5000) tidak lolos.

### 9.5 Data yang ada di satu tabel tetapi tidak di tabel lain

Sudah dikuasai: `NOT EXISTS` (Bab 4.3) atau anti-join ([Section 4](/learn/sql/join), Bab 9.1). Ingat: **jangan NOT IN** bila kolom subquery bisa NULL.

### 9.6 Perbandingan dengan baris tertentu

**Permintaan:** karyawan yang gajinya lebih tinggi dari Ayu, di kota yang sama dengan Ayu.

```sql
SELECT name, salary
FROM employees
WHERE city   = (SELECT city   FROM employees WHERE name = 'Ayu')
  AND salary > (SELECT salary FROM employees WHERE name = 'Ayu');
-- 0 baris (di Jakarta tidak ada yang bergaji di atas 7500)
```

Hasil kosong juga jawaban yang valid. Jangan langsung panik, dan jangan langsung percaya. Periksa dengan data apakah memang seharusnya kosong.

> 📌 **Wajib ingat (Bab 9)**
> ```sql
> -- Tertinggi ke-N
> SELECT DISTINCT salary FROM employees WHERE salary IS NOT NULL
> ORDER BY salary DESC LIMIT 1 OFFSET N-1;
> -- Tertinggi per kelompok
> WHERE salary = (SELECT MAX(salary) FROM employees e2 WHERE e2.dept_id = e.dept_id)
> -- Baris duplikat lengkap
> WHERE kolom IN (SELECT kolom FROM tabel GROUP BY kolom HAVING COUNT(*) > 1)
> -- Kelompok di atas rata-rata total
> HAVING AVG(x) > (SELECT AVG(x) FROM tabel)
> ```

## Bab 10: Memilih alat yang tepat

| Kebutuhan | Alat terbaik | Alasan |
| --- | --- | --- |
| Butuh kolom dari tabel lain di hasil | **JOIN** | subquery di WHERE tidak bisa menampilkan kolom tabel lain |
| Membandingkan dengan satu angka hasil agregat | **scalar subquery** | `WHERE x > (SELECT AVG ...)` |
| Filter berdasarkan daftar dari tabel lain | **IN** atau **EXISTS** | tidak menggandakan baris |
| "Tidak ada di tabel lain" | **NOT EXISTS** | aman dari NULL |
| Membandingkan dengan nilai kelompok sendiri | **correlated subquery** atau **CTE + JOIN** | CTE + JOIN dihitung sekali per kelompok |
| Agregat bertingkat, alias di WHERE | **derived table** atau **CTE** | |
| Query panjang dengan beberapa langkah | **CTE** | dibaca atas ke bawah, mudah di-debug |
| Hierarki dengan kedalaman tidak tentu | **CTE rekursif** | satu-satunya cara murni SQL |
| Peringkat, top N per kelompok, selisih antarbaris | **window function** | dibahas di [Section 7](/learn/sql/window-functions) |

## Bab 11: Strategi menulis query bertingkat

Permintaan yang membutuhkan subquery atau CTE biasanya bisa dikenali dari satu ciri: **ada nilai yang harus dihitung dulu sebelum pertanyaan utamanya bisa dijawab**.

**Langkah-langkahnya:**

| No | Pertanyaan | Hasilnya |
| --- | --- | --- |
| 1 | Apa yang ditanyakan di akhir? | query utama |
| 2 | Nilai atau daftar apa yang harus diketahui lebih dulu? | subquery atau CTE |
| 3 | Nilai itu satu angka, satu daftar, atau satu tabel? | scalar / IN / FROM atau CTE |
| 4 | Nilai itu berbeda untuk setiap baris atau kelompok? | jika ya: correlated subquery atau CTE + JOIN |
| 5 | Pertanyaannya "punya" atau "tidak punya"? | EXISTS / NOT EXISTS |
| 6 | Lebih dari dua langkah? | tulis sebagai CTE berurutan |

**Contoh permintaan:** tampilkan nama karyawan yang total penjualannya di atas rata-rata total penjualan per karyawan (hanya menghitung karyawan yang punya pesanan).

| No | Jawaban |
| --- | --- |
| 1 | daftar nama karyawan |
| 2 | (a) total penjualan setiap karyawan; (b) rata-rata dari total-total itu |
| 3 | (a) tabel; (b) satu angka |
| 4 | tidak, rata-ratanya satu untuk semua |
| 5 | bukan |
| 6 | ya, tiga langkah → CTE |

```sql
WITH total_per_karyawan AS (
  SELECT o.employee_id, SUM(o.amount) AS total
  FROM orders o
  WHERE EXISTS (SELECT 1 FROM employees e WHERE e.id = o.employee_id)
  GROUP BY o.employee_id
),
rata AS (
  SELECT AVG(total) AS rata_total
  FROM total_per_karyawan
)
SELECT e.name, t.total
FROM total_per_karyawan t
JOIN employees e ON e.id = t.employee_id
WHERE t.total > (SELECT rata_total FROM rata);
-- Andi, 1000   (rata-rata: (1000 + 700 + 400) ÷ 3 = 700)
```

**Kamus kata permintaan:**

| Kata di permintaan | Alat |
| --- | --- |
| "di atas/di bawah rata-rata" | scalar subquery `> (SELECT AVG ...)` |
| "di atas rata-rata **kelompoknya**/kotanya/departemennya" | correlated subquery atau CTE + JOIN |
| "yang paling", "tertinggi" + **siapa orangnya** | `= (SELECT MAX ...)` |
| "tertinggi di setiap/masing-masing" | correlated `MAX` atau CTE + JOIN (atau window, [Section 7](/learn/sql/window-functions)) |
| "tertinggi kedua/ketiga/ke-N" | `LIMIT 1 OFFSET N-1` atau correlated COUNT DISTINCT |
| "yang punya/pernah" | EXISTS |
| "yang tidak punya/belum pernah" | NOT EXISTS |
| "persentase dari total" | `* 100.0 / (SELECT COUNT(*) ...)` |
| "rata-rata dari jumlah per ...", "total dari rata-rata ..." | derived table atau CTE (agregasi dua tingkat) |
| "semua bawahan", "seluruh atasan", "semua level" | CTE rekursif |

## Bab 12: Ringkasan satu halaman

### Bentuk dan lokasi subquery

| Bentuk | Lokasi | Contoh |
| --- | --- | --- |
| Scalar | WHERE, SELECT, HAVING | `WHERE x > (SELECT AVG(x) FROM t)` |
| List | WHERE dengan IN | `WHERE id IN (SELECT a_id FROM b)` |
| Ada/tidak | WHERE dengan EXISTS | `WHERE EXISTS (SELECT 1 FROM b WHERE b.a_id = a.id)` |
| Table | FROM | `FROM (SELECT ... GROUP BY ...) t` |
| Bernama | sebelum SELECT | `WITH t AS (SELECT ...) SELECT ... FROM t` |

### Pola wajib

```sql
-- 1. Di atas rata-rata
SELECT name FROM employees WHERE salary > (SELECT AVG(salary) FROM employees);

-- 2. Orang dengan nilai tertinggi
SELECT name FROM employees WHERE salary = (SELECT MAX(salary) FROM employees);

-- 3. Tertinggi kedua
SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees);

-- 4. Punya / tidak punya
SELECT e.name FROM employees e
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.employee_id = e.id);

-- 5. Tertinggi per kelompok (correlated)
SELECT e.name FROM employees e
WHERE e.salary = (SELECT MAX(e2.salary) FROM employees e2 WHERE e2.dept_id = e.dept_id);

-- 6. Agregasi dua tingkat
SELECT AVG(jumlah) FROM (SELECT city, COUNT(*) AS jumlah FROM employees GROUP BY city) t;

-- 7. CTE berlapis
WITH a AS (SELECT ...), b AS (SELECT ... FROM a) SELECT ... FROM b;

-- 8. CTE rekursif
WITH RECURSIVE r AS (
  SELECT id, name, 1 AS level FROM org WHERE manager_id IS NULL
  UNION ALL
  SELECT o.id, o.name, r.level + 1 FROM org o JOIN r ON o.manager_id = r.id
)
SELECT * FROM r;
```

### Dua belas aturan emas Section 5

1. Subquery selalu dalam **tanda kurung**.
2. Scalar subquery harus **≤ 1 baris**; lebih dari itu error, pakai IN.
3. Scalar subquery tanpa baris = **NULL**; query luar bisa kosong tanpa error.
4. Subquery untuk IN harus **satu kolom**.
5. **NOT IN + NULL di subquery = 0 baris.** Pakai **NOT EXISTS**.
6. EXISTS hanya TRUE/FALSE; isi SELECT tidak penting (`SELECT 1`).
7. IN dan EXISTS **tidak menggandakan baris**; JOIN bisa.
8. Correlated subquery: **alias dalam dan luar harus berbeda**; lupa korelasi = hitung seluruh tabel.
9. COUNT kosong = 0; **SUM kosong = NULL** → COALESCE.
10. Derived table **selalu diberi alias**.
11. CTE: `WITH` sekali, langkah dipisah **koma**, boleh memakai langkah sebelumnya dan dirujuk berkali-kali.
12. CTE rekursif: **awal + UNION ALL + rekursif**, wajib **syarat berhenti**.

### Perbandingan antar database

| Kebutuhan | PostgreSQL | MySQL | SQL Server |
| --- | --- | --- | --- |
| CTE (`WITH`) | ya | ya (8.0+) | ya |
| CTE rekursif | `WITH RECURSIVE` | `WITH RECURSIVE` (8.0+) | `WITH` saja |
| Alias derived table | wajib sebelum v16, opsional v16+ | wajib | wajib |
| `MATERIALIZED` pada CTE | ya (12+) | tidak | tidak |
| Deret angka siap pakai | `generate_series()` | tidak (pakai rekursif) | `GENERATE_SERIES()` (2022+) |

## Bab 13: Latihan ketelitian

Query bertingkat punya jebakan khusus: **angka pembanding yang dihitung dari kelompok yang salah**, dan **NULL yang bersembunyi di dalam subquery**. Karena subquery tidak terlihat hasilnya, kesalahan di dalamnya lebih sulit ditemukan.

Untuk setiap tugas, lakukan tiga hal:

1. Tulis query-nya dan jalankan di Supabase.
2. Periksa hasilnya dengan lima pertanyaan ketelitian, lalu catat keanehan yang kamu temukan.
3. Tulis satu pertanyaan atau catatan untuk peminta.

**Lima pertanyaan ketelitian:** ada NULL? ada nilai kembar? permintaannya bisa dibaca dua cara? ada yang seharusnya muncul tapi tidak muncul? jumlah barisnya masuk akal?

Untuk Section 5, tambahkan satu kebiasaan: **jalankan subquery-nya sendirian dulu.** Sebelum memakai `(SELECT AVG(salary) FROM employees)` di dalam query lain, jalankan bagian itu terpisah dan lihat angkanya. Kalau memakai CTE, jalankan setiap langkah satu per satu. Inilah cara paling sederhana untuk melihat apa yang tersembunyi di dalam.

### 13.1 Permintaan kerja

**Tugas 1. Pesan dari Pak Dodi (Keuangan)**
> "Siapa saja karyawan yang gajinya di atas rata-rata perusahaan?"

**Tugas 2. Pesan dari Bu Rina (HR)**
> "Siapa karyawan dengan gaji tertinggi ketiga?"

**Tugas 3. Pesan dari Mbak Sinta (tim fasilitas)**
> "Karyawan yang gajinya di atas rata-rata kotanya sendiri. Untuk kajian tunjangan per kota."

**Tugas 4. Pesan dari Bu Rina**
> "Departemen mana yang belum punya karyawan? Rekan saya pakai `NOT IN` tapi hasilnya kosong, padahal saya yakin ada."

**Tugas 5. Pesan dari Pak Dodi**
> "Siapa karyawan dengan gaji tertinggi di departemennya masing-masing?"

**Tugas 6. Pesan dari Pak Dodi**
> "Berapa rata-rata total penjualan per karyawan?"

**Tugas 7. Pesan dari Pak Dodi**
> "Departemen mana yang rata-rata gajinya di atas rata-rata perusahaan? Tampilkan nama departemennya."

**Tugas 8. Pesan dari Bu Rina**
> "Siapa saja bawahan Tono, langsung maupun tidak langsung? Pakai tabel `org`."

**Tugas 9. Pesan dari Bu Rina**
> "Siapa saja atasan Yudi, sampai ke paling atas? Urutkan dari atasan langsung."

**Tugas 10. Pesan dari Pak Dodi**
> "Berapa persen gaji setiap karyawan terhadap total gaji perusahaan?"

### 13.2 Periksa query rekanmu

**Tugas 11.** Rekanmu ingin "karyawan yang gajinya sama dengan gaji tertinggi di departemen mana pun". Query ini error. Kenapa?

```sql
SELECT name
FROM employees
WHERE salary = (SELECT MAX(salary) FROM employees GROUP BY dept_id);
```

**Tugas 12.** Rekanmu ingin daftar orang di tabel `org` yang **tidak punya bawahan**. Hasilnya kosong. Kenapa?

```sql
SELECT name
FROM org
WHERE id NOT IN (SELECT manager_id FROM org);
```

**Tugas 13.** Rekanmu ingin "karyawan yang gajinya lebih tinggi dari semua karyawan IT (departemen 2)". Hasilnya kosong, padahal Budi bergaji 9.000. Kenapa?

```sql
SELECT name
FROM employees
WHERE salary > ALL (SELECT salary FROM employees WHERE dept_id = 2);
```

### 13.3 Pembahasan

**Tugas 1**

Jalankan dulu subquery-nya sendirian:

```sql
SELECT AVG(salary) FROM employees;
-- 6857.14
```

Lalu pakai di dalam query utama:

```sql
SELECT name, salary
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees)
ORDER BY salary DESC;
```

Hasilnya 4 orang: Budi (9000), Agus (8500), Ayu (7500), Dewi (7500).

🔎 Rata-rata 6.857 dihitung dari **7 orang**, karena gaji Fajar belum tercatat. Fajar sendiri juga tidak bisa dibandingkan, sehingga ia tidak muncul di daftar, entah gajinya di atas rata-rata atau tidak.

💬 "Pak, ada 4 orang di atas rata-rata 6.857. Rata-rata itu dari 7 karyawan, karena gaji Fajar belum tercatat."

**Tugas 2**

Versi yang langsung terpikir:

```sql
SELECT name, salary
FROM employees
ORDER BY salary DESC NULLS LAST
LIMIT 1 OFFSET 2;
-- Ayu, 7500
```

🔎 "Tertinggi ketiga" bisa dibaca dua cara. Kalau artinya **orang di urutan ketiga**, jawabannya Ayu atau Dewi, dan `LIMIT` memilih salah satunya tanpa alasan, karena keduanya bergaji 7.500. Kalau artinya **nominal gaji tertinggi ketiga**, urutannya 9.000, 8.500, 7.500, dan jawabannya dua orang:

```sql
SELECT name, salary
FROM employees
WHERE salary = (
  SELECT DISTINCT salary
  FROM employees
  WHERE salary IS NOT NULL
  ORDER BY salary DESC
  LIMIT 1 OFFSET 2
);
-- Ayu dan Dewi, 7500
```

Versi kedua hampir selalu lebih tepat, karena tidak menyembunyikan orang yang seri.

💬 "Bu, nominal gaji tertinggi ketiga adalah 7.500, dimiliki dua orang: Ayu dan Dewi."

**Tugas 3**

```sql
SELECT e.name, e.city, e.salary
FROM employees e
WHERE e.salary > (
  SELECT AVG(x.salary)
  FROM employees x
  WHERE x.city = e.city
)
ORDER BY e.city, e.salary DESC;
```

Hasilnya: Budi (Bandung, rata-rata 8.750), Ayu dan Dewi (Jakarta, rata-rata 7.000).

🔎 Ada dua hal. Pertama, **Medan dan Surabaya hanya punya satu karyawan**, sehingga rata-rata kotanya sama dengan gajinya sendiri. Eko dan Citra tidak akan pernah lolos, apa pun gajinya. Untuk kajian tunjangan, kota seperti ini tidak bisa dinilai dengan cara ini. Kedua, rata-rata Jakarta dihitung dari 3 dari 4 orang.

💬 "Mbak, Medan dan Surabaya masing-masing hanya punya satu karyawan, jadi perbandingan dengan rata-rata kota tidak berarti untuk dua kota itu."

**Tugas 4**

Query rekan Bu Rina:

```sql
SELECT dept_name
FROM departments
WHERE id NOT IN (SELECT dept_id FROM employees);
-- 0 baris
```

🔎 Jalankan subquery-nya sendirian, dan kamu akan melihat penyebabnya: daftar `dept_id` berisi **NULL** milik Eko. Satu NULL di dalam `NOT IN` membuat syaratnya tidak pernah TRUE, sehingga tidak ada departemen yang lolos ([Section 2](/learn/sql/where), Bab 7.5). Bu Rina benar, Finance memang belum punya karyawan. Pakai `NOT EXISTS`, yang aman dari NULL:

```sql
SELECT d.dept_name
FROM departments d
WHERE NOT EXISTS (
  SELECT 1 FROM employees e WHERE e.dept_id = d.id
);
-- Finance
```

💬 "Bu, Ibu benar, Finance belum punya karyawan. Query sebelumnya kosong karena ada karyawan yang belum tercatat departemennya, dan itu mengacaukan NOT IN."

**Tugas 5**

```sql
SELECT e.name, e.dept_id, e.salary
FROM employees e
WHERE e.salary = (
  SELECT MAX(x.salary)
  FROM employees x
  WHERE x.dept_id = e.dept_id
)
ORDER BY e.dept_id;
```

Hasilnya 4 orang: Ayu dan Dewi (departemen 1, sama-sama 7.500), Budi (departemen 2), Citra (departemen 3).

🔎 Ada dua keanehan. Pertama, **departemen 1 punya dua orang tertinggi** karena seri. Ini justru benar, dan lebih jujur daripada memilih satu. Kedua, **Eko hilang**. Ia satu-satunya orang tanpa departemen, jadi ia tertinggi di "kelompoknya". Tapi `x.dept_id = e.dept_id` tidak pernah TRUE untuk NULL, sehingga subquery-nya mengembalikan NULL dan Eko tersaring keluar. Untuk departemen 2, Fajar juga tidak terhitung karena gajinya kosong.

💬 "Pak, Sales punya dua orang dengan gaji tertinggi yang sama. Eko tidak masuk daftar karena belum punya departemen."

**Tugas 6**

Kalimat "rata-rata total penjualan per karyawan" bisa dihitung setidaknya dua cara:

```sql
-- Cara A: hanya karyawan yang punya pesanan
SELECT ROUND(AVG(total), 2)
FROM (
  SELECT e.id, SUM(o.amount) AS total
  FROM orders o
  JOIN employees e ON e.id = o.employee_id
  GROUP BY e.id
) AS per_karyawan;
-- 700.00

-- Cara B: dibagi semua karyawan, termasuk yang tidak menjual
SELECT ROUND(SUM(o.amount) / (SELECT COUNT(*) FROM employees), 2)
FROM orders o
JOIN employees e ON e.id = o.employee_id;
-- 262.50
```

🔎 Selisihnya hampir tiga kali lipat. Cara A menjawab "orang yang menjual, rata-rata menjual berapa?". Cara B menjawab "kalau penjualan dibagi rata ke semua karyawan, masing-masing dapat berapa?". Keduanya juga **tidak memasukkan pesanan 106**, karena karyawannya tidak terdaftar.

💬 "Pak, ada dua cara menghitung: 700 kalau hanya karyawan yang menjual, atau 262,50 kalau dibagi semua karyawan. Mana yang Bapak maksud?"

**Tugas 7**

```sql
SELECT d.dept_name,
       ROUND(AVG(e.salary), 2) AS rata_rata,
       COUNT(*)                AS jumlah_karyawan,
       COUNT(e.salary)         AS gaji_tercatat
FROM employees e
JOIN departments d ON d.id = e.dept_id
GROUP BY d.id, d.dept_name
HAVING AVG(e.salary) > (SELECT AVG(salary) FROM employees)
ORDER BY rata_rata DESC;
```

| dept_name | rata_rata | jumlah_karyawan | gaji_tercatat |
| --- | --- | --- | --- |
| IT | 8750.00 | 3 | 2 |
| Sales | 7000.00 | 3 | 3 |

🔎 Rata-rata IT dihitung dari **2 dari 3 orang**. Kalau gaji Fajar nanti tercatat rendah, IT bisa saja turun. Sales lolos tipis: 7.000 melawan 6.857.

💬 "Pak, IT dan Sales. Rata-rata IT belum termasuk Fajar, dan Sales hanya sedikit di atas rata-rata."

**Tugas 8**

```sql
WITH RECURSIVE bawahan AS (
  SELECT id, name, 1 AS level
  FROM org
  WHERE manager_id = (SELECT id FROM org WHERE name = 'Tono')
  UNION ALL
  SELECT o.id, o.name, b.level + 1
  FROM org o
  JOIN bawahan b ON o.manager_id = b.id
)
SELECT * FROM bawahan;
```

| id | name | level |
| --- | --- | --- |
| 6 | Wawan | 1 |
| 7 | Yudi | 2 |

🔎 Banyak orang memulai dari baris Tono sendiri (`WHERE name = 'Tono'`), sehingga Tono ikut muncul di daftar bawahannya. Kami memulai dari bawahan langsungnya, jadi Tono tidak ikut. Kolom `level` juga membantu: Wawan bawahan langsung, Yudi bawahan tidak langsung. Satu keanehan lagi: kami mencari Tono berdasarkan nama. Kalau suatu hari ada dua orang bernama Tono, subquery itu akan error. Untuk pekerjaan sungguhan, pakai `id`.

**Tugas 9**

```sql
WITH RECURSIVE atasan AS (
  SELECT id, name, manager_id, 0 AS jarak
  FROM org
  WHERE name = 'Yudi'
  UNION ALL
  SELECT o.id, o.name, o.manager_id, a.jarak + 1
  FROM org o
  JOIN atasan a ON o.id = a.manager_id
)
SELECT name, jarak
FROM atasan
WHERE jarak > 0
ORDER BY jarak;
```

Hasilnya: Wawan (1), Tono (2), Rina (3).

🔎 Urutan "dari atasan langsung" hanya terjamin karena kita menyimpan `jarak` dan mengurutkannya. Tanpa `ORDER BY`, urutan hasil rekursif tidak dijamin, walaupun sering terlihat benar. Kami juga membuang Yudi sendiri dengan `jarak > 0`.

**Tugas 10**

```sql
SELECT name, salary,
       ROUND(100.0 * salary / (SELECT SUM(salary) FROM employees), 1) AS persen
FROM employees
ORDER BY persen DESC NULLS LAST;
```

Hasilnya diawali Budi 18,8%, Agus 17,7%, Ayu dan Dewi 15,6%, dan diakhiri Fajar NULL.

🔎 Totalnya 48.000, **tanpa gaji Fajar**. Begitu gaji Fajar tercatat, semua persentase lain akan turun. Coba juga jumlahkan semua persentase: hasilnya sekitar 100%, tapi bisa 99,9 atau 100,1 karena pembulatan satu desimal. Kalau laporan harus tepat 100%, sebutkan bahwa selisih kecil itu berasal dari pembulatan.

💬 "Pak, persentase ini dihitung dari total 48.000, belum termasuk gaji Fajar. Jumlahnya bisa sedikit meleset dari 100% karena pembulatan."

**Tugas 11**

Error *more than one row returned by a subquery used as an expression*. Subquery-nya menghasilkan satu nilai **per departemen**, yaitu beberapa baris, padahal `=` hanya bisa dibandingkan dengan satu nilai. Kalau maksudnya "sama dengan salah satu gaji tertinggi", pakai `IN`. Tapi hati-hati, maknanya jadi "sama dengan gaji tertinggi di departemen mana saja", bukan di departemennya sendiri. Untuk "tertinggi di departemennya sendiri", pakai correlated subquery seperti di Tugas 5.

**Tugas 12**

Kolom `manager_id` milik Rina bernilai **NULL**, karena ia tidak punya atasan. Daftar yang dihasilkan subquery berisi NULL, dan `NOT IN` dengan NULL tidak pernah TRUE. Pakai `NOT EXISTS`:

```sql
SELECT o.name
FROM org o
WHERE NOT EXISTS (
  SELECT 1 FROM org x WHERE x.manager_id = o.id
);
-- Umar, Vina, Yudi
```

Jebakan ini sangat sering terjadi di tabel hierarki, karena orang paling atas hampir selalu punya atasan NULL.

**Tugas 13**

Subquery-nya berisi gaji Fajar, yang NULL. `> ALL` artinya "lebih besar dari setiap nilai", dan "9.000 lebih besar dari NULL" bernilai tidak diketahui. Satu nilai tidak diketahui membuat seluruh syarat tidak pernah TRUE. Perbaikannya: buang NULL di dalam subquery dengan `WHERE dept_id = 2 AND salary IS NOT NULL`, atau bandingkan dengan `MAX`: `WHERE salary > (SELECT MAX(salary) FROM employees WHERE dept_id = 2)`. Dengan cara kedua, hasilnya tetap kosong, karena gaji tertinggi IT adalah gaji Budi sendiri. Dan itu benar: tidak ada yang bergaji lebih tinggi dari semua orang IT.

### 13.4 Menilai dirimu sendiri

| Yang dihitung | Cara menghitung |
| --- | --- |
| **Query benar** | Berapa tugas yang query-nya menghasilkan data yang tepat (dari 13) |
| **Keanehan ditemukan sendiri** | Berapa keanehan di Tugas 1-10 yang kamu catat **sebelum** membaca pembahasan |

Perhatian khusus untuk Tugas 4, 6, 12, dan 13. Tiga di antaranya adalah NULL yang bersembunyi di dalam subquery, dan satu lagi angka yang bisa dihitung dua cara. Semua bisa ditangkap dengan kebiasaan menjalankan subquery sendirian dulu.

| Hasil | Langkah berikutnya |
| --- | --- |
| Query hampir semua benar, keanehan banyak ditemukan | Siap lanjut ke [Section 6](/learn/sql/case-functions) |
| Query benar, keanehan sedikit ditemukan | Ulangi latihan besok, dan jalankan setiap subquery sendirian sebelum memakainya |
| Query banyak yang salah | Baca ulang Bab 3, 4, dan 5, lalu coba lagi |

## Bab 14: Jelaskan dengan kata-katamu

Bayangkan rekan baru di timmu bertanya hal-hal berikut. Jawab dengan suara, satu sampai tiga kalimat, tanpa melihat catatan. Setelah itu, bandingkan dengan contoh jawaban.

| Pertanyaan rekan baru | Contoh jawaban |
| --- | --- |
| "Subquery itu apa?" | Query di dalam query lain. Hasilnya dipakai oleh query luar, misalnya sebagai angka pembanding atau sebagai tabel sementara. |
| "Bentuk hasil subquery ada apa saja?" | Satu nilai (dipakai dengan `=` atau `>`), satu kolom berisi daftar (dipakai dengan `IN` atau `EXISTS`), dan tabel utuh (dipakai di FROM). |
| "Correlated subquery itu apa?" | Subquery yang merujuk kolom dari query luar, sehingga secara logika dihitung ulang untuk setiap baris luar. Contohnya membandingkan gaji dengan rata-rata kota orang itu sendiri. |
| "IN sama EXISTS bedanya apa?" | IN membandingkan nilai dengan daftar. EXISTS hanya mengecek apakah ada minimal satu baris. Untuk versi negatifnya, NOT EXISTS aman dari NULL, sedangkan NOT IN tidak. |
| "Kenapa NOT IN bisa kosong padahal harusnya ada hasilnya?" | Karena daftar dari subquery berisi NULL. Perbandingan dengan NULL tidak pernah TRUE, sehingga NOT IN tidak meloloskan apa pun. |
| "CTE itu apa?" | Subquery yang diberi nama dengan `WITH`, ditulis di awal query. Gunanya memecah query panjang menjadi langkah yang mudah dibaca dan diperiksa satu per satu. |
| "CTE sama subquery lebih cepat yang mana?" | Di PostgreSQL 12 ke atas, CTE biasa digabungkan ke query utama, jadi umumnya sama cepat. Pilih yang paling mudah dibaca. |
| "CTE rekursif dipakai buat apa?" | Untuk data bertingkat, seperti struktur organisasi atau kategori bertingkat. Ada bagian awal, lalu bagian yang mengulang dirinya sampai tidak ada baris baru. |
| "Gimana cari gaji tertinggi kedua?" | Ambil nilai unik yang tidak NULL, urutkan turun, lewati satu, ambil satu. Lalu cari siapa saja yang punya nilai itu, supaya yang seri ikut muncul. |
| "Gimana cari yang tertinggi di tiap kelompok?" | Bandingkan setiap baris dengan MAX kelompoknya lewat correlated subquery, atau pakai window function seperti RANK di [Section 7](/learn/sql/window-functions). |
| "Kapan pakai JOIN, kapan subquery?" | JOIN kalau butuh kolom dari tabel lain. EXISTS kalau hanya perlu tahu ada atau tidak. CTE kalau langkahnya banyak dan perlu dibaca orang lain. |

## Penutup

Dengan Section 5, kamu bisa menyelesaikan permintaan yang membutuhkan beberapa langkah berpikir, dan menuliskannya dengan rapi. Ini level yang membedakan orang yang bisa menulis query dengan orang yang siap diberi tanggung jawab laporan sungguhan.

**Checklist sebelum lanjut.** Pastikan kamu bisa melakukan semua ini **tanpa melihat catatan**:

- [ ] Menjelaskan tiga bentuk hasil subquery dan di mana masing-masing ditaruh.
- [ ] Menulis "di atas rata-rata", "orang dengan nilai tertinggi", dan "tertinggi kedua".
- [ ] Menjelaskan kenapa scalar subquery error jika lebih dari satu baris.
- [ ] Menulis IN dengan subquery, dan menjelaskan jebakan NOT IN dengan NULL.
- [ ] Menulis EXISTS dan NOT EXISTS untuk "punya" dan "tidak punya".
- [ ] Menulis correlated subquery untuk "di atas rata-rata kelompoknya" dan "tertinggi per kelompok".
- [ ] Memakai derived table untuk alias di WHERE dan agregasi dua tingkat.
- [ ] Menyusun query panjang dengan beberapa CTE berurutan.
- [ ] Menulis CTE rekursif untuk bawahan, atasan, dan seluruh pohon.
- [ ] Memilih antara JOIN, subquery, dan CTE dengan alasan yang jelas.
- [ ] Menjalankan setiap subquery atau langkah CTE sendirian sebelum memakainya.

**Rutinitas harian (15-20 menit):** tulis ulang delapan pola wajib di Bab 12 dari ingatan, lalu kerjakan ulang Tugas 2, 4, 6, dan 12 tanpa melihat pembahasan.

**Berikutnya, [Section 6](/learn/sql/case-functions): CASE dan fungsi.** Kamu sudah bertemu `CASE WHEN` sekilas di [Section 3](/learn/sql/group-by) untuk hitungan bersyarat, dan fungsi seperti `COALESCE`, `ROUND`, `LOWER`, dan `EXTRACT` di beberapa tempat. Di [Section 6](/learn/sql/case-functions) semuanya dipelajari dengan tuntas: logika kondisi untuk membuat kategori, mengurutkan dengan aturan khusus, fungsi teks untuk membersihkan data, fungsi angka, dan fungsi tanggal untuk menghitung umur, masa kerja, dan laporan per periode. Ini bekal penting untuk mengolah data yang berantakan di dunia nyata.

### Catatan sumber

Perilaku WITH di PostgreSQL di halaman ini (CTE seperti tabel sementara untuk satu query, dievaluasi sekali per eksekusi query induk, struktur CTE rekursif berupa bagian awal, UNION atau UNION ALL, dan bagian rekursif, proses yang sebenarnya iterasi dengan istilah dari komite standar SQL, saran melacak jalur untuk siklus, dan trik LIMIT hanya untuk pengujian) merujuk pada dokumentasi PostgreSQL bab WITH Queries (S11), dan keterangan bahwa CTE tanpa efek samping dilebur ke query utama serta opsi MATERIALIZED merujuk pada manual PostgreSQL untuk SELECT (S10); keduanya tercantum di daftar sumber halaman [Cheat Sheet](/learn/sql/cheatsheet). Perilaku NULL pada IN, NOT IN, dan perbandingan merujuk pada dokumentasi PostgreSQL bab Functions and Operators (S15). Hasil contoh dihitung dari data tabel contoh. Fakta berikut berasal dari pengetahuan umum dan belum diverifikasi ulang ke manual masing-masing: klausa `CYCLE` yang tersedia sejak PostgreSQL 14, dukungan CTE di MySQL 8.0, penulisan CTE rekursif tanpa `RECURSIVE` di SQL Server, dan `GENERATE_SERIES` di SQL Server 2022. Cek manual database yang kamu pakai bila ragu. Alias derived table yang opsional, klausa `CYCLE`, error tipe kolom pada CTE rekursif (pesan aslinya: `recursive query "..." column 2 has type character varying(50) in non-recursive term but type character varying overall`), dan perilaku ANY/ALL terhadap NULL dijalankan langsung di PostgreSQL 16.15. Penjelasan "Di balik layar" (InitPlan, SubPlan dengan `loops=8`, perubahan IN dan EXISTS menjadi Hash Join dan Hash Semi Join, CTE yang dilebur dan `MATERIALIZED`, serta Recursive Union dengan WorkTable Scan) diverifikasi langsung di PostgreSQL 16. Gaya penulisan mengikuti *Pedoman Gaya Penulisan Kursus SQL*.
