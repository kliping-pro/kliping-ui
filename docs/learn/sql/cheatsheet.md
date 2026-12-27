---
title: "Cheat Sheet"
description: "Seluruh seri dalam satu halaman: akar SQL, model relasional, urutan eksekusi, sampai jebakan yang paling sering terjadi di pekerjaan."
---

Halaman ini merangkum sepuluh section dalam satu tempat. Gunakan saat kamu sedang bekerja dan butuh mengingat sesuatu dengan cepat: bentuk penulisan, aturan NULL, jenis JOIN, atau cara membaca rencana eksekusi. Penjelasan lengkap, contoh yang dikerjakan, dan latihannya ada di section masing-masing. Setiap bagian di bawah menyebut section-nya.

Fokusnya PostgreSQL, database di balik Supabase, dengan catatan perbedaan di MySQL dan SQL Server bila penting.

## Cara membaca halaman ini

Setiap klaim penting diberi penanda, supaya kamu tahu seberapa kuat dasarnya.

| Penanda | Arti |
| --- | --- |
| ✅ [S#] | Terbaca langsung dari sumber nomor tersebut (daftar sumber di bagian 12.6) |
| 🔬 | Kami jalankan langsung di PostgreSQL 16.15 pada data latihan seri ini, dan hasilnya kami tulis apa adanya |
| 🧠 | Pengetahuan umum penyusun yang belum dicek ulang. Periksa dulu bila kritis |
| ⚠️ | Jebakan yang sering membuat hasil salah |

Dokumentasi PostgreSQL yang kami baca berasal dari beberapa versi (9.x sampai 19). Perilaku intinya stabil, tapi cek versi database-mu dengan `SELECT version();`.

### Data latihan

Semua contoh memakai tabel dari seri ini:

```sql
-- departments(id, dept_name)                          Section 1
-- employees(id, name, dept_id, salary, city, hired_at) Section 1
-- orders(id, employee_id, amount, order_date)         Section 4
-- salary_grades(grade, min_salary, max_salary)        Section 4
-- org(id, name, manager_id)                           Section 5, hierarki
-- contacts(id, full_name, email, phone)               Section 6
-- transaksi_besar(...), customers(id, nama)           Section 9, 200.000 baris
```

Keanehan yang sengaja kami tanam: Eko tanpa departemen, gaji Fajar kosong, Ayu dan Dewi bergaji sama 7.500, Finance tanpa karyawan, dan pesanan 106 milik karyawan id 9 yang tidak ada. Hampir semua jebakan di halaman ini bisa kamu lihat sendiri lewat keanehan itu.

## Daftar isi

1. Akar: sejarah dan gagasan dasar
2. Model relasional, key, dan normalisasi
3. Urutan eksekusi query
4. Dasar: SELECT, filter, NULL, agregasi
5. JOIN
6. Subquery, CTE, set operator, CASE
7. Window function
8. Mengubah data dan struktur
9. Transaksi, ACID, isolation level
10. Index dan performa
11. PostgreSQL, Supabase, dan beda dialek
12. Jebakan, penjelasan singkat, latihan, sumber

## 1. Akar: sejarah dan gagasan dasar

### 1.1 Garis waktu

| Tahun | Peristiwa | Dasar |
| --- | --- | --- |
| 1970 | E. F. Codd menerbitkan "A Relational Model of Data for Large Shared Data Banks" di Communications of the ACM 13(6), hlm. 377-387 | ✅ [S1] |
| 1971 | Codd mendefinisikan 2NF dan 3NF (laporan IBM RJ909); 1NF sudah ada sejak makalah 1970 | ✅ [S9] (sumber sekunder) |
| 1974 | Chamberlin dan Boyce menerbitkan "SEQUEL: A Structured English Query Language" (SIGFIDET '74, hlm. 249-264); sebelumnya mereka membuat SQUARE yang sulit diketik | ✅ [S2][S3] |
| 1974 | Boyce meninggal Juni 1974; Boyce-Codd Normal Form didefinisikan di tahun yang sama | ✅ [S2][S9] |
| 1975-1979 | System R di IBM San Jose; makalah Selinger dkk. (1979) menjelaskan *query optimizer* | ✅ [S7] |
| 1983 | Haerder dan Reuter menciptakan akronim ACID (ACM Computing Surveys 15(4), hlm. 287-317) | ✅ [S6][S24] |
| 1995 | Berenson dkk. mengkritik definisi isolation level ANSI SQL-92 dan mendefinisikan Snapshot Isolation | ✅ [S8] |

### 1.2 Gagasan yang membentuk SQL

- **Data independence.** Codd ingin pengguna dan program tidak terpengaruh ketika cara data disimpan berubah. Ini tujuan utama model relasional ✅ [S1]. Ia menyebut tiga ketergantungan yang ingin dihapus: urutan, index, dan jalur akses ✅ [S1].
- **Declarative, bukan procedural.** Query menjelaskan informasi apa yang dicari, bukan langkah mencarinya. Menerjemahkan query menjadi rencana eksekusi adalah tugas optimizer ✅ [S2].
- **Pengguna tidak menentukan jalur akses.** Di System R, pengguna tidak menyebut index mana yang dipakai atau urutan JOIN. Optimizer memilih rencana dengan biaya total terendah ✅ [S7]. Itulah sebabnya kamu menulis `JOIN` tanpa memikirkan urutannya.
- **"Tabel" dan kata kunci bahasa Inggris.** Chamberlin dan Boyce memakai kata "tabel" (bukan "relasi") dan kata kunci seperti SELECT, FROM, WHERE supaya mudah dibaca dan diketik ✅ [S4].
- **Nama.** SQL berasal dari SEQUEL (Structured English Query Language). Anggapan bahwa SQL berarti "Standard Query Language" tidak benar ✅ [S26].

### 1.3 Aljabar relasional ke SQL 🧠

Aljabar relasional adalah teori di balik SQL. Memahaminya membantu saat sebuah permintaan terasa membingungkan.

| Operasi | Simbol | Padanan SQL |
| --- | --- | --- |
| Selection (pilih baris) | σ | `WHERE` |
| Projection (pilih kolom) | π | daftar kolom di `SELECT` |
| Join | ⋈ | `JOIN ... ON` |
| Cartesian product | × | `CROSS JOIN` |
| Union | ∪ | `UNION` |
| Intersection | ∩ | `INTERSECT` |
| Difference | − | `EXCEPT` |
| Rename | ρ | `AS` (alias) |

⚠️ SQL berbeda dengan teorinya di dua hal. Hasil query adalah *multiset*, jadi baris kembar boleh muncul kecuali kamu memakai `DISTINCT` atau `UNION`. Urutan baris juga tidak dijamin tanpa `ORDER BY` ✅ [S10]. Codd sendiri sudah membedakan urutan penyajian dari urutan penyimpanan ✅ [S1].

## 2. Model relasional, key, dan normalisasi

Lengkapnya: [Section 1](/learn/sql/select) dan [Section 8](/learn/sql/modifying-data).

### 2.1 Istilah dasar

| Istilah | Arti |
| --- | --- |
| Tabel (*relation*) | kumpulan baris dengan kolom yang sama |
| Baris (*tuple*, *record*) | satu data |
| Kolom (*attribute*) | satu sifat dengan tipe data tertentu |
| Primary key (PK) | kolom atau gabungan kolom yang unik dan tidak NULL; **hanya satu per tabel** 🔬 |
| Foreign key (FK) | kolom yang merujuk PK tabel lain; dasar JOIN dan integritas referensial |
| Unique | nilai tidak boleh kembar, boleh lebih dari satu per tabel, dan **beberapa NULL boleh** 🔬 |
| Candidate key | kolom atau kombinasi yang memenuhi syarat menjadi PK |
| Composite key | key dari beberapa kolom |
| Surrogate key | key buatan, misalnya `id` otomatis, bukan dari data bisnis |

🔬 Kami mencobanya. Tabel dengan dua `PRIMARY KEY` ditolak: `multiple primary keys for table ... are not allowed`. Kolom `UNIQUE` menerima dua baris NULL tanpa keluhan. PRIMARY KEY menolak NULL: `null value in column "id" ... violates not-null constraint`.

### 2.2 Normalisasi

Normalisasi merapikan tabel agar data tidak berulang dan terhindar dari anomali saat menambah, mengubah, dan menghapus ✅ [S9].

| Bentuk | Syarat ringkas | Contoh pelanggaran |
| --- | --- | --- |
| 1NF | setiap sel satu nilai, tanpa daftar dalam satu kolom | `city = 'Jakarta, Bandung'` |
| 2NF | 1NF, dan setiap kolom non-key bergantung pada **seluruh** key (relevan untuk composite key) | `order_items(order_id, product_id, product_name)`: `product_name` hanya bergantung pada `product_id` |
| 3NF | 2NF, dan tidak ada kolom non-key yang bergantung pada kolom non-key lain | `employees(id, dept_id, dept_name)`: `dept_name` bergantung pada `dept_id` |
| BCNF | versi 3NF yang lebih ketat untuk beberapa candidate key yang tumpang tindih | jarang ditemui di pekerjaan sehari-hari |

Pengingat lama untuk 3NF: setiap atribut harus bergantung pada key, seluruh key, dan tidak ada yang lain selain key ✅ [S9].

Harga normalisasi 🧠: duplikasi dan anomali berkurang, tapi query butuh lebih banyak JOIN. Sistem analitik sering sengaja didenormalisasi demi kecepatan baca.

### 2.3 Constraint

```sql
CREATE TABLE staff (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       TEXT NOT NULL,
  email      TEXT UNIQUE,
  salary     NUMERIC(12,2) CHECK (salary >= 0),
  dept_id    INT REFERENCES departments(id) ON DELETE SET NULL,
  manager_id BIGINT REFERENCES staff(id),
  hired_at   DATE DEFAULT CURRENT_DATE
);
```

Opsi FK saat baris induk dihapus 🧠: `ON DELETE CASCADE` (anak ikut terhapus), `SET NULL`, `RESTRICT` / `NO ACTION` (penghapusan induk ditolak).

⚠️ Kolom FK **tidak** otomatis punya index di PostgreSQL. 🔬 Satu-satunya index di tabel `employees` adalah `employees_pkey`, walaupun `dept_id` adalah foreign key. Lihat bagian 10.

## 3. Urutan eksekusi query

Lengkapnya: [Section 1](/learn/sql/select) dan [Section 3](/learn/sql/group-by).

Urutan **menulis** berbeda dengan urutan **pemrosesan**. Memahami ini menjelaskan hampir semua error "kolom tidak dikenal" di WHERE. Urutan pemrosesan SELECT menurut dokumentasi PostgreSQL ✅ [S10]:

| Langkah | Proses | Akibatnya |
| --- | --- | --- |
| 1 | `WITH` (CTE) dihitung | CTE bisa dipakai di langkah berikutnya |
| 2 | `FROM` dan `JOIN` | tabel digabung dulu |
| 3 | `WHERE` | memfilter baris sebelum dikelompokkan; tidak bisa memakai fungsi agregat atau alias SELECT |
| 4 | `GROUP BY`, lalu `HAVING` | HAVING memfilter kelompok |
| 5 | ekspresi di daftar `SELECT` | window function juga dihitung di sini, sesudah JOIN, WHERE, GROUP BY, HAVING, dan sebelum ORDER BY ✅ [S12] |
| 6 | `DISTINCT` / `DISTINCT ON` | membuang duplikat |
| 7 | `UNION` / `INTERSECT` / `EXCEPT` | menggabungkan hasil |
| 8 | `ORDER BY` | tanpa ini urutan baris bebas ✅ [S10] |
| 9 | `LIMIT` / `OFFSET` / `FETCH FIRST` | mengambil sebagian |
| 10 | `FOR UPDATE` dan sejenisnya | mengunci baris terpilih |

Akibat yang paling sering kamu temui:

- ⚠️ Alias SELECT belum ada di WHERE. 🔬 `SELECT salary * 2 AS dobel FROM employees WHERE dobel > 10000;` gagal dengan `column "dobel" does not exist`. Bungkus dengan subquery atau CTE.
- ⚠️ `WHERE COUNT(*) > 5` salah. Pakai `HAVING COUNT(*) > 5`.
- ⚠️ Window function tidak boleh di WHERE. 🔬 Pesannya: `window functions are not allowed in WHERE`. Hitung di CTE, saring di query luar ✅ [S12].
- `ORDER BY` boleh memakai alias dan nomor kolom (`ORDER BY 2`), karena berjalan sesudah SELECT ✅ [S10].
- 🔬 PostgreSQL juga menerima alias di `GROUP BY` (`GROUP BY kota`). MySQL dan SQL Server punya aturan berbeda 🧠, jadi menulis ekspresi lengkap lebih aman lintas database.

Urutan **menulis**, untuk diingat: **S**ay **F**ine **J**ohn, **W**e **G**ot **H**ome **O**n **L**ate (SELECT, FROM, JOIN, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT).

## 4. Dasar: SELECT, filter, NULL, agregasi

Lengkapnya: [Section 1](/learn/sql/select), [Section 2](/learn/sql/where), [Section 3](/learn/sql/group-by), dan [Section 6](/learn/sql/case-functions).

### 4.1 Kerangka

```sql
SELECT   dept_id, COUNT(*) AS jumlah, AVG(salary) AS rata2
FROM     employees
WHERE    city = 'Jakarta'
GROUP BY dept_id
HAVING   COUNT(*) > 1
ORDER BY rata2 DESC
LIMIT    10;
```

Urutan lengkap sintaks SELECT di PostgreSQL: `WITH`, `SELECT [DISTINCT]`, `FROM`, `WHERE`, `GROUP BY`, `HAVING`, `WINDOW`, set operator, `ORDER BY`, `LIMIT`, `OFFSET`, lalu penguncian ✅ [S10].

### 4.2 Filter

```sql
WHERE dept_id = 3 AND salary >= 5000
WHERE city IN ('Jakarta', 'Bandung')
WHERE city NOT IN ('Jakarta')
WHERE salary BETWEEN 3000 AND 6000        -- inklusif kedua ujung
WHERE name LIKE 'A%'                      -- diawali A
WHERE name LIKE '%an'                     -- diakhiri an
WHERE name LIKE '_a%'                     -- huruf kedua 'a'
WHERE name ILIKE 'a%'                     -- tidak peka huruf besar/kecil (PostgreSQL)
WHERE dept_id IS NULL
WHERE (city = 'Jakarta' OR city = 'Bandung') AND salary > 5000
```

- `BETWEEN` inklusif di kedua ujung ✅ [S15].
- ⚠️ `AND` dikerjakan sebelum `OR`. 🔬 `TRUE OR TRUE AND FALSE` menghasilkan TRUE, karena dibaca `TRUE OR (TRUE AND FALSE)`. Pakai kurung bila mencampur keduanya.
- 🔬 `ILIKE` ada di PostgreSQL: `'Andi' ILIKE 'a%'` menghasilkan TRUE.
- ⚠️ `BETWEEN` pada tanggal dan jam. 🔬 `TIMESTAMP '2026-01-31 10:00' BETWEEN '2026-01-01' AND '2026-01-31'` menghasilkan **FALSE**: batas atasnya dibaca sebagai pukul 00.00 tanggal 31. Pakai rentang setengah terbuka: `>= '2026-01-01' AND < '2026-02-01'`.

### 4.3 NULL dan logika tiga nilai

SQL memakai logika tiga nilai: TRUE, FALSE, dan NULL yang berarti "tidak diketahui" ✅ [S15].

| a | b | a AND b | a OR b |
| --- | --- | --- | --- |
| TRUE | NULL | NULL | TRUE |
| FALSE | NULL | FALSE | NULL |
| NULL | NULL | NULL | NULL |

`NOT NULL` menghasilkan NULL ✅ [S15].

Akibat yang wajib kamu ingat:

- Perbandingan biasa dengan NULL menghasilkan NULL, bukan TRUE atau FALSE. `7 = NULL` dan `7 <> NULL` keduanya NULL ✅ [S15]. Pakai `IS NULL` / `IS NOT NULL`.
- `IS DISTINCT FROM` dan `IS NOT DISTINCT FROM` memperlakukan NULL seperti nilai biasa; dua NULL dianggap sama ✅ [S15].
- ⚠️ `NOT IN` dengan NULL. 🔬 `3 NOT IN (1, 2, NULL)` menghasilkan NULL, bukan TRUE. Di data kita, `SELECT COUNT(*) FROM employees WHERE id NOT IN (SELECT dept_id FROM employees)` menghasilkan **0**, karena `dept_id` Eko NULL. Pakai `NOT EXISTS`.
- 🔬 `COUNT(*)` menghitung semua baris, `COUNT(kolom)` melewati NULL. Di `employees`: `COUNT(*)` = 8, `COUNT(salary)` = 7.
- 🔬 `SUM`, `AVG`, `MIN`, `MAX` mengabaikan NULL. `AVG(salary)` = 6.857,14, yaitu 48.000 dibagi **7**, bukan 8.
- 🔬 `COALESCE(NULL, NULL, 3)` menghasilkan 3. `NULLIF(a, b)` menghasilkan NULL bila a = b, berguna mencegah pembagian nol: `10 / NULLIF(0, 0)` menghasilkan NULL, bukan error.
- ⚠️ 🔬 Di PostgreSQL, `ORDER BY ... DESC` meletakkan NULL **paling atas**, dan `ASC` meletakkannya paling bawah. `ORDER BY salary DESC LIMIT 1` mengembalikan **Fajar**, yang gajinya kosong. Atur dengan `NULLS LAST` atau `NULLS FIRST` ✅ [S10].

### 4.4 Agregasi

| Fungsi | Hasil |
| --- | --- |
| `COUNT(*)` | jumlah baris |
| `COUNT(kolom)` | jumlah baris yang tidak NULL |
| `COUNT(DISTINCT kolom)` | jumlah nilai unik |
| `SUM`, `AVG`, `MIN`, `MAX` | total, rata-rata, terkecil, terbesar |
| `STRING_AGG(kolom, ', ')` | gabung teks (PostgreSQL) |
| `ARRAY_AGG(kolom)` | kumpulkan jadi array (PostgreSQL) 🧠 |

```sql
-- Hitung bersyarat (PostgreSQL)
SELECT COUNT(*) FILTER (WHERE city = 'Jakarta') AS jakarta,
       COUNT(*) FILTER (WHERE city = 'Bandung') AS bandung
FROM employees;
-- 🔬 jakarta 4, bandung 2

-- Setara lintas database
SELECT SUM(CASE WHEN city = 'Jakarta' THEN 1 ELSE 0 END) AS jakarta
FROM employees;

-- 🔬 STRING_AGG dengan urutan
SELECT STRING_AGG(name, ', ' ORDER BY name) FROM employees WHERE dept_id = 1;
-- Andi, Ayu, Dewi
```

Aturan GROUP BY: setiap kolom di SELECT harus ada di GROUP BY atau dibungkus fungsi agregat. PostgreSQL mengizinkan pengecualian bila yang dikelompokkan adalah primary key 🧠.

WHERE memfilter baris sebelum pengelompokan, HAVING memfilter kelompok sesudahnya ✅ [S10].

### 4.5 Fungsi sehari-hari (PostgreSQL)

```sql
-- Teks
UPPER(x), LOWER(x), LENGTH(x), TRIM(x), SUBSTRING(x, 1, 3), x || y, CONCAT(x, y)
REPLACE(x, 'a', 'b'), SPLIT_PART(x, ',', 1), POSITION('a' IN x)

-- Angka
ROUND(x, 2), CEIL(x), FLOOR(x), ABS(x), x % y

-- Tanggal dan waktu
CURRENT_DATE, NOW()
DATE_TRUNC('month', order_date)          -- potong ke awal bulan
EXTRACT(YEAR FROM order_date)
order_date + INTERVAL '7 days'
AGE(DATE '2026-01-01', hired_at)
TO_CHAR(order_date, 'YYYY-MM')

-- Konversi
salary::int,  CAST(salary AS INT)
```

⚠️ 🔬 Pembagian bilangan bulat membuang pecahan: `1/2` = 0, `7/2` = 3, `-7/2` = -3 (dipotong ke arah nol). `1.0/2` = 0,5. Pakai angka desimal atau cast bila butuh pecahan.

## 5. JOIN

Lengkapnya: [Section 4](/learn/sql/join).

```sql
SELECT e.name, d.dept_name
FROM employees e
INNER JOIN departments d ON e.dept_id = d.id;
```

| JOIN | Hasil | Contoh penggunaan |
| --- | --- | --- |
| `INNER JOIN` | hanya baris yang cocok di kedua sisi | karyawan yang punya departemen |
| `LEFT JOIN` | semua baris kiri; kolom kanan NULL bila tidak cocok | semua karyawan, termasuk Eko |
| `RIGHT JOIN` | semua baris kanan | jarang dipakai; tulis ulang menjadi LEFT |
| `FULL JOIN` | semua baris dari kedua sisi | audit data yang tidak cocok dua arah |
| `CROSS JOIN` | setiap baris kiri dikali setiap baris kanan | membuat kombinasi |
| Self join | tabel digabung dengan dirinya sendiri | karyawan dan atasannya (`org`) |

Sintaks FROM di PostgreSQL mengenal `INNER`, `LEFT`, `RIGHT`, `FULL`, `CROSS`, `NATURAL`, klausa `ON`, `USING`, serta `LATERAL` ✅ [S10]. Tanpa kurung, JOIN bersarang dari kiri ke kanan, dan JOIN mengikat lebih kuat daripada koma di FROM ✅ [S10].

### Pola yang paling sering dipakai

```sql
-- 1. Anti-join: departemen tanpa karyawan
SELECT d.dept_name
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
WHERE e.id IS NULL;
-- 🔬 Finance

-- 2. Self join: orang dan atasannya
SELECT o.name AS orang, m.name AS atasan
FROM org o
LEFT JOIN org m ON o.manager_id = m.id;

-- 3. Hitung per departemen termasuk yang kosong
SELECT d.dept_name, COUNT(e.id) AS jumlah     -- COUNT(e.id), bukan COUNT(*)
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
GROUP BY d.dept_name;

-- 4. USING bila nama kolom sama di kedua tabel
SELECT * FROM orders JOIN payments USING (order_id);
```

### Jebakan JOIN

- ⚠️ 🔬 Filter tabel kanan di `WHERE` pada LEFT JOIN mengubahnya menjadi INNER JOIN. `employees LEFT JOIN orders ... WHERE o.amount > 300` menghasilkan **3** baris. Dengan syarat itu dipindah ke `ON`, hasilnya **8** baris: semua karyawan tetap muncul.
- ⚠️ Relasi satu-ke-banyak menggandakan baris kiri. `SUM` atau `AVG` sesudah JOIN bisa menghitung ganda. 🔬 Rata-rata gaji Sales menjadi 6.600, bukan 7.000, setelah JOIN ke `orders`, karena Andi punya tiga pesanan ([Section 10](/learn/sql/ready-for-work), Tugas 9). Ringkas dulu di subquery atau CTE, baru gabungkan.
- ⚠️ INNER JOIN diam-diam membuang baris tanpa pasangan. 🔬 Total penjualan per karyawan 2.100, padahal total semua pesanan 2.200: pesanan 106 hilang.
- JOIN tanpa syarat yang benar menghasilkan produk kartesian, dan barisnya meledak.
- Kolom bernama sama di dua tabel harus diberi alias tabel (`e.id`, `d.id`).
- `JOIN` polos berarti `INNER JOIN`.

## 6. Subquery, CTE, set operator, CASE

Lengkapnya: [Section 5](/learn/sql/subquery-cte) dan [Section 6](/learn/sql/case-functions).

### 6.1 Subquery

```sql
-- Di WHERE
SELECT name, salary FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees);

-- Di FROM (alias wajib) ✅ [S10]
SELECT t.dept_id, t.rata2
FROM (SELECT dept_id, AVG(salary) AS rata2 FROM employees GROUP BY dept_id) t
WHERE t.rata2 > 6000;

-- Scalar subquery di SELECT
SELECT name, salary - (SELECT AVG(salary) FROM employees) AS selisih FROM employees;

-- Correlated subquery: tertinggi di departemennya
SELECT name, dept_id, salary
FROM employees e
WHERE salary = (SELECT MAX(salary) FROM employees WHERE dept_id = e.dept_id);

-- EXISTS (aman terhadap NULL)
SELECT d.dept_name FROM departments d
WHERE EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.id);
```

Sub-SELECT di FROM harus dalam kurung dan wajib punya alias ✅ [S10].

### 6.2 CTE (WITH)

CTE memberi nama pada subquery supaya query panjang terbaca berurutan ✅ [S11]. Dokumentasi menggambarkannya seperti tabel sementara yang hidup hanya untuk satu query ✅ [S11].

```sql
WITH rata AS (
  SELECT dept_id, AVG(salary) AS rata2
  FROM employees
  GROUP BY dept_id
), tinggi AS (
  SELECT e.*, r.rata2
  FROM employees e JOIN rata r USING (dept_id)
  WHERE e.salary > r.rata2
)
SELECT name, salary, rata2 FROM tinggi;
```

- Query di WITH dievaluasi sekali per eksekusi query induk, walaupun dirujuk berkali-kali ✅ [S11].
- Bagian WITH bisa berisi INSERT, UPDATE, DELETE (dengan `RETURNING`), tapi hanya di WITH yang menempel pada statement paling atas ✅ [S11].
- Sejak PostgreSQL 12, CTE tanpa efek samping dan tidak rekursif biasanya digabung (*inlined*) ke query utama; `MATERIALIZED` / `NOT MATERIALIZED` mengaturnya ✅ [S10]. 🔬 Tanpa kata kunci, `WITH x AS (SELECT * FROM employees) SELECT * FROM x WHERE id = 1` dijalankan sebagai Index Scan langsung pada `employees_pkey`. Dengan `MATERIALIZED`, rencananya berubah menjadi CTE Scan atas seluruh tabel. Pada versi lama, CTE selalu menjadi penghalang optimasi ✅ [S11].

Memindahkan baris dengan CTE yang mengubah data ✅ [S11]:

```sql
WITH moved AS (
  DELETE FROM orders WHERE order_date < '2025-01-01' RETURNING *
)
INSERT INTO orders_archive SELECT * FROM moved;
```

### 6.3 CTE rekursif (hierarki)

Bentuk umumnya: bagian awal, lalu `UNION` atau `UNION ALL`, lalu bagian rekursif yang merujuk dirinya sendiri ✅ [S11]. Pelaksanaannya sebenarnya iterasi; istilah RECURSIVE berasal dari komite standar SQL ✅ [S11].

```sql
-- Semua bawahan (langsung dan tidak langsung) dari Tono (id 3)
WITH RECURSIVE bawahan AS (
  SELECT id, name, manager_id, 0 AS level
  FROM org WHERE id = 3
  UNION ALL
  SELECT o.id, o.name, o.manager_id, b.level + 1
  FROM org o JOIN bawahan b ON o.manager_id = b.id
)
SELECT * FROM bawahan;
-- 🔬 Tono (0), Wawan (1), Yudi (2)
```

⚠️ Bila data punya siklus, query bisa berputar tanpa henti. Dokumentasi menyarankan melacak jalur, yaitu array id yang sudah dikunjungi, dan menyebut trik `LIMIT` di query induk hanya untuk menguji ✅ [S11]. 🔬 PostgreSQL 14 ke atas punya klausa `CYCLE`: `... ) CYCLE id SET ada_siklus USING jalur SELECT ...` menandai baris yang mengulang dan menghentikan putarannya.

### 6.4 UNION, INTERSECT, EXCEPT

| Operator | Hasil |
| --- | --- |
| `UNION` | gabungan, duplikat dibuang |
| `UNION ALL` | gabungan, duplikat dipertahankan (lebih cepat) |
| `INTERSECT` | baris yang ada di kedua hasil |
| `EXCEPT` | baris hasil pertama yang tidak ada di hasil kedua (`MINUS` di Oracle) |

Sintaksnya: `... { UNION | INTERSECT | EXCEPT } [ ALL | DISTINCT ] ...` ✅ [S10]. Jumlah dan tipe kolom kedua query harus cocok 🧠, dan 🔬 nama kolom hasil diambil dari query pertama.

### 6.5 CASE WHEN

```sql
SELECT name, salary,
  CASE
    WHEN salary >= 8000 THEN 'Tinggi'
    WHEN salary >= 5000 THEN 'Sedang'
    ELSE 'Rendah'
  END AS kategori
FROM employees;
```

- 🔬 Tanpa `ELSE`, baris yang tidak cocok mendapat NULL.
- ⚠️ 🔬 **ELSE juga menangkap NULL.** Dengan query di atas, Fajar, yang gajinya kosong, masuk kategori **Rendah**. Gajinya tidak diketahui, bukan rendah. Tambahkan `WHEN salary IS NULL THEN 'Belum tercatat'` di baris pertama.

## 7. Window function

Lengkapnya: [Section 7](/learn/sql/window-functions).

Window function menghitung sesuatu lintas baris yang berkaitan dengan baris saat ini, tanpa meringkas barisnya; semua baris asli tetap muncul ✅ [S12]. Fungsi agregat biasa (`SUM`, `AVG`, `COUNT`, `MIN`, `MAX`) juga bisa menjadi window function bila diikuti `OVER` ✅ [S12].

```sql
fungsi() OVER (
  PARTITION BY kolom_grup      -- opsional: bagi menjadi kelompok
  ORDER BY kolom_urut          -- opsional: urutan di dalam kelompok
  ROWS BETWEEN ... AND ...     -- opsional: bingkai (frame)
)

-- Bisa diberi nama dan dipakai ulang
SELECT name, salary,
       RANK() OVER w AS rk, SUM(salary) OVER w AS total
FROM employees
WINDOW w AS (PARTITION BY dept_id ORDER BY salary DESC);
```

Klausa `WINDOW` bagian dari sintaks SELECT ✅ [S10].

### 7.1 Fungsi bawaan ✅ [S12]

| Fungsi | Arti |
| --- | --- |
| `row_number()` | nomor baris dalam partisi, mulai 1 |
| `rank()` | peringkat dengan loncatan; sama dengan `row_number` baris pertama dari kelompok kembar |
| `dense_rank()` | peringkat tanpa loncatan; menghitung kelompok kembar |
| `percent_rank()` | (rank - 1) / (jumlah baris - 1) |
| `cume_dist()` | (baris sebelum atau kembar dengan baris ini) / jumlah baris |
| `ntile(n)` | membagi partisi menjadi n kelompok sama besar |
| `lag(nilai [, offset [, default]])` | nilai dari baris `offset` sebelum baris ini; default bila tidak ada |
| `lead(...)` | seperti lag, tapi ke baris sesudahnya |
| `first_value`, `last_value`, `nth_value(nilai, n)` | nilai pertama, terakhir, ke-n di bingkai jendela |

🔬 Tiga fungsi peringkat pada gaji karyawan kita (Fajar disaring karena NULL):

| name | salary | ROW_NUMBER | RANK | DENSE_RANK |
| --- | --- | --- | --- | --- |
| Budi | 9000 | 1 | 1 | 1 |
| Agus | 8500 | 2 | 2 | 2 |
| Dewi | 7500 | 3 | 3 | 3 |
| Ayu | 7500 | 4 | 3 | 3 |
| Andi | 6000 | 5 | 5 | 4 |
| Citra | 5000 | 6 | 6 | 5 |
| Eko | 4500 | 7 | 7 | 6 |

⚠️ `ROW_NUMBER` menaruh Dewi di atas Ayu, padahal gaji keduanya sama. Pilihannya sembarang dan bisa berubah. Tambahkan penentu urutan (`ORDER BY salary DESC, name`), atau pakai `RANK` bila semua yang sama harus muncul.

### 7.2 Bingkai (frame) dan jebakannya

Fungsi peringkat bergantung pada `ORDER BY` di dalam `OVER`; baris yang sama menurut urutan itu disebut *peers* ✅ [S12]. Bila ada `ORDER BY`, bingkai bawaan membentang dari awal partisi sampai peer terakhir dari baris saat ini ✅ [S12]. Akibatnya:

- ⚠️ `last_value` dengan bingkai bawaan memberi hasil yang tidak berguna ✅ [S12]. 🔬 `LAST_VALUE(name) OVER (ORDER BY salary)` mengembalikan nama baris itu sendiri (Eko untuk Eko, Citra untuk Citra), atau baris kembar terakhirnya (Ayu mendapat Dewi, karena gaji keduanya sama). Dengan `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`, hasilnya Budi untuk semua baris.
- ⚠️ 🔬 Total berjalan bawaan memberi nilai sama untuk baris kembar. `SUM(salary) OVER (ORDER BY salary)` memberi Ayu **dan** Dewi 30.500 sekaligus. Untuk total per baris, tulis `ORDER BY salary, id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`: Ayu 23.000, Dewi 30.500.
- ⚠️ 🔬 `LAG ... IGNORE NULLS` dari standar SQL **belum didukung** di PostgreSQL 16: `syntax error at or near "NULLS"`. Dokumentasi versi 9.5 juga menyebut LAG dan LEAD selalu "respect nulls" ✅ [S12]. Cek ulang di versi yang lebih baru.

### 7.3 Pola yang sering dipakai

```sql
-- Top N per kelompok (window tidak boleh di WHERE, jadi bungkus CTE)
WITH r AS (
  SELECT name, dept_id, salary,
         DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST) AS rk
  FROM employees
)
SELECT * FROM r WHERE rk <= 2;

-- Selisih dengan periode sebelumnya
SELECT bulan, total,
       total - LAG(total) OVER (ORDER BY bulan) AS selisih
FROM (SELECT DATE_TRUNC('month', order_date) AS bulan, SUM(amount) AS total
      FROM orders GROUP BY 1) t;

-- Total berjalan per karyawan
SELECT employee_id, order_date, amount,
       SUM(amount) OVER (PARTITION BY employee_id ORDER BY order_date, id
                         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS berjalan
FROM orders;

-- Rata-rata bergerak 7 baris
AVG(amount) OVER (ORDER BY order_date ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)

-- Hapus duplikat, sisakan satu (lihat Section 8 untuk versi yang aman)
WITH x AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY LOWER(TRIM(email)) ORDER BY id) AS rn
  FROM kontak_impor
)
DELETE FROM kontak_impor WHERE id IN (SELECT id FROM x WHERE rn > 1);

-- Satu baris per kelompok (khusus PostgreSQL) ✅ DISTINCT ON ada di sintaks SELECT [S10]
SELECT DISTINCT ON (dept_id) dept_id, name, salary
FROM employees
ORDER BY dept_id, salary DESC NULLS LAST, name;
-- 🔬 Sales: Ayu (Dewi tersingkir karena urutan nama), IT: Budi, HR: Citra, NULL: Eko

-- Gaps and islands: karyawan dengan pesanan 3 hari berturut-turut
-- 🔬 Berjalan; di data kita 0 baris, karena tidak ada pesanan tiga hari berturut-turut
WITH d AS (SELECT DISTINCT employee_id, order_date AS tgl FROM orders),
g AS (
  SELECT employee_id, tgl,
         tgl - (ROW_NUMBER() OVER (PARTITION BY employee_id ORDER BY tgl))::int AS grp
  FROM d
)
SELECT employee_id FROM g GROUP BY employee_id, grp HAVING COUNT(*) >= 3;
```

🔬 Trik gaps and islands bekerja karena tanggal dikurangi bilangan bulat menghasilkan tanggal: `DATE '2025-01-05' - 2` = `2025-01-03`. Tanggal yang berurutan, dikurangi nomor urutnya, menghasilkan tanggal yang sama.

## 8. Mengubah data dan struktur

Lengkapnya: [Section 8](/learn/sql/modifying-data).

### 8.1 Peta risiko

| Perintah | Efek | Risiko |
| --- | --- | --- |
| `SELECT`, `EXPLAIN` | membaca | aman, kecuali `EXPLAIN ANALYZE` pada UPDATE/DELETE (bagian 10) |
| `INSERT` | menambah baris | rendah |
| `UPDATE ... WHERE`, `DELETE ... WHERE` | mengubah atau menghapus baris tertentu | sedang |
| `UPDATE` / `DELETE` tanpa `WHERE` | mengenai semua baris | tinggi |
| `TRUNCATE` | mengosongkan tabel | tinggi |
| `ALTER TABLE ... DROP COLUMN` | kolom dan isinya hilang | tinggi |
| `DROP TABLE` / `DROP DATABASE` | struktur dan data hilang | sangat tinggi |

### 8.2 DML

```sql
-- Berlatih di salinan emp_latihan (Section 8), jangan di employees:
-- tabel employees dipakai semua latihan seri ini.
INSERT INTO emp_latihan (id, name, dept_id, salary)
VALUES (9, 'Gita', 4, 7000), (10, 'Hadi', 3, 6500)
RETURNING id;                                     -- RETURNING ✅ [S11]

-- Upsert (PostgreSQL)
INSERT INTO emp_latihan (id, name, salary) VALUES (1, 'Andi', 6500)
ON CONFLICT (id) DO UPDATE SET salary = EXCLUDED.salary;

UPDATE emp_latihan SET salary = salary * 1.1 WHERE dept_id = 2;

-- UPDATE dengan data dari tabel lain (PostgreSQL)
UPDATE emp_latihan e SET dept_id = d.id
FROM departments d WHERE d.dept_name = 'Finance' AND e.id = 7;

DELETE FROM emp_latihan WHERE id = 10;
DELETE FROM emp_latihan e USING departments d WHERE e.dept_id = d.id AND d.dept_name = 'X';
```

⚠️ Pakai kunci (`id`), bukan nama, untuk menunjuk baris yang diubah. Nama tidak dijamin unik.

### 8.3 DDL

```sql
CREATE TABLE products (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  price NUMERIC(10,2) CHECK (price >= 0),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE products ADD COLUMN stock INT DEFAULT 0;
ALTER TABLE products RENAME COLUMN stock TO qty;
ALTER TABLE products DROP COLUMN qty;
TRUNCATE TABLE products;
DROP TABLE IF EXISTS products;
```

### 8.4 DELETE, TRUNCATE, DROP

| | Menghapus | WHERE | Bisa dibatalkan di PostgreSQL? | Catatan |
| --- | --- | --- | --- | --- |
| `DELETE` | baris tertentu | ya | ya | lebih lambat pada tabel besar |
| `TRUNCATE` | semua baris, struktur tetap | tidak | 🔬 ya, di dalam transaksi | cepat |
| `DROP` | seluruh tabel | tidak | 🔬 ya, di dalam transaksi | struktur hilang |

🔬 Kami mencobanya: `BEGIN; TRUNCATE coba; ROLLBACK;` dan `BEGIN; DROP TABLE coba; ROLLBACK;` sama-sama mengembalikan keempat baris. Ini karena PostgreSQL mendukung DDL di dalam transaksi. MySQL tidak 🧠, jadi jangan mengandalkannya di sana.

### 8.5 Kebiasaan keselamatan

1. Tulis `SELECT` dengan `WHERE` yang sama dulu, lalu cek jumlah dan isi barisnya.
2. Baru ganti kata pertamanya menjadi `UPDATE` atau `DELETE`.
3. Bungkus transaksi: `BEGIN; ...; SELECT ...;` lalu `COMMIT;` atau `ROLLBACK;`.
4. Cek pesan `UPDATE n` sebelum COMMIT.
5. Jangan berlatih di production. Buat cadangan sebelum perubahan besar, dan pakai akun dengan hak seminimal mungkin 🧠.

## 9. Transaksi, ACID, isolation level

Lengkapnya: [Section 8](/learn/sql/modifying-data).

### 9.1 ACID

| Huruf | Arti | Dasar |
| --- | --- | --- |
| A, Atomicity | semua langkah berhasil, atau semuanya dibatalkan | makalah aslinya menyebut semua aksi tercermin di database atau tidak sama sekali ✅ [S6] |
| C, Consistency | transaksi yang berhasil menjaga aturan validitas yang sudah dideklarasikan | ✅ [S24]; berbeda dengan "consistency" di teorema CAP ✅ [S24] |
| I, Isolation | transaksi bersamaan tidak saling mengganggu | |
| D, Durability | setelah COMMIT, data tetap ada walau sistem mati | ✅ [S24] |

Jim Gray menyebut atomicity, consistency, dan durability. Haerder dan Reuter menamai akronim ACID pada 1983 dengan menambahkan isolation ✅ [S24].

```sql
BEGIN;
UPDATE rekening SET saldo = saldo - 100 WHERE id = 1;
UPDATE rekening SET saldo = saldo + 100 WHERE id = 2;
COMMIT;      -- atau ROLLBACK;
```

🔬 `SAVEPOINT nama; ... ROLLBACK TO nama;` membatalkan sebagian transaksi. Kami mengubah dua departemen, membuat savepoint di antaranya, lalu `ROLLBACK TO`: perubahan pertama tetap, perubahan kedua batal.

### 9.2 Isolation level di PostgreSQL ✅ [S14]

| Level | Perilaku |
| --- | --- |
| `READ COMMITTED` (bawaan) | tiap statement hanya melihat baris yang sudah di-commit sebelum statement itu mulai |
| `REPEATABLE READ` | semua statement dalam transaksi melihat snapshot sejak statement pertama |
| `SERIALIZABLE` | bila pola baca-tulis tidak mungkin terjadi pada eksekusi satu per satu, salah satu transaksi dibatalkan dengan error serialization failure |
| `READ UNCOMMITTED` | diperlakukan sebagai `READ COMMITTED` di PostgreSQL |

- Bawaan di standar SQL adalah SERIALIZABLE, tapi bawaan PostgreSQL adalah READ COMMITTED ✅ [S14]. 🔬 `SHOW default_transaction_isolation;` menghasilkan `read committed`.
- Isolation level harus diset sebelum query pertama dalam transaksi ✅ [S14]. 🔬 Kalau terlambat: `SET TRANSACTION ISOLATION LEVEL must be called before any query`.

```sql
BEGIN;
SET TRANSACTION ISOLATION LEVEL REPEATABLE READ;
-- ...
COMMIT;
```

Fenomena yang dicegah per level, menurut tabel di dokumentasi PostgreSQL ✅ [S14b]:

| Level | Dirty read | Nonrepeatable read | Phantom read | Serialization anomaly |
| --- | --- | --- | --- | --- |
| Read uncommitted | boleh menurut standar, tidak di PG | mungkin | mungkin | mungkin |
| Read committed | tidak | mungkin | mungkin | mungkin |
| Repeatable read | tidak | tidak | boleh menurut standar, tidak di PG | mungkin |
| Serializable | tidak | tidak | tidak | tidak |

Makalah Berenson dkk. (1995) menunjukkan bahwa definisi ANSI berbasis tiga fenomena itu ambigu dan tidak mencakup beberapa level yang populer. Mereka mendefinisikan Snapshot Isolation, yang menghindari fenomena ANSI tapi tidak serializable, karena masih mengizinkan *write skew* ✅ [S8][S8b]. Aplikasi harus siap mengulang transaksi yang gagal karena serialization failure ✅ [S14].

## 10. Index dan performa

Lengkapnya, dengan rencana eksekusi nyata pada tabel 200.000 baris: [Section 9](/learn/sql/indexes-explain).

### 10.1 Konsep

Index mempercepat pencarian dengan membuat database tidak perlu membaca seluruh tabel. Codd sudah menyebut index sebagai komponen yang mempercepat query dan update tertentu, tapi memperlambat penambahan dan penghapusan ✅ [S1].

```sql
CREATE INDEX idx_emp_dept ON employees (dept_id);
CREATE UNIQUE INDEX idx_staff_email ON staff (email);
CREATE INDEX idx_trx_cust_tgl ON transaksi_besar (customer_id, created_at);   -- multikolom
CREATE INDEX idx_trx_email_lower ON transaksi_besar (LOWER(email));           -- expression
CREATE INDEX idx_trx_batal ON transaksi_besar (created_at) WHERE status = 'batal';  -- partial ✅ [S18]
CREATE INDEX idx_trx_email_pola ON transaksi_besar (email text_pattern_ops);  -- LIKE 'awalan%'
```

Jenis lain di PostgreSQL (GIN, GiST, BRIN, Hash) cocok untuk JSONB, teks penuh, geometri, atau data waktu yang sangat besar 🧠.

### 10.2 Kapan index terpakai dan kapan tidak

- Paling berguna untuk kolom di `WHERE`, `JOIN ... ON`, dan `ORDER BY`, dengan syarat yang **selektif** (sedikit baris).
- WHERE yang ditulis ceroboh membuat database memindai sebagian besar index; ini sumber utama query lambat ✅ [S16].
- 🔬 Fungsi pada kolom yang difilter mematikan index biasa. `WHERE LOWER(email) = ...` menjadi Seq Scan (45,7 ms) sampai dibuat expression index (0,08 ms) ✅ [S16].
- 🔬 Tanggal: `created_at::date = ...` menjadi Seq Scan; rentang `>= ... AND < ...` memakai index.
- 🔬 `LIKE '%akhiran'` tidak bisa memakai B-tree. `LIKE 'awalan%'` hanya bisa dengan collation `C` atau index `text_pattern_ops`.
- 🔬 Tipe tidak cocok punya dua wajah. Kolom TEXT dibandingkan dengan angka (`dept_name = 1`) langsung **error**: `operator does not exist: text = integer`. Kolom INT dibandingkan dengan desimal (`customer_id = 123.0`) diam-diam mengubah **kolomnya** menjadi numeric, dan index tidak terpakai tanpa pesan apa pun ✅ [S16].
- Multikolom `(a, b)`: kolom yang paling sering dipakai di WHERE di kiri ✅ [S18]. Di MySQL, index multikolom hanya dipakai bila filter membentuk *leftmost prefix* ✅ [S17]. 🔬 Di PostgreSQL, urutan terbalik `(created_at, customer_id)` menyentuh 230 halaman untuk query yang cukup 7 halaman dengan `(customer_id, created_at)`.
- 🔬 Index memperlambat penulisan: INSERT 200.000 baris butuh 0,64 detik tanpa index, 3,84 detik dengan enam index ✅ [S1][S16].

### 10.3 EXPLAIN

```sql
EXPLAIN SELECT * FROM transaksi_besar WHERE customer_id = 123;
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM transaksi_besar WHERE customer_id = 123;
```

Dari dokumentasi PostgreSQL ✅ [S13]:

- Rencana berbentuk pohon. Node paling bawah adalah *scan node*: sequential scan, index scan, dan bitmap index scan.
- Setiap node menampilkan perkiraan biaya (cost), jumlah baris (rows), dan lebar baris (width).
- Biaya sequential scan dihitung dari jumlah halaman dikali `seq_page_cost` ditambah jumlah baris dikali `cpu_tuple_cost`. 🔬 Pada `transaksi_besar`: 2.062 × 1 + 200.000 × 0,01 + 200.000 × 0,0025 (pemeriksaan WHERE) = 4.562, cocok persis dengan rencananya.
- Dengan syarat yang sangat selektif, planner memilih index scan atau bitmap heap scan; tanpa WHERE, ia memilih seq scan.
- Statistik berasal dari sampel acak yang diperbarui `ANALYZE`. 🔬 Setelah impor 50.000 baris tanpa ANALYZE, perkiraannya 1 baris; sesudah ANALYZE, 50.458.
- `EXPLAIN` hanya menampilkan rencana; `ANALYZE` benar-benar menjalankan query. Untuk UPDATE dan DELETE, bungkus dengan `BEGIN; EXPLAIN ANALYZE ...; ROLLBACK;` ✅ [S13].
- 🔬 Seq Scan tidak selalu buruk. Status `selesai` (90% baris) sengaja dibaca dengan Seq Scan walaupun ada index.

Alasan mendasarnya: SQL tidak menentukan jalur akses. Optimizer menghitung biaya beberapa rencana, lalu memilih yang terendah ✅ [S7].

### 10.4 Kebiasaan menulis query efisien

1. Sebut kolom yang dibutuhkan; hindari `SELECT *` di production.
2. Saring sedini mungkin; ringkas sebelum JOIN bila bisa.
3. Pakai `UNION ALL` bila duplikat tidak masalah.
4. Pakai `LIMIT` saat menjelajah tabel besar.
5. Pakai `EXISTS` untuk memeriksa keberadaan.
6. Hindari fungsi pada kolom yang difilter, atau buat expression index.
7. Beri index pada kolom JOIN; PostgreSQL tidak membuatnya otomatis untuk FK 🔬.
8. Jalankan `ANALYZE` setelah perubahan besar ✅ [S13].
9. Pagination data besar: keyset (`WHERE (tgl, id) < (:tgl, :id)`), bukan OFFSET besar. 🔬 OFFSET 100.000 membaca 100.020 baris; keyset membaca 20.

## 11. PostgreSQL, Supabase, dan beda dialek

### 11.1 Hal khas PostgreSQL

```sql
'2026-01-01'::date                      -- cast
data->>'nama'                           -- JSONB: ambil sebagai teks 🧠
data->'alamat'->>'kota'                 -- JSONB bersarang 🧠
INSERT ... RETURNING id;                -- ✅ [S11]
SELECT DISTINCT ON (kolom) ...;         -- ✅ [S10]
SELECT generate_series(1, 10);          -- deret angka atau tanggal (dipakai di Section 9)
ILIKE, COUNT(*) FILTER (WHERE ...), STRING_AGG, ARRAY_AGG
```

### 11.2 Supabase

- Supabase memakai Postgres, dan Row Level Security (RLS) untuk aturan akses yang berjalan di dalam database ✅ [S19].
- Policy menempel pada tabel dan dijalankan setiap kali tabel diakses ✅ [S19].
- Tabel yang dibuat lewat Dashboard punya RLS aktif secara bawaan; tabel yang dibuat lewat SQL Editor atau alat lain tidak, jadi aktifkan sendiri ✅ [S20]:

```sql
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles dapat dilihat semua orang"
ON profiles FOR SELECT USING (true);
```

- Hak akses (*grant*) menentukan operasi apa yang boleh dilakukan sebuah role, sedangkan RLS menentukan baris mana yang terlihat; keduanya dipakai bersama ✅ [S19][S20].
- Supabase sedang mengubah cara eksposur Data API dan grant tabel; baca panduan terbaru saat membuat tabel baru ✅ [S20].
- Zona waktu bawaan Supabase adalah UTC 🧠. Batas hari dan bulan untuk bisnis di Indonesia perlu ditulis dengan `+07` ([Section 10](/learn/sql/ready-for-work), dan Section 9 Tugas 3).

### 11.3 Beda dialek 🧠

Belum kami verifikasi di MySQL dan SQL Server. Cek manual database yang kamu pakai.

| Kebutuhan | PostgreSQL | MySQL | SQL Server |
| --- | --- | --- | --- |
| Batasi baris | `LIMIT 10` | `LIMIT 10` | `SELECT TOP 10` atau `OFFSET ... FETCH` |
| Gabung teks | `a \|\| b`, `CONCAT` | `CONCAT(a, b)` | `a + b`, `CONCAT` |
| Waktu sekarang | `NOW()` | `NOW()` | `GETDATE()` |
| Auto increment | `GENERATED ... AS IDENTITY`, `SERIAL` | `AUTO_INCREMENT` | `IDENTITY(1,1)` |
| Kutip identifier | `"kolom"` | `` `kolom` `` | `[kolom]` |
| Ambil tahun | `EXTRACT(YEAR FROM d)` | `YEAR(d)` | `YEAR(d)` |
| Selisih hari | `d2 - d1` | `DATEDIFF(d2, d1)` | `DATEDIFF(day, d1, d2)` |
| Ganti NULL | `COALESCE` | `COALESCE`, `IFNULL` | `COALESCE`, `ISNULL` |
| Pencarian tanpa peka huruf | `ILIKE` | `LIKE` (tergantung collation) | `LIKE` (tergantung collation) |
| Posisi NULL di `ORDER BY ... DESC` | 🔬 paling atas | paling bawah | paling bawah |

Bila kamu tidak tahu database apa yang dipakai, tulis SQL standar (`FETCH FIRST` atau `LIMIT`, `COALESCE`, `CASE`, `JOIN`) karena paling luas diterima. Dokumentasi PostgreSQL sendiri mencatat bahwa sebagian besar fungsi dan operatornya tidak ditentukan oleh standar SQL ✅ [S15].

## 12. Jebakan, penjelasan singkat, latihan, sumber

### 12.1 Jebakan yang paling sering membuat hasil salah

Semua jebakan ini lolos **tanpa error**. Database menjalankannya dengan patuh dan mengembalikan angka yang salah.

1. ⚠️ `= NULL` alih-alih `IS NULL`: hasilnya NULL, tidak pernah TRUE ✅ [S15].
2. ⚠️ 🔬 `NOT IN` dengan subquery yang berisi NULL: tidak ada baris yang lolos. Pakai `NOT EXISTS`.
3. ⚠️ 🔬 `AND` dan `OR` tanpa kurung.
4. ⚠️ 🔬 `ORDER BY ... DESC` menaruh NULL paling atas di PostgreSQL: gaji kosong menjadi "tertinggi".
5. ⚠️ 🔬 `CASE ... ELSE` ikut menangkap NULL: gaji kosong masuk kategori "Rendah".
6. ⚠️ Filter tabel kanan di `WHERE` pada LEFT JOIN, sehingga menjadi INNER JOIN.
7. ⚠️ `COUNT(*)` setelah LEFT JOIN, padahal seharusnya `COUNT(kolom_tabel_kanan)`.
8. ⚠️ 🔬 `SUM` atau `AVG` setelah JOIN satu-ke-banyak: angka berlipat.
9. ⚠️ INNER JOIN membuang baris tanpa pasangan; total tidak cocok dengan sumber.
10. ⚠️ 🔬 `ROW_NUMBER` memilih sembarang di antara nilai kembar.
11. ⚠️ 🔬 `last_value` dan total berjalan dengan bingkai bawaan ✅ [S12].
12. ⚠️ `UNION` padahal maksudnya `UNION ALL`: duplikat yang sah ikut terbuang.
13. ⚠️ 🔬 Pembagian bilangan bulat: `1/2` = 0.
14. ⚠️ 🔬 `BETWEEN` pada tanggal dan jam: batas atas pukul 00.00.
15. ⚠️ Periode yang belum lengkap dibandingkan dengan periode penuh, misalnya bulan berjalan dengan bulan lalu ([Section 10](/learn/sql/ready-for-work), Tugas 6).
16. ⚠️ Zona waktu: memotong tanggal menurut UTC untuk laporan bisnis di WIB.
17. ⚠️ 🔬 Tipe parameter berbeda dari tipe kolom: index mati tanpa pesan.
18. ⚠️ `UPDATE` / `DELETE` tanpa `WHERE`. Yang ini setidaknya terlihat dari pesan `UPDATE 8`.
19. ⚠️ `EXPLAIN ANALYZE` pada `UPDATE` / `DELETE` benar-benar mengeksekusinya ✅ [S13].

### 12.2 Jelaskan dengan kata-katamu

Bayangkan rekan baru di timmu bertanya. Jawab dengan suara, satu sampai dua kalimat, lalu bandingkan.

| Pertanyaan rekan baru | Contoh jawaban |
| --- | --- |
| "WHERE sama HAVING bedanya apa?" | WHERE menyaring baris sebelum dikelompokkan; HAVING menyaring kelompok sesudahnya ✅ [S10] |
| "INNER sama LEFT JOIN?" | INNER hanya mengambil yang berpasangan; LEFT mempertahankan semua baris kiri, dan sisi kanan diisi NULL bila tidak ada pasangan |
| "UNION sama UNION ALL?" | UNION membuang duplikat; UNION ALL tidak, dan lebih cepat |
| "DELETE, TRUNCATE, DROP?" | Baris tertentu; semua baris dengan struktur tetap; seluruh tabel beserta strukturnya |
| "PK sama UNIQUE?" | PK tidak boleh NULL dan hanya satu per tabel; UNIQUE boleh lebih dari satu dan boleh NULL 🔬 |
| "Index itu apa, ruginya apa?" | Struktur terurut untuk langsung menemukan baris; memperlambat penulisan dan memakan ruang ✅ [S1][S16] |
| "`COUNT(*)` sama `COUNT(kolom)`?" | Semua baris, dibanding hanya baris yang kolomnya tidak NULL 🔬 |
| "ROW_NUMBER, RANK, DENSE_RANK?" | Selalu unik; kembar mendapat peringkat sama lalu loncat; kembar mendapat peringkat sama tanpa loncat ✅ [S12] |
| "CTE itu apa?" | Subquery bernama, supaya query panjang terbaca berurutan ✅ [S11] |
| "Transaksi dan ACID?" | Sekumpulan langkah yang berhasil semua atau batal semua; atomicity, consistency, isolation, durability ✅ [S6][S24] |
| "Isolation level bawaan PostgreSQL?" | READ COMMITTED ✅ [S14] 🔬 |
| "Dirty read itu apa?" | Membaca data yang belum di-commit transaksi lain ✅ [S14b] |
| "Normalisasi dan 3NF?" | Merapikan tabel supaya tidak ada duplikasi dan anomali; di 3NF setiap atribut hanya bergantung pada key ✅ [S9] |
| "Kenapa nggak selalu dinormalisasi penuh?" | JOIN makin banyak; sistem analitik sering sengaja didenormalisasi 🧠 |
| "Subquery atau JOIN?" | Sering setara; JOIN biasanya lebih mudah dioptimasi, subquery lebih jelas untuk logika bertingkat 🧠 |
| "IN atau EXISTS?" | EXISTS berhenti di kecocokan pertama dan aman terhadap NULL; NOT IN berbahaya bila ada NULL 🔬 |
| "Query lambat, mulai dari mana?" | Ukur dengan EXPLAIN ANALYZE, cari Seq Scan besar, Rows Removed, dan perkiraan yang meleset ✅ [S13] |
| "Kenapa SQL disebut declarative?" | Kamu menyebut hasil yang diinginkan; optimizer memilih caranya ✅ [S2][S7] |
| "View itu apa?" | Query tersimpan yang bisa dipakai seperti tabel 🧠 |
| "RLS itu apa?" | Aturan akses per baris yang dijalankan di dalam database Postgres ✅ [S19] |
| "Deadlock itu apa?" | Dua transaksi saling menunggu kunci yang dipegang satu sama lain; database membatalkan salah satunya 🧠 |

### 12.3 Latihan menulis dari ingatan

Kerjakan tanpa melihat bagian lain. Tulis, jalankan di data latihan, baru cek kunci. Setiap kunci menyertakan hasil yang kami dapat di PostgreSQL 16, dan keanehan yang perlu kamu sadari.

1. Nama dan gaji karyawan IT (departemen id 2), gaji tertinggi dulu.
2. Jumlah karyawan per kota, hanya kota dengan lebih dari 2 karyawan.
3. Daftar karyawan beserta nama departemennya, termasuk yang tanpa departemen.
4. Departemen yang tidak punya karyawan.
5. Karyawan yang gajinya di atas rata-rata perusahaan.
6. Gaji tertinggi kedua, tanpa window function.
7. Dua gaji tertinggi di tiap departemen, dengan window function.
8. Total penjualan per bulan beserta selisih dengan bulan sebelumnya.
9. Nama yang muncul lebih dari sekali di tabel `employees`.
10. Nama setiap orang di tabel `org` dan nama atasannya.
11. Kategori gaji (Tinggi, Sedang, Rendah) dengan CASE.
12. Semua bawahan Tono (id 3) di tabel `org`, langsung maupun tidak langsung.

### 12.4 Kunci jawaban

```sql
-- 1
SELECT name, salary FROM employees WHERE dept_id = 2 ORDER BY salary DESC NULLS LAST;
-- 🔬 Budi 9000, Agus 8500, Fajar NULL. Tanpa NULLS LAST, Fajar ada di urutan pertama.

-- 2
SELECT city, COUNT(*) FROM employees GROUP BY city HAVING COUNT(*) > 2;
-- 🔬 Jakarta 4

-- 3
SELECT e.name, d.dept_name FROM employees e LEFT JOIN departments d ON e.dept_id = d.id;
-- 🔬 8 baris; Eko dengan dept_name NULL

-- 4
SELECT d.dept_name FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id WHERE e.id IS NULL;
-- 🔬 Finance

-- 5
SELECT name, salary FROM employees WHERE salary > (SELECT AVG(salary) FROM employees);
-- 🔬 Budi, Agus, Ayu, Dewi. Rata-ratanya 6.857,14, dihitung dari 7 gaji, bukan 8.

-- 6
SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees);
-- 🔬 8500

-- 7
WITH r AS (
  SELECT name, dept_id, salary,
         DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST) AS rk
  FROM employees)
SELECT * FROM r WHERE rk <= 2;
-- 🔬 Sales: Ayu dan Dewi (1), Andi (2). IT: Budi (1), Agus (2). HR: Citra. NULL: Eko.
--    "Dua tertinggi" di Sales menghasilkan tiga orang.

-- 8
WITH b AS (SELECT DATE_TRUNC('month', order_date) AS bulan, SUM(amount) AS total
           FROM orders GROUP BY 1)
SELECT bulan, total, total - LAG(total) OVER (ORDER BY bulan) AS selisih FROM b;
-- 🔬 Jan 800 (NULL), Feb 1100 (+300), Mar 300 (-800). Data Maret baru sampai tanggal 5.

-- 9
SELECT name, COUNT(*) FROM employees GROUP BY name HAVING COUNT(*) > 1;
-- 🔬 0 baris. Hasil kosong itu benar: tidak ada nama kembar.

-- 10
SELECT o.name, m.name AS atasan FROM org o LEFT JOIN org m ON o.manager_id = m.id;
-- 🔬 7 baris; Rina tanpa atasan (NULL)

-- 11
SELECT name,
       CASE WHEN salary IS NULL THEN 'Belum tercatat'
            WHEN salary >= 8000 THEN 'Tinggi'
            WHEN salary >= 5000 THEN 'Sedang'
            ELSE 'Rendah' END AS kategori
FROM employees;
-- 🔬 Tanpa baris pertama, Fajar masuk "Rendah".

-- 12
WITH RECURSIVE b AS (
  SELECT id, name, manager_id FROM org WHERE manager_id = 3
  UNION ALL
  SELECT o.id, o.name, o.manager_id FROM org o JOIN b ON o.manager_id = b.id)
SELECT * FROM b;
-- 🔬 Wawan, Yudi
```

### 12.5 Tujuh hari dengan halaman ini

| Hari | Bagian halaman ini | Target |
| --- | --- | --- |
| 1 | 1-4 | Tulis kerangka SELECT dan aturan NULL dari ingatan |
| 2 | 3 dan 4.4 | WHERE vs HAVING dan urutan eksekusi lancar |
| 3 | 5 | Semua jenis JOIN dan tiga jebakannya |
| 4 | 6 | Subquery, CTE, CASE (termasuk jebakan ELSE) |
| 5 | 7 | Top N per kelompok dan LAG tanpa melihat |
| 6 | 8-10 dan 12.2 | Jelaskan dua puluh konsep dengan kata-katamu |
| 7 | 12.3, lalu simulasi [Section 10](/learn/sql/ready-for-work) | Dua belas latihan tanpa melihat, lalu satu sesi simulasi kerja |

### 12.6 Sumber

Penanda S# di halaman ini dan di semua section merujuk ke daftar ini.

**Makalah dan sumber primer**

| Kode | Sumber | Tautan |
| --- | --- | --- |
| S1 | E. F. Codd (1970), A Relational Model of Data for Large Shared Data Banks, CACM 13(6), 377-387 | https://web.eecs.umich.edu/~michjc/eecs584/Papers/codd_1970.pdf |
| S2 | D. D. Chamberlin, Early History of SQL (salinan PDF) | https://disciplinas.uvv.br/assets/disciplinas/bd1/early_history_of_sql.pdf |
| S3 | Chamberlin dan Boyce (1974), SEQUEL: A Structured English Query Language, SIGFIDET '74, 249-264 (halaman ringkasan IBM Research dan catatan sejarah) | https://research.ibm.com/publications/sequel-a-struciured-english-query-language ; https://www.historyofinformation.com/detail.php?id=910 |
| S4 | Wawancara dengan Don Chamberlin, Mapping the Journey | https://mappingthejourney.com/single-post/2017/10/12/episode-11-interview-with-don-chamberlin-designer-of-sql-database-language/ |
| S5 | The Register (2024), 50 tahun SQL | https://www.theregister.com/2024/05/31/fifty_years_of_sql/ |
| S6 | Haerder dan Reuter (1983), Principles of Transaction-Oriented Database Recovery, ACM Computing Surveys 15(4), 287-317 | https://www.cs.utexas.edu/~dsb/cs386d/Readings/Recovery/Principles-of-Recovery.pdf |
| S7 | Selinger dkk. (1979), Access Path Selection in a Relational DBMS, SIGMOD | https://courses.cs.washington.edu/courses/cse444/25wi/papers/selinger79.pdf |
| S8 | Berenson dkk. (1995), A Critique of ANSI SQL Isolation Levels, SIGMOD | https://arxiv.org/abs/cs/0701157 |
| S8b | Ringkasan Adrian Colyer atas makalah Berenson | https://blog.acolyer.org/2016/02/24/a-critique-of-ansi-sql-isolation-levels/ |

**Dokumentasi resmi**

| Kode | Sumber | Tautan |
| --- | --- | --- |
| S10 | PostgreSQL: SELECT (juga salinan man page versi 12-18) | https://postgresql.org/docs/10/sql-select.html ; https://man.freebsd.org/cgi/man.cgi?manpath=freebsd-release-ports&query=SELECT |
| S11 | PostgreSQL: WITH Queries (CTE) | https://postgresql.org/docs/10/queries-with.html ; https://www.postgresql.org/docs/9/queries-with.html |
| S12 | PostgreSQL: Window Functions (fungsi bawaan dan tutorial) | https://access.crunchydata.com/documentation/postgresql95/9.5.21/functions-window.html ; https://dev.begriffs.com/ai-pg/blob/9195a08d862c4779f6f14e86ba2b2192599f71f0:/full-docs/html/tutorial-window.html |
| S13 | PostgreSQL: Using EXPLAIN | https://postgresql.org/docs/18/using-explain.html ; https://postgresql.org/docs/%EF%BC%99.6/sql-explain.html |
| S14 | PostgreSQL: SET TRANSACTION | https://postgresql.org/docs/19/sql-set-transaction.html |
| S14b | PostgreSQL: Transaction Isolation (salinan Korea dari manual resmi) | https://postgresql.kr/docs/10/transaction-iso.html |
| S15 | PostgreSQL: Functions and Operators (logika tiga nilai, perbandingan, NULL) | https://www.postgresql.org/message-id/attachment/176445/functions.pdf ; https://postgrespro.com/media/maillist_attaches/pgsql-hackers/2025/05/8/CAAM3qnLyMUD79XF+SqAVwWCwURCF3hyuFY9Ki9Csbqs-zMwwnw@mail.gmail.com/functions.pdf |
| S19 | Supabase: Row Level Security | https://supabase.com/docs/guides/database/postgres/row-level-security.md |
| S20 | Supabase: Securing your API | https://supabase.com/docs/guides/api/securing-your-api.md |

**Sumber sekunder dan pembelajaran**

| Kode | Sumber | Tautan |
| --- | --- | --- |
| S9 | Wikipedia: Third normal form dan Database normalization (sekunder) | https://en.wikipedia.org/wiki/Third_normal_form ; https://en.wikipedia.org/wiki/Database_normalization |
| S16 | Markus Winand, Use The Index, Luke (bab Where Clause dan daftar isi) | https://use-the-index-luke.com/sql/where-clause |
| S17 | Salinan lama manual MySQL: How MySQL uses indexes (leftmost prefix) | https://tecfa.unige.ch/guides/mysql/man/manuel_MySQL_indexes.html |
| S18 | Neon: PostgreSQL multicolumn indexes | https://neon.com/postgresql/postgresql-indexes/postgresql-multicolumn-indexes |
| S22 | Neon: PostgreSQL window functions | https://neon.com/postgresql/window-function |
| S24 | Wikipedia: ACID; PuppyGraph (2026) tentang ACID | https://en.wikipedia.org/wiki/ACID ; https://www.puppygraph.com/learn/what-are-acid-transactions |
| S25 | LearnSQL: sejarah SQL | https://learnsql.com/blog/history-of-sql/ |
| S26 | Xojo (2024): SQL berumur 50 tahun | https://blog.xojo.com/2024/04/15/sql-50th-anniversary/ |

**Untuk latihan tambahan:** SQLBolt (https://sqlbolt.com/) cocok untuk dasar, tapi tidak membahas CTE dan window function. Sumber pembanding menyebut Mode SQL Tutorial punya pelajaran window function 🧠.

### 12.7 Batas riset

- **Yang kami jalankan.** Semua klaim bertanda 🔬 dan semua hasil di kunci jawaban 12.4 dijalankan di PostgreSQL 16.15 (collation `C.UTF-8`, zona waktu UTC), pada data latihan seri ini. Pesan error ditulis persis seperti keluarannya. Angka waktu berasal dari satu mesin dan akan berbeda di mesinmu.
- **Yang tidak kami akses.** ACM Digital Library dan database berbayar. Makalah primer dibaca dari salinan PDF yang di-host universitas dan arsip; cek sitasi resmi bila akan dikutip secara akademik.
- **Standar SQL.** Teks standar ISO/IEC 9075 berbayar dan tidak kami baca. Klaim tentang standar bersumber dari catatan kompatibilitas di dokumentasi PostgreSQL.
- **Versi dokumentasi.** Halaman dokumentasi PostgreSQL berasal dari berbagai versi; detail seperti `IGNORE NULLS` atau inlining CTE bisa berubah. Untuk keduanya, perilaku PostgreSQL 16 sudah kami uji langsung.
- **Normalisasi** dirujuk lewat Wikipedia (sumber sekunder) dan hanya mengutip makalah Codd 1971 secara tidak langsung.
- **MySQL dan SQL Server.** Tabel dialek (11.3) dan item bertanda 🧠 belum diverifikasi ke manual atau instalasi masing-masing database.
- **Supabase.** Zona waktu bawaan dan collation `en_US.UTF-8` di Supabase belum kami uji langsung.

Gaya penulisan mengikuti *Pedoman Gaya Penulisan Kursus SQL*.
