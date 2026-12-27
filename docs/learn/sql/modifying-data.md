---
title: "Modifying Data & Transactions"
description: "INSERT, UPDATE, DELETE, transaksi, CREATE/ALTER TABLE, dan upsert."
---

Sampai [Section 7](/learn/sql/window-functions), semua query-mu hanya **membaca**. Kalau salah, akibat terburuknya laporan yang keliru, dan kamu tinggal menjalankan ulang. Mulai section ini, query-mu akan **menulis**: menambah, mengubah, dan menghapus data. Satu UPDATE tanpa WHERE bisa mengubah gaji seluruh karyawan dalam sekejap. Satu DELETE yang terburu-buru bisa menghapus catatan yang tidak bisa dikembalikan.

Karena itu, section ini bukan hanya tentang perintah, tapi tentang **kebiasaan**. Orang yang dipercaya memegang database produksi bukan yang paling hafal syntax, tapi yang paling disiplin memeriksa sebelum menekan Run.

Di balik layar, kamu akan melihat sesuatu yang mengejutkan: PostgreSQL tidak pernah benar-benar "menimpa" data saat UPDATE. Ia menulis versi baru, dan versi lama tetap ada sampai dibersihkan. Pemahaman ini menjelaskan bagaimana transaksi bisa dibatalkan dengan ROLLBACK, dan kenapa orang lain tidak melihat perubahanmu sebelum COMMIT.

## Sebelum mulai

### Peta seri

Halaman ini adalah section 8 dari seri [Learn SQL](/learn/sql/). Daftar lengkapnya ada di halaman ringkasan seri.

### Yang akan kamu kuasai

Setelah section ini, kamu bisa:

1. Menerapkan kebiasaan keselamatan sebelum mengubah data apa pun.
2. Menambah data dengan `INSERT`, termasuk dari hasil query lain.
3. Mengubah data dengan `UPDATE`, termasuk dengan CASE, subquery, dan data dari tabel lain.
4. Menghapus data dengan `DELETE`, dan memahami beda `DELETE`, `TRUNCATE`, dan `DROP`.
5. Membungkus perubahan dalam transaksi dengan `BEGIN`, `COMMIT`, `ROLLBACK`, dan `SAVEPOINT`.
6. Membuat dan mengubah tabel dengan constraint, menulis upsert, dan membersihkan data duplikat dengan aman.

### Cara belajar dengan halaman ini

Alurnya sama dengan section sebelumnya: kenapa penting, konsep, bentuk penulisan, contoh, 🔍 di balik layar, ⚠️ jebakan, dan 📌 wajib ingat. Bedanya, di section ini **setiap contoh yang mengubah data sebaiknya kamu jalankan di dalam `BEGIN ... ROLLBACK`**. Kamu bisa melihat hasilnya, lalu membatalkannya, sehingga tabel latihan tetap bersih untuk contoh berikutnya.

**Waktu yang dibutuhkan:** 2-3 jam membaca dan mencoba, ditambah 60 menit latihan.

**Bekal yang dibutuhkan:** [Section 1](/learn/sql/select) sampai 7. Kamu akan memakai WHERE, subquery, EXISTS, dan ROW_NUMBER di dalam perintah yang mengubah data.

## ⚠️ Aturan keselamatan sebelum mulai

Baca bagian ini sebelum menjalankan apa pun.

1. **Jangan berlatih di database produksi.** Pakai project Supabase khusus latihan, atau database lokal.
2. **Jangan berlatih di tabel asli** `employees`, `departments`, dan `orders` dari section sebelumnya. Semua contoh di section ini memakai **tabel salinan** yang dibuat di bawah. Kalau rusak, tinggal dikembalikan dengan script reset.
3. **Pahami perintah sebelum menjalankannya.** Kalau ragu, jalankan versi SELECT-nya dulu.

## Data latihan kita

### Tabel `emp_latihan` (salinan `employees` dengan constraint)

Isi awalnya sama persis dengan `employees`:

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

### Tabel `rekening` (untuk contoh transaksi)

| id | pemilik | saldo |
| --- | --- | --- |
| 1 | Andi | 1000 |
| 2 | Budi | 500 |

### Tabel `kontak_impor` (data duplikat, untuk Bab 8)

| id | email | diimpor_pada |
| --- | --- | --- |
| 1 | andi@mail.com | 2025-01-01 |
| 2 | andi@mail.com | 2025-02-01 |
| 3 | budi@mail.com | 2025-01-15 |
| 4 | `ANDI@Mail.com·` | 2025-03-01 |
| 5 | budi@mail.com | 2025-01-10 |

Tanda `·` menunjukkan spasi di akhir email.

### Tabel lain yang dipakai (hanya dibaca, tidak diubah)

`departments` (id 1 Sales, 2 IT, 3 HR, 4 Finance) dan `orders` (pesanan 101-106) dari section sebelumnya.

### Script setup

Tabel `employees`, `departments` ([Section 1](/learn/sql/select)), dan `orders` ([Section 4](/learn/sql/join)) harus sudah ada.

```sql
-- 1. Salinan employees dengan constraint lengkap
CREATE TABLE emp_latihan (
  id       INT PRIMARY KEY,
  name     TEXT NOT NULL,
  dept_id  INT REFERENCES departments(id),
  salary   NUMERIC(10,2) CHECK (salary >= 0),
  city     TEXT,
  hired_at DATE
);
INSERT INTO emp_latihan SELECT * FROM employees;

-- 2. Rekening untuk contoh transaksi
CREATE TABLE rekening (
  id      INT PRIMARY KEY,
  pemilik TEXT NOT NULL,
  saldo   NUMERIC(12,2) NOT NULL CHECK (saldo >= 0)
);
INSERT INTO rekening VALUES (1, 'Andi', 1000), (2, 'Budi', 500);

-- 3. Data impor dengan duplikat
CREATE TABLE kontak_impor (
  id           INT PRIMARY KEY,
  email        TEXT,
  diimpor_pada DATE
);
INSERT INTO kontak_impor VALUES
  (1, 'andi@mail.com',  '2025-01-01'),
  (2, 'andi@mail.com',  '2025-02-01'),
  (3, 'budi@mail.com',  '2025-01-15'),
  (4, 'ANDI@Mail.com ', '2025-03-01'),
  (5, 'budi@mail.com',  '2025-01-10');
```

Kenapa `emp_latihan` dibuat dengan `CREATE TABLE` lengkap, bukan `CREATE TABLE emp_latihan AS SELECT * FROM employees`? Karena **`CREATE TABLE ... AS` hanya menyalin kolom dan datanya, tidak menyalin constraint** (primary key, NOT NULL, foreign key, CHECK). Kita butuh constraint supaya bisa melihat bagaimana database menolak data yang salah.

### Script reset

Setiap contoh di section ini dimulai dari **isi awal**. Jalankan script ini kapan pun untuk mengembalikan tabel latihan:

```sql
TRUNCATE emp_latihan, rekening, kontak_impor;
INSERT INTO emp_latihan SELECT * FROM employees;
INSERT INTO rekening VALUES (1, 'Andi', 1000), (2, 'Budi', 500);
INSERT INTO kontak_impor VALUES
  (1, 'andi@mail.com',  '2025-01-01'),
  (2, 'andi@mail.com',  '2025-02-01'),
  (3, 'budi@mail.com',  '2025-01-15'),
  (4, 'ANDI@Mail.com ', '2025-03-01'),
  (5, 'budi@mail.com',  '2025-01-10');
```

Script reset hanya mengembalikan **isi** tabel. Kalau kamu sudah mengubah **struktur** (misalnya dengan ALTER TABLE di Bab 6 dan 8 yang menambah, mengganti nama, atau menghapus kolom), hapus tabelnya dan buat ulang dengan script setup: `DROP VIEW IF EXISTS v_karyawan_aktif; DROP TABLE IF EXISTS emp_latihan, emp_arsip, rekening, kontak_impor, produk, kategori;` lalu jalankan script setup di atas. View dihapus lebih dulu karena bergantung pada `emp_latihan`; tanpa itu, DROP TABLE ditolak.

## Bab 1: Peta perintah dan kebiasaan keselamatan

### 1.1 Kelompok perintah

Ingat pembagian dari [Section 1](/learn/sql/select):

| Kelompok | Perintah | Mengubah | Dibahas di |
| --- | --- | --- | --- |
| DML (Data Manipulation) | `INSERT`, `UPDATE`, `DELETE` | **isi** tabel | Bab 2, C, D |
| TCL (Transaction Control) | `BEGIN`, `COMMIT`, `ROLLBACK`, `SAVEPOINT` | kapan perubahan disimpan | Bab 5 |
| DDL (Data Definition) | `CREATE`, `ALTER`, `DROP`, `TRUNCATE` | **struktur** tabel | Bab 4.4, F |

### 1.2 Peta risiko

| Perintah | Efek | Risiko |
| --- | --- | --- |
| `SELECT` | membaca | Aman |
| `INSERT` | menambah baris | Rendah (paling-paling ada baris salah yang bisa dihapus) |
| `UPDATE ... WHERE` | mengubah baris tertentu | Sedang |
| `DELETE ... WHERE` | menghapus baris tertentu | Sedang |
| `UPDATE` / `DELETE` **tanpa WHERE** | mengenai **semua** baris | **Tinggi** |
| `ALTER TABLE ... DROP COLUMN` | kolom dan isinya hilang | **Tinggi** |
| `TRUNCATE` | mengosongkan tabel | **Tinggi** |
| `DROP TABLE` | tabel dan isinya hilang | **Sangat tinggi** |

### 1.3 Lima kebiasaan keselamatan

Ini bagian terpenting di seluruh section. Di tim backend, pertanyaan "bagaimana kamu mengubah data di production dengan aman?" akan kamu hadapi hampir setiap minggu, dan jawabannya adalah kebiasaan-kebiasaan ini.

**1. SELECT dulu, ubah kemudian.** Tulis SELECT dengan WHERE yang sama persis, periksa jumlah dan isi barisnya, baru ganti kata pertamanya.

```sql
-- Langkah 1: lihat dulu baris yang akan kena
SELECT * FROM emp_latihan WHERE dept_id = 2;
-- 3 baris: Budi, Agus, Fajar. Sesuai harapan.

-- Langkah 2: baru ubah, dengan WHERE yang sama
UPDATE emp_latihan SET salary = salary * 1.10 WHERE dept_id = 2;
```

**2. Tulis WHERE lebih dulu.** Saat mengetik UPDATE atau DELETE, ketik bagian WHERE **sebelum** bagian lainnya. Kalau tidak sengaja menekan "Run" di tengah mengetik, query tanpa WHERE tidak akan terjadi.

**3. Bungkus dengan transaksi.** Kerjakan di dalam `BEGIN`, periksa hasilnya, baru `COMMIT`. Kalau salah, `ROLLBACK` (Bab 5).

```sql
BEGIN;
UPDATE emp_latihan SET salary = salary * 1.10 WHERE dept_id = 2;
SELECT name, salary FROM emp_latihan WHERE dept_id = 2;   -- periksa
COMMIT;      -- kalau benar
-- ROLLBACK; -- kalau salah
```

**4. Cek jumlah baris yang terpengaruh.** Setiap UPDATE dan DELETE melaporkan jumlah baris, misalnya `UPDATE 3`. Kalau kamu mengharapkan 3 tetapi tertulis `UPDATE 3000`, **jangan COMMIT**.

**5. Backup sebelum perubahan besar.** Sebelum mengubah banyak data, salin dulu:

```sql
CREATE TABLE emp_backup_20260101 AS SELECT * FROM emp_latihan;
```

Di Supabase, project berbayar juga punya fitur backup harian dan point-in-time recovery, tetapi backup tabel sederhana seperti di atas jauh lebih cepat untuk dikembalikan bila hanya satu tabel yang rusak.

> 📌 **Wajib ingat (Bab 1)**
> - **SELECT dulu** dengan WHERE yang sama, baru UPDATE/DELETE.
> - **Tulis WHERE lebih dulu** saat mengetik.
> - **BEGIN → ubah → periksa → COMMIT atau ROLLBACK.**
> - **Cek jumlah baris** yang dilaporkan sebelum COMMIT.
> - **Backup** sebelum perubahan besar.

## Bab 2: INSERT, menambah data

### 2.1 Syntax dasar

```sql
INSERT INTO nama_tabel (kolom1, kolom2, kolom3)
VALUES (nilai1, nilai2, nilai3);
```

**Contoh:** tambah karyawan baru bernama Gita di departemen Finance.

```sql
INSERT INTO emp_latihan (id, name, dept_id, salary, city, hired_at)
VALUES (9, 'Gita', 4, 6500, 'Jakarta', '2026-01-05');
-- INSERT 0 1
```

Pesan `INSERT 0 1` artinya 1 baris berhasil ditambahkan. (Angka 0 di tengah adalah sisa sejarah PostgreSQL; abaikan saja.)

**Urutan nilai harus sama dengan urutan kolom** yang kamu tulis. Nilai pertama masuk ke kolom pertama, dan seterusnya. Aturan tipe dari [Section 1](/learn/sql/select) berlaku: teks dan tanggal pakai petik tunggal, angka dan NULL tanpa petik.

### 2.2 Selalu tulis daftar kolom

Kolom boleh tidak ditulis jika kamu mengisi **semua** kolom dalam urutan yang sama dengan definisi tabel:

```sql
INSERT INTO emp_latihan VALUES (9, 'Gita', 4, 6500, 'Jakarta', '2026-01-05');
```

Tetapi **hindari bentuk ini.** Jika suatu hari tabel mendapat kolom baru, atau urutan kolomnya berubah setelah migrasi, query ini error atau, lebih buruk, memasukkan nilai ke kolom yang salah tanpa error (misalnya kota masuk ke kolom yang juga bertipe teks). Menulis daftar kolom membuat INSERT tahan terhadap perubahan struktur.

### 2.3 Kolom yang tidak disebut

Kolom yang tidak disebut di INSERT diisi **nilai DEFAULT**, atau **NULL** jika tidak punya DEFAULT.

```sql
INSERT INTO emp_latihan (id, name, city)
VALUES (10, 'Hadi', 'Surabaya');
-- dept_id, salary, hired_at menjadi NULL
```

Jika kolom yang tidak disebut punya constraint `NOT NULL` tanpa DEFAULT, INSERT ditolak (Bab 2.6).

### 2.4 Banyak baris sekaligus

```sql
INSERT INTO emp_latihan (id, name, dept_id, salary, city, hired_at)
VALUES
  (9,  'Gita',  4,    6500, 'Jakarta',  '2026-01-05'),
  (10, 'Hadi',  3,    5500, 'Surabaya', '2026-01-06'),
  (11, 'Indra', NULL, NULL, 'Bandung',  NULL);
-- INSERT 0 3
```

Satu perintah dengan banyak baris jauh lebih cepat daripada banyak perintah satu baris, karena hanya satu kali bolak-balik ke database. Dan karena satu perintah adalah satu kesatuan, **jika satu baris gagal, tidak ada satu pun baris yang masuk**.

### 2.5 RETURNING: melihat yang baru ditambahkan

PostgreSQL bisa mengembalikan baris yang baru dimasukkan, berguna terutama untuk mendapatkan id yang dibuat otomatis oleh database:

```sql
INSERT INTO emp_latihan (id, name, city)
VALUES (12, 'Joko', 'Medan')
RETURNING id, name, city;
```

| id | name | city |
| --- | --- | --- |
| 12 | Joko | Medan |

Di aplikasi backend, ini cara standar mendapatkan id baris baru dalam satu langkah. Prisma `create()` yang mengembalikan objek baru melakukan hal yang mirip di belakang layar. `RETURNING` juga bekerja pada UPDATE dan DELETE (Bab 3 dan D). MySQL tidak punya RETURNING; SQL Server memakai klausa `OUTPUT`.

### 2.6 Ketika database menolak: constraint beraksi

Constraint adalah penjaga data di level database. Inilah gunanya membuat `emp_latihan` dengan constraint lengkap.

| Percobaan | Pesan error (PostgreSQL) | Penyebab |
| --- | --- | --- |
| `INSERT ... VALUES (1, 'Zaki', ...)` | `duplicate key value violates unique constraint "emp_latihan_pkey"` | id 1 sudah ada (PRIMARY KEY) |
| `INSERT ... (id, city) VALUES (13, 'Bogor')` | `null value in column "name" ... violates not-null constraint` | `name` wajib diisi (NOT NULL) |
| `INSERT ... (id, name, dept_id) VALUES (13, 'Zaki', 99)` | `insert or update on table "emp_latihan" violates foreign key constraint` | departemen 99 tidak ada (FOREIGN KEY) |
| `INSERT ... (id, name, salary) VALUES (13, 'Zaki', -100)` | `new row for relation "emp_latihan" violates check constraint "emp_latihan_salary_check"` | gaji negatif (CHECK) |

Belajar membaca pesan error ini sangat berguna. Nama constraint di dalam tanda kutip memberi tahu persis aturan mana yang dilanggar.

**Kenapa constraint penting walaupun aplikasi sudah memvalidasi?** Karena data bisa masuk dari banyak jalan: aplikasi web, aplikasi mobile, script impor, admin yang mengubah langsung di SQL editor. Validasi di aplikasi hanya menjaga satu jalan. Constraint di database menjaga **semua** jalan. Ini prinsip yang dipegang hampir semua tim backend.

🔍 **Di balik layar: siapa yang menjaga constraint**
CHECK dan NOT NULL diperiksa langsung saat baris baru dibentuk, sebelum baris itu ditulis. Foreign key bekerja dengan cara lain: PostgreSQL memasang **trigger sistem** tersembunyi di tabelmu. Coba lihat:

```sql
SELECT tgname FROM pg_trigger WHERE tgrelid = 'emp_latihan'::regclass;
-- RI_ConstraintTrigger_c_...
-- RI_ConstraintTrigger_c_...
```

Setiap kali kamu menambah atau mengubah `dept_id`, trigger ini mencari nilai itu di tabel `departments`. Tidak ketemu, perintahmu dibatalkan. Itu sebabnya kolom yang dirujuk foreign key selalu harus punya primary key atau UNIQUE: pencariannya harus cepat dan pasti menemukan satu baris.

### 2.7 INSERT dari hasil SELECT

**Konsep.** Daripada menulis nilai satu per satu, kamu bisa memasukkan **hasil query** ke tabel lain. Ini dipakai untuk arsip, salinan, atau memindahkan data.

**Permintaan:** arsipkan karyawan yang masuk sebelum 2022 ke tabel arsip.

```sql
-- Buat tabel arsip dengan struktur sama (PostgreSQL)
CREATE TABLE emp_arsip (LIKE emp_latihan INCLUDING ALL);

-- Cek dulu
SELECT id, name, hired_at FROM emp_latihan WHERE hired_at < '2022-01-01';
-- Budi (2021-07-15), Citra (2020-11-20)

-- Masukkan hasil SELECT
INSERT INTO emp_arsip
SELECT * FROM emp_latihan WHERE hired_at < '2022-01-01';
-- INSERT 0 2
```

`LIKE emp_latihan INCLUDING ALL` menyalin struktur beserta constraint, default, dan index (khusus PostgreSQL), berbeda dengan `CREATE TABLE ... AS` yang hanya menyalin kolom. Satu pengecualian: **foreign key tidak pernah ikut tersalin**. `emp_arsip` mendapat primary key dan CHECK gaji, tapi tidak punya foreign key ke `departments`.

Kolom di SELECT harus cocok jumlah dan tipenya dengan kolom tujuan. Kalau struktur berbeda, sebutkan kolomnya: `INSERT INTO tujuan (a, b) SELECT x, y FROM sumber`.

> 📌 **Wajib ingat (Bab 2)**
> ```sql
> INSERT INTO tabel (kol1, kol2) VALUES (n1, n2);
> INSERT INTO tabel (kol1, kol2) VALUES (n1, n2), (n3, n4);     -- banyak baris
> INSERT INTO tabel (kol1, kol2) SELECT x, y FROM sumber WHERE ...;
> INSERT ... RETURNING id;                                     -- PostgreSQL
> ```
> - **Selalu tulis daftar kolom.** Urutan nilai = urutan kolom.
> - Kolom tidak disebut → **DEFAULT** atau **NULL**.
> - Satu perintah banyak baris: **gagal satu, gagal semua**.
> - Constraint (PK, NOT NULL, FK, CHECK) **menolak data salah dari jalan mana pun**.
> - `CREATE TABLE ... AS` **tidak menyalin constraint**.

## Bab 3: UPDATE, mengubah data

Setiap contoh di bagian ini dimulai dari **isi awal** `emp_latihan`. Jalankan script reset di atas bila perlu.

### 3.1 Syntax dasar

```sql
UPDATE nama_tabel
SET kolom1 = nilai1,
    kolom2 = nilai2
WHERE syarat;
```

**Contoh:** gaji Andi naik menjadi 6500.

```sql
-- Cek dulu
SELECT id, name, salary FROM emp_latihan WHERE id = 1;
-- Andi, 6000

UPDATE emp_latihan
SET salary = 6500
WHERE id = 1;
-- UPDATE 1
```

**Pakai primary key di WHERE** bila ingin mengubah satu baris tertentu. `WHERE name = 'Andi'` terlihat lebih mudah dibaca, tetapi bila ada dua karyawan bernama Andi, keduanya ikut berubah.

🔍 **Di balik layar: UPDATE tidak menimpa, tapi menulis versi baru**
Ini salah satu hal terpenting tentang cara kerja PostgreSQL. Setiap baris punya alamat fisik (`ctid`) dan nomor transaksi yang membuatnya (`xmin`). Coba lihat sebelum dan sesudah UPDATE:

```sql
SELECT ctid, xmin, name, salary FROM emp_latihan WHERE id = 1;
-- (0,1) | 847 | Andi | 6000

UPDATE emp_latihan SET salary = salary + 100 WHERE id = 1;

SELECT ctid, xmin, name, salary FROM emp_latihan WHERE id = 1;
-- (0,9) | 852 | Andi | 6100
```

Angka persisnya akan berbeda di komputermu, tapi polanya sama: **alamatnya pindah** dan nomor transaksinya berganti. PostgreSQL tidak menimpa baris lama. Ia menulis baris baru di tempat lain, lalu menandai baris lama sebagai "sudah tidak berlaku sejak transaksi 852". Baris lama tetap ada di disk sampai dibersihkan oleh proses bernama **VACUUM**.

Cara kerja ini disebut **MVCC** (*Multi-Version Concurrency Control*). Ia menjelaskan tiga hal yang akan kamu pelajari di section ini: ROLLBACK bisa membatalkan perubahan karena versi lama masih ada, orang lain tidak melihat perubahanmu sebelum COMMIT karena mereka masih membaca versi lama, dan tabel yang sering di-UPDATE bisa membengkak kalau VACUUM tertinggal.

### 3.2 Mengubah beberapa kolom sekaligus

```sql
UPDATE emp_latihan
SET city    = 'Bekasi',
    dept_id = 1
WHERE id = 7;
-- UPDATE 1   (Eko pindah ke Bekasi dan masuk Sales)
```

Pisahkan setiap pasangan `kolom = nilai` dengan **koma**. Kesalahan umum adalah memakai `AND`:

```sql
-- SALAH
UPDATE emp_latihan SET city = 'Bekasi' AND dept_id = 1 WHERE id = 7;
```

Di PostgreSQL, ini diartikan `city = ('Bekasi' AND dept_id = 1)` dan menghasilkan error tipe data. Di MySQL, bentuk seperti ini bisa saja berjalan dan mengisi kolom dengan nilai aneh (0 atau 1) tanpa error. Selalu pakai koma.

### 3.3 Nilai baru dari nilai lama

Sisi kanan `SET` bisa berupa ekspresi yang memakai nilai kolom saat ini.

**Permintaan:** gaji departemen IT naik 10%.

```sql
SELECT name, salary FROM emp_latihan WHERE dept_id = 2;
-- Budi 9000, Agus 8500, Fajar NULL

UPDATE emp_latihan
SET salary = salary * 1.10
WHERE dept_id = 2;
-- UPDATE 3
```

| name | sebelum | sesudah |
| --- | --- | --- |
| Budi | 9000 | 9900 |
| Agus | 8500 | 9350 |
| Fajar | NULL | **NULL** |

Database melaporkan `UPDATE 3`, karena ketiga baris **cocok dengan WHERE** dan diperbarui. Tetapi gaji Fajar tetap NULL, karena NULL × 1,10 = NULL ([Section 1](/learn/sql/select), Bab 7.3). "Jumlah baris yang diperbarui" tidak sama dengan "jumlah baris yang nilainya benar-benar berubah".

**Semua ekspresi di SET memakai nilai lama.** Dalam satu UPDATE, setiap ekspresi di sisi kanan melihat nilai **sebelum** UPDATE, bukan nilai yang baru ditulis kolom lain di perintah yang sama. Ini membuat pertukaran nilai dua kolom bisa dilakukan langsung: `SET a = b, b = a`.

### 3.4 UPDATE dengan CASE

**Permintaan:** karyawan Jakarta naik 10%, lainnya naik 5%, dalam satu perintah.

```sql
UPDATE emp_latihan
SET salary = salary * CASE WHEN city = 'Jakarta' THEN 1.10 ELSE 1.05 END;
-- UPDATE 8
```

| name | city | sebelum | sesudah |
| --- | --- | --- | --- |
| Andi | Jakarta | 6000 | 6600 |
| Budi | Bandung | 9000 | 9450 |
| Ayu | Jakarta | 7500 | 8250 |
| Citra | Surabaya | 5000 | 5250 |
| Agus | Bandung | 8500 | 8925 |
| Dewi | Jakarta | 7500 | 8250 |
| Eko | Medan | 4500 | 4725 |
| Fajar | Jakarta | NULL | NULL |

Perhatikan: query ini **sengaja tanpa WHERE**, karena memang semua karyawan dinaikkan. UPDATE tanpa WHERE tidak selalu salah, tetapi harus **disengaja**. Di pekerjaan nyata, tim sering mewajibkan komentar seperti `-- sengaja tanpa WHERE: semua karyawan` agar reviewer tahu itu bukan kelalaian.

Satu UPDATE dengan CASE lebih aman daripada dua UPDATE terpisah, karena tidak ada risiko satu baris terkena dua kali dan semuanya terjadi dalam satu langkah.

### 3.5 UPDATE dengan subquery

**Permintaan:** isi gaji yang masih kosong dengan rata-rata gaji perusahaan.

```sql
UPDATE emp_latihan
SET salary = (SELECT ROUND(AVG(salary), 2) FROM emp_latihan)
WHERE salary IS NULL;
-- UPDATE 1   (Fajar menjadi 6857.14)
```

Subquery di SET harus **scalar** (satu nilai), sesuai aturan [Section 5](/learn/sql/subquery-cte). Subquery dihitung berdasarkan isi tabel **sebelum** UPDATE berjalan.

**Subquery di WHERE:**

```sql
-- Naikkan 5% gaji karyawan yang pernah menangani pesanan
UPDATE emp_latihan e
SET salary = salary * 1.05
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.employee_id = e.id);
-- UPDATE 3   (Andi, Ayu, Agus)
```

### 3.6 UPDATE dengan data dari tabel lain (UPDATE ... FROM)

**Permintaan:** semua karyawan departemen Sales mendapat tambahan 500. Departemen dicari berdasarkan **nama**, bukan id.

```sql
-- Cek dulu dengan JOIN
SELECT e.name, e.salary, d.dept_name
FROM emp_latihan e
JOIN departments d ON e.dept_id = d.id
WHERE d.dept_name = 'Sales';
-- Andi 6000, Ayu 7500, Dewi 7500

-- PostgreSQL: UPDATE ... FROM
UPDATE emp_latihan e
SET salary = e.salary + 500
FROM departments d
WHERE e.dept_id = d.id
  AND d.dept_name = 'Sales';
-- UPDATE 3   (Andi 6500, Ayu 8000, Dewi 8000)
```

`FROM` di UPDATE berfungsi seperti JOIN: syarat penghubung (`e.dept_id = d.id`) ditulis di WHERE.

⚠️ **Jangan lupa syarat penghubung.** Tanpa `e.dept_id = d.id`, setiap baris `emp_latihan` dipasangkan dengan setiap baris `departments` yang lolos filter (CROSS JOIN, [Section 4](/learn/sql/join)), dan **semua karyawan** ikut terkena.

⚠️ **Hati-hati jika satu baris cocok dengan beberapa baris tabel lain.** Misalnya UPDATE gaji berdasarkan tabel `orders`, dan Andi punya 3 pesanan. PostgreSQL hanya memakai **satu** dari baris yang cocok, dan tidak dijamin yang mana. Hasilnya bisa berbeda setiap kali dijalankan. Agregasi dulu tabel sisi "banyak" (pola anti fan-out di [Section 4](/learn/sql/join)), atau pakai subquery.

Penulisan UPDATE dengan tabel lain berbeda antar database:

| Database | Bentuk |
| --- | --- |
| PostgreSQL | `UPDATE a SET ... FROM b WHERE a.x = b.y` |
| MySQL | `UPDATE a JOIN b ON a.x = b.y SET ...` |
| SQL Server | `UPDATE a SET ... FROM a JOIN b ON a.x = b.y` |

Subquery (Bab 3.5) bekerja di semua database, jadi pilih itu bila tidak yakin.

### 3.7 RETURNING pada UPDATE

```sql
UPDATE emp_latihan
SET salary = salary * 1.10
WHERE dept_id = 2
RETURNING id, name, salary;
```

| id | name | salary |
| --- | --- | --- |
| 2 | Budi | 9900.00 |
| 5 | Agus | 9350.00 |
| 8 | Fajar | NULL |

`RETURNING` menampilkan nilai **sesudah** UPDATE. Ini cara cepat memeriksa hasil tanpa SELECT terpisah, dan sangat berguna di aplikasi untuk mengembalikan data terbaru ke pengguna.

### 3.8 Bencana: UPDATE tanpa WHERE

```sql
UPDATE emp_latihan SET salary = 0;
-- UPDATE 8
```

Semua 8 karyawan bergaji 0. Tidak ada peringatan. Tanpa transaksi atau backup, gaji asli hilang.

Pertahanan:

- Kebiasaan Bab 1.3 (SELECT dulu, WHERE dulu, transaksi).
- Banyak tool database (termasuk beberapa editor SQL) bisa diatur untuk meminta konfirmasi atau menolak UPDATE/DELETE tanpa WHERE. MySQL punya mode `sql_safe_updates` untuk ini.
- Di aplikasi, hampir tidak pernah ada alasan UPDATE tanpa WHERE. Prisma bahkan memisahkan `update()` (satu baris berdasarkan kunci unik) dan `updateMany()` (banyak baris) agar maksudnya eksplisit.

> 📌 **Wajib ingat (Bab 3)**
> ```sql
> UPDATE tabel SET kol1 = n1, kol2 = n2 WHERE id = 1;
> UPDATE tabel SET x = x * 1.10 WHERE ...;
> UPDATE tabel SET x = CASE WHEN ... THEN ... ELSE ... END;
> UPDATE tabel SET x = (SELECT ...) WHERE ...;
> UPDATE a SET x = ... FROM b WHERE a.k = b.k AND ...;     -- PostgreSQL
> ```
> - Beberapa kolom dipisah **koma**, bukan AND.
> - Ubah satu baris: **WHERE dengan primary key**.
> - Ekspresi di SET memakai **nilai lama**. NULL × apa pun = NULL.
> - `UPDATE n` = baris yang **cocok WHERE**, bukan yang nilainya berubah.
> - UPDATE ... FROM: **wajib syarat penghubung**; waspadai banyak pasangan.

## Bab 4: DELETE, TRUNCATE, DROP

### 4.1 DELETE: menghapus baris

```sql
DELETE FROM nama_tabel
WHERE syarat;
```

**Contoh:** hapus karyawan yang data gajinya kosong.

```sql
SELECT id, name FROM emp_latihan WHERE salary IS NULL;
-- Fajar

DELETE FROM emp_latihan
WHERE salary IS NULL;
-- DELETE 1
```

⚠️ Jebakan NULL dari [Section 2](/learn/sql/where) berlaku penuh di sini:

```sql
DELETE FROM emp_latihan WHERE salary = NULL;
-- DELETE 0   (tidak ada yang terhapus, tanpa error)
```

Pesan `DELETE 0` saat kamu mengharapkan 1 adalah tanda untuk memeriksa ulang WHERE-mu.

### 4.2 DELETE dengan subquery dan tabel lain

**Permintaan:** hapus karyawan yang belum pernah menangani pesanan.

```sql
-- Cek dulu
SELECT e.name FROM emp_latihan e
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.employee_id = e.id);
-- Budi, Citra, Dewi, Eko, Fajar

DELETE FROM emp_latihan e
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.employee_id = e.id);
-- DELETE 5
```

Ingat [Section 5](/learn/sql/subquery-cte): **NOT EXISTS, bukan NOT IN**, bila subquery bisa berisi NULL. `DELETE ... WHERE id NOT IN (SELECT employee_id FROM orders)` aman di sini hanya karena `orders.employee_id` kebetulan tidak ada yang NULL. Dengan satu NULL saja, NOT IN akan menghapus **0 baris**; kebalikannya, kesalahan logika lain bisa menghapus terlalu banyak. NOT EXISTS selalu jelas.

**DELETE ... USING** (PostgreSQL), padanan UPDATE ... FROM:

```sql
-- Hapus karyawan departemen HR, dicari berdasarkan nama departemen
DELETE FROM emp_latihan e
USING departments d
WHERE e.dept_id = d.id
  AND d.dept_name = 'HR';
-- DELETE 1   (Citra)
```

### 4.3 Foreign key mencegah data yatim

Constraint FOREIGN KEY juga menjaga penghapusan. Tabel `employees` ([Section 1](/learn/sql/select)) dan `emp_latihan` sama-sama merujuk `departments`.

```sql
DELETE FROM departments WHERE id = 3;
-- ERROR: update or delete on table "departments" violates foreign key constraint
--        ... on table "employees"
```

Database menolak menghapus HR karena masih ada karyawan yang merujuknya. Jika diizinkan, Citra akan menunjuk ke departemen yang tidak ada (data yatim, seperti pesanan 106 di [Section 4](/learn/sql/join)).

Perilaku saat baris induk dihapus diatur dengan opsi `ON DELETE` pada foreign key:

| Opsi | Saat induk dihapus | Contoh kegunaan |
| --- | --- | --- |
| `NO ACTION` / `RESTRICT` (bawaan) | **ditolak** jika masih ada anak | data penting: karyawan, transaksi |
| `CASCADE` | anak **ikut terhapus** | detail yang tidak bermakna tanpa induknya: item keranjang |
| `SET NULL` | kolom FK anak menjadi **NULL** | karyawan tetap ada, departemennya dikosongkan |
| `SET DEFAULT` | kolom FK anak menjadi nilai default | jarang dipakai |

⚠️ **CASCADE perlu dipakai dengan sadar.** Menghapus satu baris induk bisa menghapus ratusan baris anak, cucu, dan seterusnya dalam satu perintah, tanpa peringatan tambahan. Di Prisma, ini diatur dengan `onDelete: Cascade` di relasi; pastikan kamu tahu relasi mana yang memakainya.

### 4.4 DELETE vs TRUNCATE vs DROP

| | `DELETE FROM t` | `TRUNCATE t` | `DROP TABLE t` |
| --- | --- | --- | --- |
| Menghapus | baris (semua atau sesuai WHERE) | **semua** baris | **tabel** beserta isinya |
| Struktur tabel | tetap | tetap | **hilang** |
| Bisa pakai WHERE | ya | tidak | tidak |
| Kecepatan di tabel besar | lambat (baris per baris) | sangat cepat | sangat cepat |
| Bisa di-ROLLBACK di PostgreSQL | ya | ya (di dalam transaksi) | ya (di dalam transaksi) |
| Bisa di-ROLLBACK di MySQL | ya (InnoDB) | **tidak** (commit otomatis) | **tidak** |
| Mengatur ulang nomor otomatis | tidak | bisa (`RESTART IDENTITY`) | tabel hilang |
| Kelompok | DML | DDL | DDL |

```sql
TRUNCATE emp_latihan;                            -- kosongkan
TRUNCATE emp_latihan RESTART IDENTITY;           -- kosongkan dan reset nomor otomatis
DROP TABLE IF EXISTS emp_arsip;                  -- hapus tabel, tanpa error jika tidak ada
```

PostgreSQL mendukung **DDL transaksional**: TRUNCATE, DROP, CREATE, dan ALTER bisa dibatalkan dengan ROLLBACK selama masih di dalam transaksi. Inilah yang memungkinkan migrasi yang gagal di Supabase dibatalkan seluruhnya. Banyak database lain (termasuk MySQL) langsung menyimpan perubahan DDL tanpa bisa dibatalkan.

⚠️ `DROP TABLE ... CASCADE` juga menghapus objek yang bergantung pada tabel itu, seperti view dan foreign key di tabel lain. Hindari kecuali kamu sudah memeriksa daftar objek yang akan ikut terhapus.

🔍 **Di balik layar: DELETE hanya menandai, TRUNCATE mengganti berkas**
Sama seperti UPDATE, DELETE tidak langsung membuang baris dari disk. Ia menandai baris sebagai "tidak berlaku sejak transaksi ini", dan ruangnya baru bisa dipakai ulang setelah VACUUM. Itu sebabnya DELETE jutaan baris terasa lambat dan tidak langsung mengecilkan ukuran tabel. TRUNCATE bekerja dengan cara yang sama sekali berbeda: ia menyiapkan berkas tabel yang baru dan kosong, lalu membuang berkas lama sekaligus saat transaksi selesai. Karena tidak memeriksa baris satu per satu, TRUNCATE hampir seketika, tapi ia juga tidak bisa memakai WHERE.

### 4.5 Soft delete: tidak benar-benar menghapus

Di banyak aplikasi, data penting (pengguna, pesanan, transaksi) tidak dihapus permanen. Sebagai gantinya, baris diberi tanda:

```sql
ALTER TABLE emp_latihan ADD COLUMN deleted_at TIMESTAMPTZ;

-- "Hapus"
UPDATE emp_latihan SET deleted_at = NOW() WHERE id = 8;

-- Semua query normal mengecualikan yang "terhapus"
SELECT * FROM emp_latihan WHERE deleted_at IS NULL;
```

Keuntungannya: data bisa dipulihkan, riwayat untuk audit tetap ada, dan foreign key dari tabel lain tetap valid. Kekurangannya: **setiap query harus ingat** menambahkan `WHERE deleted_at IS NULL`, dan constraint UNIQUE perlu penyesuaian (misalnya email pengguna yang sudah "dihapus" tetap memblokir pendaftaran ulang). View atau RLS di Supabase sering dipakai untuk menyembunyikan baris terhapus secara otomatis.

> 📌 **Wajib ingat (Bab 4)**
> ```sql
> DELETE FROM tabel WHERE id = 1;
> DELETE FROM tabel t WHERE NOT EXISTS (SELECT 1 FROM lain l WHERE l.t_id = t.id);
> DELETE FROM a USING b WHERE a.k = b.k AND ...;      -- PostgreSQL
> TRUNCATE tabel;     DROP TABLE IF EXISTS tabel;
> ```
> - `= NULL` di DELETE menghapus **0 baris**: pakai `IS NULL`.
> - Hapus berdasarkan tabel lain: **NOT EXISTS**, bukan NOT IN.
> - FK menolak menghapus induk yang masih punya anak; `ON DELETE CASCADE` ikut menghapus anak.
> - **DELETE** = baris (bisa WHERE); **TRUNCATE** = semua baris; **DROP** = tabel.
> - PostgreSQL: DDL **bisa di-ROLLBACK** dalam transaksi; MySQL tidak.
> - Soft delete: `deleted_at` + `WHERE deleted_at IS NULL` di setiap query.

## Bab 5: Transaksi

### 5.1 Konsep

**Konsep.** Transaksi adalah **sekumpulan perintah yang diperlakukan sebagai satu kesatuan**: semuanya berhasil dan disimpan bersama, atau semuanya dibatalkan bersama. Tidak ada kondisi "setengah jadi".

**Analogi transfer bank.** Transfer Rp300 dari Andi ke Budi terdiri dari dua langkah: kurangi saldo Andi, tambah saldo Budi. Bayangkan listrik padam tepat setelah langkah pertama. Tanpa transaksi, saldo Andi sudah berkurang tetapi saldo Budi tidak bertambah; Rp300 lenyap. Dengan transaksi, kedua langkah adalah satu paket: kalau langkah kedua gagal, langkah pertama ikut dibatalkan.

**Syntax:**

```sql
BEGIN;                -- mulai transaksi (juga ditulis START TRANSACTION)
  perintah 1;
  perintah 2;
COMMIT;               -- simpan semua perubahan secara permanen

-- atau
ROLLBACK;             -- batalkan semua perubahan sejak BEGIN
```

### 5.2 Autocommit: transaksi yang tidak terlihat

Kalau kamu tidak menulis `BEGIN`, di banyak klien (termasuk `psql`), **setiap perintah adalah transaksinya sendiri** dan langsung di-COMMIT begitu selesai. Ini disebut **autocommit**. Itu sebabnya `UPDATE emp_latihan SET salary = 0;` tanpa BEGIN langsung permanen.

`BEGIN` mematikan autocommit sampai kamu menulis COMMIT atau ROLLBACK. Kebiasaan "BEGIN dulu" (Bab 1.3) memberi kesempatan memeriksa sebelum perubahan menjadi permanen.

### 5.3 Contoh: transfer yang berhasil

```sql
BEGIN;
UPDATE rekening SET saldo = saldo - 300 WHERE id = 1;   -- Andi
UPDATE rekening SET saldo = saldo + 300 WHERE id = 2;   -- Budi
SELECT * FROM rekening;                                 -- periksa
COMMIT;
```

| id | pemilik | saldo |
| --- | --- | --- |
| 1 | Andi | 700 |
| 2 | Budi | 800 |

Total saldo sebelum dan sesudah tetap 1500. Transaksi menjaga "uang tidak muncul atau hilang begitu saja".

### 5.4 Contoh: transfer yang gagal

Mulai lagi dari saldo awal (Andi 1000, Budi 500). Andi mencoba mentransfer 2000:

```sql
BEGIN;
UPDATE rekening SET saldo = saldo + 2000 WHERE id = 2;  -- Budi: 2500 (berhasil)
UPDATE rekening SET saldo = saldo - 2000 WHERE id = 1;  -- Andi: -1000 → ditolak!
-- ERROR: new row for relation "rekening" violates check constraint "rekening_saldo_check"
```

Langkah pertama berhasil, langkah kedua melanggar CHECK `saldo >= 0`. Sekarang perhatikan perilaku khas PostgreSQL:

```sql
SELECT * FROM rekening;
-- ERROR: current transaction is aborted, commands ignored until end of transaction block
```

Setelah satu error di dalam transaksi, PostgreSQL **menolak semua perintah berikutnya** sampai transaksi diakhiri. Ini disengaja: transaksi yang sudah error tidak boleh dilanjutkan, karena kondisinya tidak lagi bisa dipercaya.

```sql
ROLLBACK;
SELECT * FROM rekening;
-- Andi 1000, Budi 500   (penambahan ke Budi ikut dibatalkan)
```

Penambahan 2000 ke Budi yang tadinya berhasil **ikut dibatalkan**. Tanpa transaksi, Budi akan mendapat Rp2000 dari udara kosong. Inilah alasan semua operasi keuangan wajib dibungkus transaksi.

(Bahkan jika kamu menulis `COMMIT` setelah error, PostgreSQL akan melakukan ROLLBACK, bukan COMMIT.)

🔍 **Di balik layar: transaksi yang sudah "rusak"**
Setelah sebuah perintah gagal di dalam transaksi, PostgreSQL tidak membiarkanmu melanjutkan seolah tidak terjadi apa-apa. Perintah apa pun yang kamu jalankan berikutnya akan ditolak dengan pesan *current transaction is aborted, commands ignored until end of transaction block*. Satu-satunya jalan keluar adalah ROLLBACK (atau ROLLBACK TO SAVEPOINT, yang dibahas berikut ini). Aturan ketat ini mencegah kamu tanpa sengaja meng-COMMIT setengah transaksi.

Selama transaksi berjalan, perubahanmu juga **tidak terlihat oleh orang lain**. Mereka masih membaca versi lama baris itu (ingat MVCC di Bab 3.1). Baru setelah COMMIT, versi barumu menjadi versi yang berlaku untuk semua orang.

### 5.5 SAVEPOINT: titik simpan di tengah transaksi

`SAVEPOINT` membuat titik kembali di dalam transaksi, sehingga kamu bisa membatalkan **sebagian** langkah tanpa membatalkan semuanya.

```sql
BEGIN;
UPDATE emp_latihan SET salary = salary + 500 WHERE id = 1;    -- langkah A
SAVEPOINT sebelum_b;
UPDATE emp_latihan SET salary = 0;                           -- langkah B: salah, lupa WHERE!
ROLLBACK TO SAVEPOINT sebelum_b;                             -- batalkan B saja
UPDATE emp_latihan SET salary = salary + 500 WHERE id = 3;   -- langkah C
COMMIT;
-- Andi 6500, Ayu 8000, yang lain tidak berubah
```

SAVEPOINT juga cara "menyelamatkan" transaksi yang terkena error di PostgreSQL: `ROLLBACK TO SAVEPOINT` mengembalikan transaksi ke keadaan normal sehingga perintah berikutnya bisa dijalankan lagi.

### 5.6 ACID

Transaksi menjamin empat sifat yang dikenal dengan singkatan **ACID**. Akronim ini diperkenalkan Haerder dan Reuter pada 1983. Istilah ini akan sering kamu dengar di percakapan tim backend.

| Huruf | Sifat | Arti sederhana | Contoh transfer |
| --- | --- | --- | --- |
| **A** | Atomicity | semua atau tidak sama sekali | dua UPDATE berhasil bersama atau batal bersama |
| **C** | Consistency | data selalu memenuhi aturan (constraint) | saldo tidak pernah negatif karena CHECK |
| **I** | Isolation | transaksi yang berjalan bersamaan tidak saling mengganggu | dua transfer bersamaan tidak saling menimpa |
| **D** | Durability | setelah COMMIT, data tetap aman walau server mati | listrik padam setelah COMMIT, saldo tetap tersimpan |

🔍 **Di balik layar: COMMIT berarti "sudah tercatat di jurnal"**
Bagaimana PostgreSQL menjamin data tidak hilang walau server tiba-tiba mati setelah COMMIT? Sebelum mengubah tabel di disk, PostgreSQL menulis setiap perubahan ke sebuah jurnal bernama **WAL** (*Write-Ahead Log*). Saat kamu COMMIT, PostgreSQL memastikan catatan di jurnal itu benar-benar tersimpan di disk, baru kemudian menjawab "COMMIT". Kalau server mati sesudahnya, saat menyala lagi PostgreSQL membaca jurnal dan mengulang perubahan yang belum sempat masuk ke tabel. Itulah huruf D (*Durability*) di ACID. Jurnal yang sama juga dipakai untuk membuat salinan database (replika) dan cadangan.

### 5.7 Transaksi bersamaan: lost update

Ini topik yang sangat relevan untuk backend, karena aplikasi melayani banyak pengguna sekaligus.

**Masalahnya.** Dua orang membaca saldo Andi (1000) di waktu yang hampir bersamaan, lalu masing-masing menghitung saldo baru **di aplikasi** dan menulisnya kembali:

| Waktu | Proses 1 (tarik 300) | Proses 2 (tarik 200) |
| --- | --- | --- |
| 1 | `SELECT saldo` → 1000 | |
| 2 | | `SELECT saldo` → 1000 |
| 3 | hitung 1000 - 300 = 700 | |
| 4 | `UPDATE ... SET saldo = 700` | |
| 5 | | hitung 1000 - 200 = 800 |
| 6 | | `UPDATE ... SET saldo = 800` |

Hasil akhir 800, padahal seharusnya 500. Penarikan 300 **hilang**. Ini disebut **lost update**.

**Solusi 1: biarkan database menghitung (atomic update).**

```sql
UPDATE rekening SET saldo = saldo - 300 WHERE id = 1;
```

Database mengunci baris selama UPDATE, sehingga UPDATE kedua menunggu dan memakai nilai terbaru. Pola "baca di aplikasi, hitung, tulis nilai jadi" adalah sumber bug klasik; pola `SET saldo = saldo - x` menghindarinya.

**Solusi 2: kunci baris saat membaca (`SELECT ... FOR UPDATE`).** Bila logika di aplikasi memang perlu membaca dulu (misalnya memeriksa aturan bisnis yang rumit):

```sql
BEGIN;
SELECT saldo FROM rekening WHERE id = 1 FOR UPDATE;   -- baris dikunci
-- aplikasi memeriksa dan menghitung
UPDATE rekening SET saldo = 700 WHERE id = 1;
COMMIT;                                               -- kunci dilepas
```

Proses lain yang mencoba `SELECT ... FOR UPDATE` atau UPDATE pada baris yang sama akan **menunggu** sampai transaksi ini selesai.

**Isolation level.** PostgreSQL memakai `READ COMMITTED` sebagai bawaan: setiap perintah hanya melihat data yang sudah di-COMMIT sebelum perintah itu mulai. Level yang lebih ketat (`REPEATABLE READ`, `SERIALIZABLE`) memberi perlindungan lebih kuat, dengan konsekuensi beberapa transaksi bisa ditolak dengan error serialization failure dan aplikasi harus siap mengulanginya. Untuk sekarang, cukup tahu bahwa level ini ada dan defaultnya READ COMMITTED; detailnya ada di halaman [Cheat Sheet](/learn/sql/cheatsheet), bagian 9.

**Deadlock.** Jika transaksi A mengunci baris 1 lalu menunggu baris 2, sementara transaksi B mengunci baris 2 lalu menunggu baris 1, keduanya saling menunggu selamanya. Database mendeteksi ini dan membatalkan salah satunya dengan error deadlock. Pencegahan umum: **selalu mengunci baris dalam urutan yang sama** (misalnya urutan id naik) di semua bagian aplikasi.

🔍 **Di balik layar: UPDATE mengunci baris sampai transaksi selesai**
Saat sebuah transaksi meng-UPDATE satu baris, PostgreSQL memasang kunci di baris itu. Transaksi lain yang ingin meng-UPDATE baris yang sama harus **menunggu** sampai transaksi pertama COMMIT atau ROLLBACK. Setelah itu, PostgreSQL membaca ulang nilai terbaru sebelum menerapkan perubahan kedua. Inilah kenapa `SET saldo = saldo - 200` aman dari lost update: perhitungannya memakai nilai terbaru di saat menulis. Pembaca biasa (SELECT) tidak pernah ikut menunggu, berkat MVCC. Akibat lainnya: transaksi yang dibiarkan terbuka lama, misalnya karena lupa COMMIT, membuat orang lain menunggu tanpa tahu sebabnya.

### 5.8 Kebiasaan transaksi yang baik

- **Pendek.** Transaksi yang lama memegang kunci lama, membuat proses lain menunggu. Jangan menunggu input pengguna atau memanggil API luar di tengah transaksi.
- **Selalu diakhiri.** Transaksi yang dibiarkan terbuka (lupa COMMIT/ROLLBACK) memegang kunci dan bisa membuat seluruh aplikasi melambat.
- **Satu unit kerja bisnis = satu transaksi.** Transfer, checkout, pembuatan pesanan beserta item-itemnya.

Di Prisma, ini dilakukan dengan `prisma.$transaction([...])` atau versi interaktif `prisma.$transaction(async (tx) => {...})`. Keduanya menjalankan BEGIN dan COMMIT/ROLLBACK di belakang layar.

> 📌 **Wajib ingat (Bab 5)**
> ```sql
> BEGIN;  ...;  COMMIT;          -- simpan
> BEGIN;  ...;  ROLLBACK;        -- batalkan
> SAVEPOINT s;  ...;  ROLLBACK TO SAVEPOINT s;
> UPDATE t SET saldo = saldo - 300 WHERE id = 1;     -- atomic, aman dari lost update
> SELECT ... FOR UPDATE;                             -- kunci baris saat membaca
> ```
> - Transaksi = **semua berhasil atau semua batal**.
> - Tanpa BEGIN: **autocommit**, setiap perintah langsung permanen.
> - PostgreSQL: **error di transaksi → semua perintah ditolak sampai ROLLBACK**.
> - **ACID** = Atomicity, Consistency, Isolation, Durability.
> - Hindari "baca, hitung di aplikasi, tulis": pakai `SET x = x - n` atau `FOR UPDATE`.
> - Default PostgreSQL: **READ COMMITTED**. Transaksi harus **pendek**.

## Bab 6: CREATE TABLE dan ALTER TABLE

### 6.1 CREATE TABLE lengkap dengan constraint

```sql
CREATE TABLE produk (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sku         TEXT        NOT NULL UNIQUE,
  nama        TEXT        NOT NULL,
  kategori    TEXT        NOT NULL DEFAULT 'umum',
  harga       NUMERIC(12,2) NOT NULL CHECK (harga >= 0),
  stok        INT         NOT NULL DEFAULT 0 CHECK (stok >= 0),
  dept_id     INT         REFERENCES departments(id) ON DELETE SET NULL,
  dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

| Bagian | Arti |
| --- | --- |
| `GENERATED ALWAYS AS IDENTITY` | id dibuat otomatis oleh database (bentuk standar modern; `SERIAL` adalah bentuk lama PostgreSQL) |
| `PRIMARY KEY` | unik dan tidak NULL; otomatis ber-index |
| `NOT NULL` | wajib diisi |
| `UNIQUE` | tidak boleh kembar (NULL boleh lebih dari satu) |
| `DEFAULT nilai` | nilai otomatis bila kolom tidak disebut saat INSERT |
| `CHECK (syarat)` | aturan bebas; baris yang melanggar ditolak |
| `REFERENCES t(k) ON DELETE ...` | foreign key dan perilakunya saat induk dihapus |

**Memilih tipe data** (pengulangan [Section 1](/learn/sql/select), dengan alasan dari sisi desain):

| Data | Tipe | Alasan |
| --- | --- | --- |
| Uang | `NUMERIC(12,2)` | presisi pasti; FLOAT bisa menimbulkan selisih pembulatan |
| Waktu kejadian | `TIMESTAMPTZ` | menyimpan zona waktu ([Section 6](/learn/sql/case-functions), Bab 6.9) |
| Teks bebas | `TEXT` | di PostgreSQL tidak ada keuntungan performa VARCHAR(n) dibanding TEXT; pakai CHECK bila perlu batas panjang |
| Status dengan pilihan tetap | `TEXT` + `CHECK (status IN (...))` atau tipe ENUM | menolak status yang salah ketik |
| Id | `BIGINT IDENTITY` atau `UUID` | UUID umum di Supabase (`gen_random_uuid()`), mudah dibuat di sisi aplikasi |

### 6.2 ALTER TABLE: mengubah struktur

```sql
-- Daftar contoh: jalankan satu per satu, bukan sekaligus.
-- (Setelah RENAME TO, nama emp_latihan tidak ada lagi; tabel contoh belum dibuat.)

-- Tambah kolom
ALTER TABLE emp_latihan ADD COLUMN email TEXT;
ALTER TABLE emp_latihan ADD COLUMN aktif BOOLEAN NOT NULL DEFAULT TRUE;

-- Ganti nama kolom / tabel
ALTER TABLE emp_latihan RENAME COLUMN city TO kota;
ALTER TABLE emp_latihan RENAME TO karyawan_latihan;

-- Ubah tipe data (USING menjelaskan cara konversi)
ALTER TABLE emp_latihan ALTER COLUMN salary TYPE NUMERIC(12,2);
ALTER TABLE contoh ALTER COLUMN kode TYPE INTEGER USING kode::integer;

-- Atur NOT NULL dan DEFAULT
ALTER TABLE emp_latihan ALTER COLUMN city SET NOT NULL;
ALTER TABLE emp_latihan ALTER COLUMN city SET DEFAULT 'Jakarta';
ALTER TABLE emp_latihan ALTER COLUMN city DROP DEFAULT;

-- Tambah / hapus constraint
ALTER TABLE emp_latihan ADD CONSTRAINT emp_email_unik UNIQUE (email);
ALTER TABLE emp_latihan ADD CONSTRAINT emp_kota_cek CHECK (city <> '');
ALTER TABLE emp_latihan DROP CONSTRAINT emp_kota_cek;

-- Hapus kolom (data di kolom itu ikut hilang!)
ALTER TABLE emp_latihan DROP COLUMN email;
```

**Constraint baru diperiksa terhadap data yang sudah ada.** `ALTER TABLE emp_latihan ALTER COLUMN salary SET NOT NULL;` akan **gagal**, karena gaji Fajar NULL:

```
ERROR: column "salary" of relation "emp_latihan" contains null values
```

Data harus dibereskan dulu (isi NULL dengan nilai, atau hapus barisnya), baru constraint bisa ditambahkan. Ini pola penting dalam migrasi (Bab 8.3).

**Memberi nama constraint** (`ADD CONSTRAINT nama ...`) membuat pesan error lebih mudah dipahami dan constraint lebih mudah dihapus nanti. Kalau tidak diberi nama, PostgreSQL membuat nama otomatis seperti `emp_latihan_salary_check`.

🔍 **Di balik layar: ALTER TABLE yang cepat dan yang berat**
Tidak semua ALTER TABLE sama beratnya. Sejak PostgreSQL 11, menambah kolom dengan nilai DEFAULT yang tetap hampir seketika, karena PostgreSQL cukup mencatat nilai bawaan itu di katalog, tanpa menulis ulang setiap baris. Sebaliknya, `SET NOT NULL` harus **membaca seluruh tabel** untuk memastikan tidak ada NULL, dan mengubah tipe kolom sering harus **menulis ulang seluruh tabel**. Selama itu, ALTER TABLE memegang kunci terkuat di tabel tersebut, sehingga bahkan SELECT dari orang lain harus menunggu. Di tabel kecil tidak terasa. Di tabel jutaan baris yang sedang dipakai aplikasi, ini bisa membuat aplikasi macet. Itulah alasan migrasi besar dikerjakan bertahap (Bab 8.3).

### 6.3 View: query yang disimpan

View adalah SELECT yang disimpan dengan nama, dan dipakai seperti tabel. Data tidak disalin; setiap kali view dibaca, query di dalamnya dijalankan.

```sql
CREATE VIEW v_karyawan_aktif AS
SELECT e.id, e.name, d.dept_name, e.salary
FROM emp_latihan e
LEFT JOIN departments d ON e.dept_id = d.id
WHERE e.salary IS NOT NULL;

SELECT * FROM v_karyawan_aktif WHERE dept_name = 'IT';
-- Budi, Agus
```

Kegunaan: menyembunyikan JOIN yang rumit, memberi akses terbatas (pengguna boleh membaca view tetapi tidak tabel aslinya), dan menyeragamkan logika (misalnya selalu mengecualikan baris soft delete). Bedanya dengan CTE ([Section 5](/learn/sql/subquery-cte)): CTE hanya hidup dalam satu query, view tersimpan permanen.

> 📌 **Wajib ingat (Bab 6)**
> ```sql
> CREATE TABLE t (
>   id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
>   nama TEXT NOT NULL,
>   harga NUMERIC(12,2) NOT NULL CHECK (harga >= 0),
>   dept_id INT REFERENCES departments(id),
>   dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
> );
> ALTER TABLE t ADD COLUMN x TEXT;
> ALTER TABLE t ALTER COLUMN x SET NOT NULL;
> ALTER TABLE t ADD CONSTRAINT nama UNIQUE (x);
> ALTER TABLE t DROP COLUMN x;
> CREATE VIEW v AS SELECT ...;
> ```
> - Constraint: **PRIMARY KEY, NOT NULL, UNIQUE, CHECK, FOREIGN KEY, DEFAULT**.
> - Uang: **NUMERIC**. Waktu: **TIMESTAMPTZ**.
> - Constraint baru **diperiksa terhadap data lama**: bereskan data dulu.
> - DROP COLUMN = **data kolom hilang**.

## Bab 7: Upsert, INSERT atau UPDATE

### 7.1 Masalahnya

Saat menyinkronkan data (misalnya impor harian dari sistem lain), kamu sering tidak tahu apakah sebuah baris sudah ada: kalau belum ada, tambahkan; kalau sudah ada, perbarui. Menulis "SELECT dulu, lalu INSERT atau UPDATE" di aplikasi rawan masalah transaksi bersamaan (seperti lost update di Bab 5.7): dua proses sama-sama melihat "belum ada", lalu sama-sama INSERT, dan salah satunya gagal.

**Upsert** (UPDATE + INSERT) melakukan keduanya dalam **satu perintah atomik**.

### 7.2 INSERT ... ON CONFLICT (PostgreSQL)

```sql
INSERT INTO tabel (kolom...) VALUES (...)
ON CONFLICT (kolom_unik) DO UPDATE SET kolom = EXCLUDED.kolom;

INSERT INTO tabel (kolom...) VALUES (...)
ON CONFLICT (kolom_unik) DO NOTHING;
```

`EXCLUDED` adalah baris yang **tadinya akan dimasukkan** (yang ditolak karena konflik). Jadi `EXCLUDED.salary` artinya "gaji dari data baru".

**Contoh: perbarui gaji Andi bila sudah ada, tambahkan bila belum.**

```sql
INSERT INTO emp_latihan (id, name, salary, city)
VALUES (1, 'Andi', 6800, 'Jakarta')
ON CONFLICT (id) DO UPDATE
SET salary = EXCLUDED.salary;
-- INSERT 0 1   (id 1 sudah ada → gaji Andi menjadi 6800; kolom lain tidak berubah)
```

```sql
INSERT INTO emp_latihan (id, name, salary, city)
VALUES (20, 'Kiki', 5200, 'Bogor')
ON CONFLICT (id) DO UPDATE
SET salary = EXCLUDED.salary;
-- INSERT 0 1   (id 20 belum ada → baris baru ditambahkan)
```

**DO NOTHING:** abaikan baris yang sudah ada.

```sql
INSERT INTO emp_latihan (id, name) VALUES (1, 'Andi Lagi')
ON CONFLICT (id) DO NOTHING;
-- INSERT 0 0   (tidak ada yang berubah, tanpa error)
```

**Memakai nilai lama dan baru sekaligus:** tambah stok, bukan menggantinya.

```sql
-- Misalkan tabel stok(sku PRIMARY KEY, jumlah INT)
INSERT INTO stok (sku, jumlah) VALUES ('A-001', 10)
ON CONFLICT (sku) DO UPDATE
SET jumlah = stok.jumlah + EXCLUDED.jumlah;
-- sudah ada 5 → menjadi 15
```

⚠️ **Kolom di ON CONFLICT harus punya constraint UNIQUE atau PRIMARY KEY.** Tanpa itu:

```
ERROR: there is no unique or exclusion constraint matching the ON CONFLICT specification
```

Database hanya bisa mendeteksi "konflik" bila ada aturan keunikan. Ini juga alasan Prisma `upsert()` membutuhkan field `@unique` di bagian `where`.

🔍 **Di balik layar: ON CONFLICT bertanya pada index**
Bagaimana PostgreSQL tahu bahwa sebuah baris "sudah ada"? Ia tidak memindai seluruh tabel. Ia bertanya pada **index UNIQUE** di kolom yang kamu sebut di `ON CONFLICT (kolom)`. Kalau index menemukan nilai yang sama, PostgreSQL menjalankan bagian `DO UPDATE` pada baris yang sudah ada. Kalau tidak, ia menyisipkan baris baru. Seluruh pemeriksaan ini terjadi dalam satu langkah yang tidak bisa diselip proses lain. Itu sebabnya upsert butuh constraint UNIQUE atau PRIMARY KEY: tanpa index itu, tidak ada yang bisa ditanya.

### 7.3 Padanan di database lain

| Database | Upsert |
| --- | --- |
| PostgreSQL | `INSERT ... ON CONFLICT (k) DO UPDATE SET ... EXCLUDED.x` |
| PostgreSQL 15+ | juga `MERGE INTO ... USING ... WHEN MATCHED ... WHEN NOT MATCHED ...` |
| MySQL | `INSERT ... ON DUPLICATE KEY UPDATE x = VALUES(x)` (bentuk baru memakai alias baris) |
| SQL Server | `MERGE INTO ... USING ... WHEN MATCHED ... WHEN NOT MATCHED ...` |
| SQLite | `INSERT ... ON CONFLICT (k) DO UPDATE SET ...` (mirip PostgreSQL) |

> 📌 **Wajib ingat (Bab 7)**
> ```sql
> INSERT INTO t (id, x) VALUES (1, 'baru')
> ON CONFLICT (id) DO UPDATE SET x = EXCLUDED.x;
>
> INSERT INTO t (id, x) VALUES (1, 'baru')
> ON CONFLICT (id) DO NOTHING;
> ```
> - Upsert = INSERT bila belum ada, UPDATE bila sudah ada, **dalam satu perintah atomik**.
> - **EXCLUDED** = data baru yang ditolak karena konflik.
> - Kolom konflik **wajib UNIQUE/PRIMARY KEY**.

## Bab 8: Pola praktis di pekerjaan nyata

### 8.1 Menghapus data duplikat dengan aman

Ini pola gabungan dari [Section 6](/learn/sql/case-functions) (membersihkan teks), [Section 7](/learn/sql/window-functions) (ROW_NUMBER), dan section ini (DELETE dalam transaksi). Permintaan seperti ini sangat sering terjadi di pekerjaan nyata, misalnya setelah impor CSV.

**Permintaan:** di `kontak_impor`, email yang sama (tanpa peduli huruf besar-kecil dan spasi) muncul beberapa kali. Simpan hanya yang **paling baru diimpor**, hapus sisanya.

**Langkah 1: lihat dulu, beri nomor setiap duplikat.**

```sql
WITH r AS (
  SELECT id, email, diimpor_pada,
         LOWER(TRIM(email)) AS email_bersih,
         ROW_NUMBER() OVER (
           PARTITION BY LOWER(TRIM(email))
           ORDER BY diimpor_pada DESC, id DESC
         ) AS rn
  FROM kontak_impor
)
SELECT * FROM r ORDER BY email_bersih, rn;
```

| id | email | diimpor_pada | email_bersih | rn |
| --- | --- | --- | --- | --- |
| 4 | `ANDI@Mail.com·` | 2025-03-01 | andi@mail.com | 1 |
| 2 | andi@mail.com | 2025-02-01 | andi@mail.com | 2 |
| 1 | andi@mail.com | 2025-01-01 | andi@mail.com | 3 |
| 3 | budi@mail.com | 2025-01-15 | budi@mail.com | 1 |
| 5 | budi@mail.com | 2025-01-10 | budi@mail.com | 2 |

Baris dengan `rn = 1` disimpan; `rn > 1` (id 2, 1, 5) akan dihapus. Tanpa `LOWER(TRIM(...))`, baris id 4 dianggap email berbeda dan lolos sebagai "bukan duplikat".

**Langkah 2: hapus di dalam transaksi, periksa, baru COMMIT.**

```sql
BEGIN;

WITH r AS (
  SELECT id,
         ROW_NUMBER() OVER (
           PARTITION BY LOWER(TRIM(email))
           ORDER BY diimpor_pada DESC, id DESC
         ) AS rn
  FROM kontak_impor
)
DELETE FROM kontak_impor
WHERE id IN (SELECT id FROM r WHERE rn > 1);
-- DELETE 3

SELECT * FROM kontak_impor ORDER BY id;
-- id 3 (budi@mail.com), id 4 (ANDI@Mail.com )

COMMIT;
```

**Langkah 3: rapikan dan cegah duplikat terulang.**

```sql
UPDATE kontak_impor SET email = LOWER(TRIM(email));
-- UPDATE 2

CREATE UNIQUE INDEX kontak_email_unik ON kontak_impor (LOWER(TRIM(email)));
```

Index unik pada **ekspresi** `LOWER(TRIM(email))` (fitur PostgreSQL) menolak email baru yang hanya berbeda huruf besar-kecil atau spasi. Membersihkan duplikat tanpa memasang pencegahnya hanya menunda masalah yang sama.

### 8.2 Mengisi kolom updated_at secara otomatis

Banyak tabel punya kolom `updated_at` yang harus berubah setiap kali baris diubah. Mengandalkan setiap UPDATE di aplikasi untuk mengisinya rawan terlupa. PostgreSQL bisa melakukannya otomatis dengan **trigger**:

```sql
-- Tabel produk (Bab 6.1) belum punya kolom updated_at. Tanpa kolom ini,
-- trigger tetap terpasang, tapi setiap UPDATE produk gagal:
-- ERROR: record "new" has no field "updated_at"
ALTER TABLE produk ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_produk_updated_at
BEFORE UPDATE ON produk
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

Trigger adalah topik lanjut; cukup kenali bahwa ia ada. Prisma punya `@updatedAt` yang mengisi kolom ini dari sisi aplikasi, dengan catatan bahwa perubahan langsung lewat SQL tidak akan mengisinya.

### 8.3 Migrasi yang aman

Dengan pengalaman migrasi di Supabase, kamu pasti tahu bahwa mengubah struktur tabel yang sedang dipakai aplikasi adalah saat paling rawan. Beberapa pola yang dipakai tim berpengalaman:

**1. Menambah kolom wajib (NOT NULL) ke tabel yang sudah berisi data.** Jangan langsung `ADD COLUMN ... NOT NULL` tanpa default; itu gagal karena baris lama tidak punya nilai. Lakukan bertahap:

```sql
-- Langkah 1: tambah kolom yang boleh NULL
ALTER TABLE emp_latihan ADD COLUMN email TEXT;

-- Langkah 2: isi data lama (backfill)
UPDATE emp_latihan SET email = LOWER(name) || '@perusahaan.co.id' WHERE email IS NULL;

-- Langkah 3: baru jadikan wajib
ALTER TABLE emp_latihan ALTER COLUMN email SET NOT NULL;
```

Alternatifnya, `ADD COLUMN ... NOT NULL DEFAULT nilai` langsung mengisi semua baris lama dengan nilai default. Di PostgreSQL versi modern, menambah kolom dengan default konstan seperti ini cepat karena tidak perlu menulis ulang seluruh tabel.

**2. Mengganti nama kolom tanpa merusak aplikasi (expand and contract).** `RENAME COLUMN` langsung membuat kode aplikasi yang memakai nama lama error. Pola aman: tambah kolom baru, isi dari kolom lama, ubah aplikasi agar menulis ke keduanya lalu membaca dari yang baru, dan setelah semua versi aplikasi lama berhenti, hapus kolom lama.

**3. Bungkus migrasi dalam transaksi.** Karena DDL PostgreSQL transaksional (Bab 4.4), migrasi yang gagal di tengah jalan bisa dibatalkan seluruhnya, sesuai pengalamanmu melakukan rollback. Beberapa perintah tidak bisa berjalan di dalam transaksi, misalnya `CREATE INDEX CONCURRENTLY`, sehingga alat migrasi biasanya menjalankannya terpisah.

**4. UPDATE besar dicicil (batch).** Mengubah jutaan baris dalam satu transaksi memegang kunci lama dan membebani database. Pecah berdasarkan rentang id:

```sql
UPDATE tabel_besar SET status = 'arsip' WHERE id BETWEEN 1 AND 10000 AND status = 'lama';
UPDATE tabel_besar SET status = 'arsip' WHERE id BETWEEN 10001 AND 20000 AND status = 'lama';
-- dan seterusnya
```

**5. Uji migrasi di salinan data.** Supabase menyediakan fitur branching dan project terpisah untuk ini; jalankan migrasi di sana sebelum di production.

> 📌 **Wajib ingat (Bab 8)**
> - Hapus duplikat: **ROW_NUMBER di CTE → lihat dulu → DELETE `rn > 1` dalam transaksi → pasang UNIQUE**.
> - Tambah kolom wajib: **tambah nullable → isi → SET NOT NULL** (atau langsung dengan DEFAULT).
> - Rename kolom di sistem yang berjalan: **expand and contract**.
> - Migrasi dalam **transaksi**; UPDATE besar **dicicil**.

## Bab 9: Strategi mengubah data

### 9.1 Checklist sebelum menjalankan

| No | Pertanyaan | Jika jawabannya "tidak" |
| --- | --- | --- |
| 1 | Apakah ini database yang benar (bukan production tanpa sengaja)? | berhenti |
| 2 | Sudahkah saya menjalankan SELECT dengan WHERE yang sama dan memeriksa hasilnya? | jalankan dulu |
| 3 | Apakah jumlah baris yang akan terkena sesuai harapan? | periksa WHERE |
| 4 | Apakah WHERE menangani NULL dengan benar (`IS NULL`, NOT EXISTS)? | perbaiki |
| 5 | Apakah saya di dalam transaksi (`BEGIN`)? | tulis BEGIN |
| 6 | Apakah ada backup bila perubahannya besar? | buat salinan |
| 7 | Apakah constraint akan menolak data yang salah? | pertimbangkan menambah constraint |

### 9.2 Kamus kata permintaan ke perintah

| Kata di permintaan | Perintah |
| --- | --- |
| "tambahkan", "masukkan", "daftarkan" | `INSERT INTO ... VALUES` |
| "salin", "arsipkan", "pindahkan ke tabel lain" | `INSERT INTO ... SELECT` |
| "ubah", "perbarui", "naikkan", "koreksi" | `UPDATE ... SET ... WHERE` |
| "naikkan berbeda per kategori" | `UPDATE ... SET x = CASE ...` |
| "berdasarkan data di tabel lain" | subquery di WHERE/SET, atau `UPDATE ... FROM` |
| "hapus", "buang" | `DELETE FROM ... WHERE` |
| "hapus yang tidak punya ..." | `DELETE ... WHERE NOT EXISTS` |
| "kosongkan tabel" | `TRUNCATE` |
| "tambah jika belum ada, perbarui jika sudah ada" | `INSERT ... ON CONFLICT DO UPDATE` |
| "abaikan jika sudah ada" | `INSERT ... ON CONFLICT DO NOTHING` |
| "hapus duplikat, simpan satu" | `ROW_NUMBER` + `DELETE ... WHERE rn > 1` |
| "harus berhasil semua atau tidak sama sekali" | `BEGIN ... COMMIT` / `ROLLBACK` |
| "buat tabel", "tambah kolom", "aturan tidak boleh negatif" | `CREATE TABLE`, `ALTER TABLE`, `CHECK` |

## Bab 10: Ringkasan satu halaman

### Syntax inti

```sql
-- INSERT
INSERT INTO t (a, b) VALUES (1, 'x'), (2, 'y');
INSERT INTO t (a, b) SELECT a, b FROM s WHERE ...;

-- UPDATE
UPDATE t SET a = a * 1.10, b = 'z' WHERE id = 1;

-- DELETE
DELETE FROM t WHERE id = 1;

-- Transaksi
BEGIN;  ...;  COMMIT;     -- atau ROLLBACK;

-- Upsert (PostgreSQL)
INSERT INTO t (id, a) VALUES (1, 'x') ON CONFLICT (id) DO UPDATE SET a = EXCLUDED.a;

-- Struktur
CREATE TABLE t (id INT PRIMARY KEY, a TEXT NOT NULL, b NUMERIC(10,2) CHECK (b >= 0));
ALTER TABLE t ADD COLUMN c TEXT;
DROP TABLE IF EXISTS t;
```

### Dua belas aturan emas Section 8

1. **Jangan berlatih di production atau tabel asli.**
2. **SELECT dulu** dengan WHERE yang sama; **WHERE ditulis lebih dulu**.
3. **BEGIN → ubah → periksa jumlah baris dan hasil → COMMIT/ROLLBACK.**
4. INSERT: **selalu tulis daftar kolom**.
5. UPDATE: beberapa kolom dipisah **koma**; satu baris pakai **primary key**.
6. `= NULL` di UPDATE/DELETE mengenai **0 baris**; NOT IN dengan NULL berbahaya: pakai **NOT EXISTS**.
7. UPDATE/DELETE dengan tabel lain: **wajib syarat penghubung**.
8. **Constraint** menjaga data dari semua jalan; constraint baru diperiksa terhadap data lama.
9. DELETE = baris, TRUNCATE = semua baris, DROP = tabel. PostgreSQL bisa me-ROLLBACK DDL.
10. Error dalam transaksi PostgreSQL: **semua perintah ditolak sampai ROLLBACK**.
11. Hindari "baca-hitung-tulis" di aplikasi: **`SET x = x - n`** atau **`FOR UPDATE`**.
12. Upsert: kolom konflik **wajib UNIQUE**; `EXCLUDED` = data baru.

### Perbandingan antar database

| Kebutuhan | PostgreSQL | MySQL | SQL Server |
| --- | --- | --- | --- |
| Mulai transaksi | `BEGIN` | `START TRANSACTION` / `BEGIN` | `BEGIN TRANSACTION` |
| Kembalikan baris yang diubah | `RETURNING` | tidak ada | `OUTPUT` |
| UPDATE dengan tabel lain | `UPDATE a SET ... FROM b WHERE ...` | `UPDATE a JOIN b ON ... SET ...` | `UPDATE a SET ... FROM a JOIN b ON ...` |
| DELETE dengan tabel lain | `DELETE FROM a USING b WHERE ...` | `DELETE a FROM a JOIN b ON ...` | `DELETE a FROM a JOIN b ON ...` |
| Upsert | `ON CONFLICT ... DO UPDATE` / `MERGE` (15+) | `ON DUPLICATE KEY UPDATE` | `MERGE` |
| Id otomatis | `GENERATED ... AS IDENTITY`, `SERIAL` | `AUTO_INCREMENT` | `IDENTITY(1,1)` |
| DDL bisa di-ROLLBACK | ya | tidak | sebagian besar ya |
| Salin struktur tabel | `CREATE TABLE b (LIKE a INCLUDING ALL)` | `CREATE TABLE b LIKE a` | `SELECT * INTO b FROM a WHERE 1 = 0` (tanpa constraint) |

## Bab 11: Latihan ketelitian

Di section-section sebelumnya, keanehan yang terlewat menghasilkan laporan yang salah. Di section ini, keanehan yang terlewat **mengubah data sungguhan**. Karena itu, latihan ini punya satu aturan tambahan yang tidak boleh dilanggar: **setiap perintah yang mengubah data dijalankan di dalam `BEGIN`, diperiksa, lalu diakhiri `ROLLBACK`**. Jalankan script reset sebelum setiap tugas.

Untuk setiap tugas, lakukan tiga hal:

1. Tulis perintahnya, jalankan versi SELECT-nya dulu, lalu jalankan perintahnya di dalam `BEGIN ... ROLLBACK`.
2. Periksa hasilnya dengan lima pertanyaan ketelitian, lalu catat keanehan yang kamu temukan.
3. Tulis satu pertanyaan atau catatan untuk peminta **sebelum** perintahnya dijalankan sungguhan.

**Lima pertanyaan ketelitian:** ada NULL? ada nilai kembar? permintaannya bisa dibaca dua cara? ada yang seharusnya muncul tapi tidak muncul? jumlah barisnya masuk akal?

Untuk Section 8, tambahkan tiga pertanyaan:

- **Berapa baris yang akan berubah, dan apakah angka itu masuk akal?** Pesan `UPDATE 3` atau `DELETE 5` adalah peringatan terakhirmu.
- **Apakah perintah ini aman dijalankan dua kali?** Kalau tidak, catat bahwa ia sudah dijalankan.
- **Apakah aku sedang mengarang data?** Mengisi nilai yang tidak diketahui dengan tebakan bukan merapikan data, tapi mengubah fakta.

### 11.1 Permintaan kerja

**Tugas 1. Pesan dari Pak Dodi (Keuangan)**
> "Gaji semua karyawan departemen IT naik 10% mulai bulan ini. Tolong diproses."

**Tugas 2. Pesan dari Bu Rina (HR)**
> "Ada gaji yang masih kosong. Isi saja dengan rata-rata gaji perusahaan, biar laporannya rapi."

**Tugas 3. Pesan dari Mas Yoga (HR)**
> "Karyawan yang belum punya departemen, pindahkan saja ke Finance. Finance kan masih kosong."

**Tugas 4. Pesan dari Pak Dodi**
> "Hapus karyawan yang belum pernah menangani pesanan. Data kita kebanyakan."

**Tugas 5. Pesan dari Mbak Sinta (tim fasilitas)**
> "Kantor Jakarta kita di Jakarta Pusat. Tolong ganti kota karyawan Jakarta jadi 'Jakarta Pusat'."

**Tugas 6. Pesan dari tim keuangan**
> "Tolong transfer 1.500 dari rekening Andi ke rekening Budi."

**Tugas 7. Pesan dari Bu Rina**
> "Ada karyawan baru: Gita, id 9, departemen 7, gaji 7.000. Tolong dimasukkan."

**Tugas 8. Pesan dari tim data**
> "Tabel `kontak_impor` banyak duplikat email. Simpan yang paling baru diimpor saja, hapus sisanya."

**Tugas 9. Pesan dari Pak Dodi**
> "Kenaikan gaji tahunan: 10% untuk karyawan Jakarta, 5% untuk kota lain."

**Tugas 10. Pesan dari tim aplikasi**
> "Kolom `salary` harus wajib diisi mulai sekarang. Tolong ubah jadi NOT NULL."

### 11.2 Periksa perintah rekanmu

**Tugas 11.** Rekanmu ingin memindahkan Budi ke Bandung. Apa yang terjadi?

```sql
UPDATE emp_latihan SET city = 'Bandung';
```

**Tugas 12.** Rekanmu memakai perintah ini untuk menghapus karyawan tanpa pesanan. Hari ini perintahnya bekerja. Kapan perintah yang sama tiba-tiba tidak menghapus apa pun, tanpa error?

```sql
DELETE FROM emp_latihan
WHERE id NOT IN (SELECT employee_id FROM orders);
```

**Tugas 13.** Aplikasi rekanmu memotong saldo dengan cara berikut: baca saldo, hitung di aplikasi, lalu tulis hasilnya. Dua penarikan terjadi hampir bersamaan, 200 dan 300, dari saldo 1.000. Saldo akhirnya 800. Apa yang terjadi?

```sql
-- Proses A                              -- Proses B
SELECT saldo FROM rekening WHERE id = 1; -- SELECT saldo FROM rekening WHERE id = 1;
-- aplikasi menghitung 1000 - 200        -- aplikasi menghitung 1000 - 300
UPDATE rekening SET saldo = 800          -- UPDATE rekening SET saldo = 700
WHERE id = 1;                            -- WHERE id = 1;
```

**Tugas 14.** Sebelum mengubah data besar, rekanmu membuat cadangan dengan perintah ini, lalu merasa aman. Apa yang kurang?

```sql
CREATE TABLE emp_backup AS SELECT * FROM emp_latihan;
```

### 11.3 Pembahasan

**Tugas 1**

Lihat dulu siapa yang akan terdampak:

```sql
SELECT name, salary, salary * 1.10 AS gaji_baru
FROM emp_latihan
WHERE dept_id = 2;
```

Lalu jalankan di dalam transaksi:

```sql
BEGIN;
UPDATE emp_latihan
SET salary = salary * 1.10
WHERE dept_id = 2
RETURNING name, salary;
-- Budi 9900, Agus 9350, Fajar NULL
-- UPDATE 3
ROLLBACK;
```

🔎 Pesannya **`UPDATE 3`**, tapi hanya dua gaji yang benar-benar berubah. Fajar ikut terhitung sebagai baris yang di-update, padahal gajinya tetap NULL, karena NULL dikali 1,10 tetap NULL. Kalau kamu hanya membaca pesan `UPDATE 3`, kamu akan mengira tiga orang sudah naik gaji. Itulah gunanya `RETURNING`.

💬 "Pak, Budi dan Agus sudah naik. Fajar belum bisa diproses karena gaji dasarnya belum tercatat."

**Tugas 2**

Perintahnya mudah:

```sql
BEGIN;
UPDATE emp_latihan
SET salary = (SELECT AVG(salary) FROM emp_latihan)
WHERE salary IS NULL
RETURNING name, salary;
-- Fajar 6857.14
ROLLBACK;
```

🔎 Tapi ini **mengarang data**. Gaji Fajar sebenarnya tidak diketahui, dan angka 6.857,14 bukan gajinya, melainkan tebakan. Setelah perintah ini di-COMMIT, tidak ada yang bisa membedakan angka tebakan dari angka asli. Laporan berikutnya akan menghitung rata-rata dari data yang sebagian dikarang, dan bagian penggajian bisa saja membayar Fajar dengan angka itu. "Biar laporannya rapi" bukan alasan yang cukup. Kekosongan yang jujur lebih baik daripada angka palsu yang rapi.

💬 "Bu, saya sarankan jangan diisi rata-rata, karena nanti tidak bisa dibedakan dari gaji asli. Bisa minta angka gaji Fajar yang sebenarnya dari bagian penggajian?"

**Tugas 3**

```sql
BEGIN;
UPDATE emp_latihan
SET dept_id = 4
WHERE dept_id IS NULL
RETURNING name, dept_id;
-- Eko 4
-- UPDATE 1
ROLLBACK;
```

🔎 Secara teknis perintah ini lancar, karena departemen 4 ada. Tapi alasannya ("Finance kan masih kosong") bukan alasan penempatan kerja. Eko tinggal di Medan, dan tidak ada data apa pun yang menunjukkan ia bekerja di bagian keuangan. Mengisi departemen hanya supaya tidak kosong sama dengan Tugas 2: mengubah fakta demi kerapian. Laporan Finance setelahnya akan menunjukkan satu karyawan yang mungkin tidak pernah bekerja di sana.

💬 "Mas, Eko sebenarnya bekerja di bagian apa? Kalau memang Finance, saya proses. Kalau belum jelas, lebih aman dibiarkan kosong dulu."

**Tugas 4**

```sql
SELECT e.name, e.dept_id
FROM emp_latihan e
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.employee_id = e.id);
-- Budi, Citra, Dewi, Eko, Fajar
```

🔎 Perintah ini akan menghapus **5 dari 8 karyawan**, lebih dari setengah perusahaan. Itu angka yang seharusnya membuatmu berhenti. Budi dan Fajar ada di IT, Citra di HR. Mereka mungkin tidak pernah menjual karena memang bukan tugasnya. Menghapus data karyawan juga bukan keputusan teknis, melainkan keputusan bisnis dan hukum: riwayat penggajian, kontrak, dan pajak mereka bergantung pada data itu. Kalau memang ada karyawan yang sudah keluar, pola yang lebih aman adalah *soft delete* (Bab 4.5): tandai sebagai tidak aktif, jangan dihapus.

💬 "Pak, perintah ini akan menghapus 5 dari 8 karyawan, termasuk tim IT dan HR yang memang tidak menjual. Apakah yang dimaksud karyawan yang sudah keluar? Kalau iya, saya sarankan ditandai tidak aktif, bukan dihapus."

**Tugas 5**

```sql
BEGIN;
UPDATE emp_latihan
SET city = 'Jakarta Pusat'
WHERE city = 'Jakarta'
RETURNING name;
-- Andi, Ayu, Dewi, Fajar
-- UPDATE 4
ROLLBACK;
```

🔎 Kolom `city` berisi kota tempat karyawan tinggal atau bekerja? Kalau isinya domisili, karyawan Jakarta bisa saja tinggal di Jakarta Selatan atau Jakarta Timur, dan perintah ini mengubah fakta tentang mereka. Kalau isinya lokasi kantor, perubahan ini masuk akal. Ada juga efek samping: laporan dan query lain yang memakai `WHERE city = 'Jakarta'` tiba-tiba kehilangan empat orang ini.

💬 "Mbak, kolom kota ini maksudnya domisili atau lokasi kantor? Kalau domisili, saya tidak bisa mengubahnya tanpa data alamat. Ada juga laporan lain yang memakai nama 'Jakarta', jadi perlu ikut disesuaikan."

**Tugas 6**

```sql
BEGIN;
UPDATE rekening SET saldo = saldo + 1500 WHERE id = 2;  -- Budi bertambah
UPDATE rekening SET saldo = saldo - 1500 WHERE id = 1;  -- Andi berkurang
-- ERROR: new row for relation "rekening" violates check constraint "rekening_saldo_check"
ROLLBACK;
```

🔎 Saldo Andi hanya 1.000, jadi pemotongan 1.500 ditolak oleh constraint `CHECK (saldo >= 0)`. Yang penting adalah apa yang terjadi pada Budi: penambahan 1.500 sudah berhasil dijalankan **sebelum** error. Karena keduanya ada di dalam satu transaksi, setelah ROLLBACK saldo Budi kembali ke 500. Tanpa transaksi, dalam mode autocommit, Budi akan mendapat 1.500 dari udara kosong, dan uang perusahaan hilang. Setelah error, PostgreSQL juga menolak perintah apa pun di transaksi itu (*current transaction is aborted*) sampai kamu menjalankan ROLLBACK.

💬 "Transfer ditolak: saldo Andi hanya 1.000. Tidak ada saldo yang berubah."

**Tugas 7**

```sql
BEGIN;
INSERT INTO emp_latihan (id, name, dept_id, salary)
VALUES (9, 'Gita', 7, 7000);
-- ERROR: insert or update on table "emp_latihan" violates foreign key constraint
-- DETAIL: Key (dept_id)=(7) is not present in table "departments".
ROLLBACK;
```

🔎 Departemen 7 tidak ada. Constraint foreign key menolak data ini, dan itu kabar baik. Godaan berikutnya adalah membuat departemen 7 sendiri, atau mengganti angkanya dengan tebakan. Keduanya salah. Kemungkinan besar Bu Rina salah ketik. Satu hal lagi: id 9 sudah dipakai oleh pesanan 106 di tabel `orders` sebagai `employee_id`. Kalau Gita mendapat id 9, pesanan "yatim" itu tiba-tiba tercatat atas nama Gita, karyawan yang baru masuk hari ini.

💬 "Bu, departemen 7 tidak ada di sistem. Gita masuk departemen apa? Satu lagi, id 9 sudah tercatat di sebuah pesanan lama. Sebaiknya Gita memakai id lain supaya pesanan itu tidak tercatat atas namanya."

**Tugas 8**

Lihat dulu nomor urut setiap baris:

```sql
SELECT id, email, diimpor_pada,
       ROW_NUMBER() OVER (PARTITION BY LOWER(TRIM(email))
                          ORDER BY diimpor_pada DESC, id DESC) AS rn
FROM kontak_impor
ORDER BY LOWER(TRIM(email)), rn;
```

Lalu hapus yang bukan nomor 1, di dalam transaksi:

```sql
BEGIN;
WITH r AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY LOWER(TRIM(email))
                                ORDER BY diimpor_pada DESC, id DESC) AS rn
  FROM kontak_impor
)
DELETE FROM kontak_impor
WHERE id IN (SELECT id FROM r WHERE rn > 1)
RETURNING *;
-- terhapus: 1, 2, 5
SELECT * FROM kontak_impor;
-- tersisa: 3 (budi@mail.com) dan 4 ('ANDI@Mail.com ')
ROLLBACK;
```

🔎 Yang tersisa untuk Andi adalah baris 4, **versi paling berantakan**: huruf besar dan spasi di akhir. "Paling baru" tidak sama dengan "paling bersih". Kalau dibiarkan, email itu bisa gagal dipakai untuk mengirim. Rapikan sekalian di transaksi yang sama: `UPDATE kontak_impor SET email = LOWER(TRIM(email));`. Tanpa `LOWER(TRIM(...))` di PARTITION BY, baris 4 juga tidak akan dianggap duplikat sama sekali.

💬 "Duplikat sudah bisa dihapus, tersisa dua kontak. Email Andi yang tersisa perlu dirapikan sekalian. Setelah itu, saya sarankan pasang constraint UNIQUE supaya duplikat tidak masuk lagi."

**Tugas 9**

```sql
BEGIN;
UPDATE emp_latihan
SET salary = salary * CASE WHEN city = 'Jakarta' THEN 1.10 ELSE 1.05 END
RETURNING name, city, salary;
-- UPDATE 8
ROLLBACK;
```

🔎 Ada dua hal. Pertama, `UPDATE 8`, tapi Fajar tetap NULL, sama seperti Tugas 1. Kedua, dan yang lebih berbahaya: **perintah ini tidak aman dijalankan dua kali**. Kalau terjalankan ulang, entah karena kamu ragu sudah atau belum, atau karena script dijalankan dua kali, semua orang mendapat kenaikan ganda. Tidak ada error yang muncul. Catat dengan jelas kapan perintah ini dijalankan, atau lebih baik lagi, simpan riwayat kenaikan di tabel tersendiri.

💬 "Pak, kenaikan sudah diproses untuk 7 karyawan, Fajar menyusul setelah gajinya tercatat. Saya catat tanggal prosesnya supaya tidak terproses ulang."

**Tugas 10**

```sql
BEGIN;
ALTER TABLE emp_latihan ALTER COLUMN salary SET NOT NULL;
-- ERROR: column "salary" of relation "emp_latihan" contains null values
ROLLBACK;
```

🔎 Constraint baru diperiksa terhadap **data yang sudah ada**, dan gaji Fajar masih NULL. Godaannya adalah mengisi gaji Fajar dengan 0 atau rata-rata supaya perintahnya lolos. Itu sama dengan Tugas 2: mengarang data supaya aturan teknis terpenuhi. Gaji asli Fajar harus didapat dulu.

💬 "Belum bisa diubah karena ada satu karyawan, Fajar, yang gajinya belum tercatat. Begitu gajinya diisi, aturan ini bisa langsung dipasang."

**Tugas 11**

Tanpa WHERE, **semua 8 karyawan** dipindah ke Bandung. Perbaikannya:

```sql
BEGIN;
UPDATE emp_latihan SET city = 'Bandung' WHERE id = 2 RETURNING name, city;
-- UPDATE 1
COMMIT;  -- hanya setelah melihat 1 baris yang benar
```

Kebiasaan yang menyelamatkan: tulis WHERE **lebih dulu** sebelum SET, dan selalu cek pesan `UPDATE n` sebelum COMMIT.

**Tugas 12**

Begitu tabel `orders` berisi satu pesanan dengan `employee_id` NULL, misalnya pesanan yang belum ditugaskan ke siapa pun, `NOT IN` tidak pernah TRUE untuk siapa pun. Perintahnya menghasilkan `DELETE 0` tanpa error. Untuk DELETE, akibat ini kebetulan "aman". Tapi pola yang sama di `UPDATE` atau laporan akan diam-diam salah. Pakai `NOT EXISTS`.

**Tugas 13**

Ini *lost update*. Kedua proses membaca saldo 1.000 sebelum salah satunya menulis. Proses A menulis 800, lalu proses B menimpanya dengan 700, atau sebaliknya. Satu penarikan hilang, dan saldo akhirnya salah 200 atau 300. Perbaikannya: biarkan database yang menghitung dengan nilai terbaru di saat menulis.

```sql
UPDATE rekening SET saldo = saldo - 200 WHERE id = 1;
```

Kalau aplikasi memang harus membaca dulu sebelum memutuskan, kunci barisnya dengan `SELECT ... FOR UPDATE` di dalam transaksi, sehingga proses kedua harus menunggu.

**Tugas 14**

`CREATE TABLE ... AS` hanya menyalin kolom dan data. **Tidak ada constraint yang ikut**: tidak ada primary key, foreign key, NOT NULL, atau CHECK. Untuk cadangan sementara sebelum perubahan, ini cukup. Tapi kalau suatu hari tabel cadangan ini dipakai untuk mengembalikan data, ia tidak akan menolak data yang salah. Catat juga kapan cadangan dibuat. Cadangan sebaiknya dihapus setelah perubahan terbukti aman, supaya tidak ada yang tanpa sengaja memakai data lama.

### 11.4 Menilai dirimu sendiri

| Yang dihitung | Cara menghitung |
| --- | --- |
| **Perintah benar** | Berapa tugas yang perintahnya tepat dan dijalankan di dalam `BEGIN ... ROLLBACK` (dari 14) |
| **Keanehan ditemukan sendiri** | Berapa keanehan di Tugas 1-10 yang kamu catat **sebelum** membaca pembahasan |

Perhatian khusus untuk Tugas 2, 3, 4, dan 9. Keempatnya adalah permintaan yang secara teknis berhasil tanpa error, tapi mengubah fakta, menghapus terlalu banyak, atau tidak aman diulang. Di pekerjaan sungguhan, kemampuan untuk berhenti dan bertanya di momen seperti ini lebih berharga daripada kemampuan menulis perintahnya.

| Hasil | Langkah berikutnya |
| --- | --- |
| Perintah hampir semua benar, keanehan banyak ditemukan | Siap lanjut ke [Section 9](/learn/sql/indexes-explain) |
| Perintah benar, keanehan sedikit ditemukan | Ulangi latihan besok, dan sebelum setiap perintah, tanyakan "apakah aku sedang mengarang data?" |
| Perintah banyak yang salah | Baca ulang Bab 1, 3, dan 5, lalu coba lagi |

## Bab 12: Jelaskan dengan kata-katamu

Bayangkan rekan baru di timmu bertanya hal-hal berikut. Jawab dengan suara, satu sampai tiga kalimat, tanpa melihat catatan. Setelah itu, bandingkan dengan contoh jawaban.

| Pertanyaan rekan baru | Contoh jawaban |
| --- | --- |
| "Gimana cara ubah data di production dengan aman?" | Jalankan SELECT dengan WHERE yang sama dulu, kerjakan di dalam transaksi, periksa jumlah baris dan hasilnya sebelum COMMIT, dan buat cadangan untuk perubahan besar. Idealnya diuji dulu di lingkungan staging. |
| "DELETE, TRUNCATE, DROP bedanya apa?" | DELETE menghapus baris tertentu dan bisa memakai WHERE. TRUNCATE mengosongkan seluruh tabel dengan cepat. DROP menghapus tabel beserta strukturnya. |
| "Transaksi itu apa?" | Sekumpulan perintah yang diperlakukan sebagai satu kesatuan: semuanya disimpan dengan COMMIT, atau semuanya dibatalkan dengan ROLLBACK. |
| "ACID itu apa?" | Atomicity: semua atau tidak sama sekali. Consistency: data selalu memenuhi aturan. Isolation: transaksi bersamaan tidak saling mengganggu. Durability: setelah COMMIT, data aman walau sistem mati. |
| "Autocommit itu apa?" | Mode di mana setiap perintah otomatis menjadi transaksinya sendiri dan langsung tersimpan, kecuali dimulai dengan BEGIN. |
| "SAVEPOINT buat apa?" | Titik simpan di dalam transaksi, supaya kamu bisa membatalkan sebagian langkah tanpa membatalkan seluruh transaksi. |
| "Lost update itu apa?" | Dua proses membaca nilai yang sama lalu menulis hasil hitungannya masing-masing, sehingga satu perubahan hilang. Cegah dengan UPDATE atomik seperti `SET saldo = saldo - x`, atau kunci baris dengan `SELECT ... FOR UPDATE`. |
| "Deadlock itu apa?" | Dua transaksi saling menunggu kunci yang dipegang satu sama lain. Database membatalkan salah satunya. Cegah dengan mengunci baris dalam urutan yang sama dan menjaga transaksi tetap pendek. |
| "Constraint ada apa aja?" | PRIMARY KEY, FOREIGN KEY, UNIQUE, NOT NULL, CHECK, dan DEFAULT. |
| "Kenapa perlu constraint kalau aplikasi udah validasi?" | Data bisa masuk dari banyak jalan: aplikasi lain, script, atau admin. Constraint menjaga semua jalan itu, dan menjadi lapisan pertahanan terakhir. |
| "ON DELETE CASCADE itu apa?" | Opsi foreign key yang membuat baris anak ikut terhapus saat induknya dihapus. Pakai dengan hati-hati karena bisa menghapus banyak data sekaligus. |
| "Upsert itu apa?" | INSERT kalau baris belum ada, UPDATE kalau sudah ada, dalam satu perintah. Di PostgreSQL ditulis `INSERT ... ON CONFLICT DO UPDATE`, dan butuh constraint UNIQUE. |
| "Gimana hapus duplikat dan sisakan satu?" | ROW_NUMBER dengan PARTITION BY kolom kunci, lihat hasilnya, hapus yang nomornya lebih dari 1 di dalam transaksi, lalu pasang UNIQUE supaya tidak terulang. |
| "Soft delete itu apa?" | Menandai baris sebagai terhapus, misalnya dengan kolom `deleted_at`, alih-alih menghapusnya. Data bisa dipulihkan dan riwayat terjaga, tapi setiap query harus menyaring baris yang sudah ditandai. |
| "Gimana tambah kolom NOT NULL ke tabel yang udah ada isinya?" | Tambahkan kolom yang boleh NULL, isi data lama dengan nilai yang benar, lalu ubah menjadi NOT NULL. Atau langsung tambahkan dengan nilai DEFAULT kalau semua baris memang layak mendapat nilai itu. |

## Penutup

Dengan Section 8, kamu sudah menguasai SQL dari dua sisi: membaca dan menulis. Lebih dari itu, kamu sekarang punya **kebiasaan keselamatan** yang membedakan orang yang bisa dipercaya memegang database production dengan orang yang hanya bisa menulis query. Bagi perusahaan, terutama tim backend, kebiasaan ini sering lebih penting daripada kemampuan menulis query yang rumit.

Pengalaman migrasi dan rollback-mu di Supabase sekarang punya nama-nama yang tepat: transaksi, DDL transaksional, constraint yang menolak data lama, expand and contract. Memakai istilah ini membuat percakapan dengan tim backend jauh lebih lancar.

**Checklist sebelum lanjut.** Pastikan kamu bisa melakukan semua ini **tanpa melihat catatan**:

- [ ] Menjelaskan lima kebiasaan keselamatan sebelum mengubah data.
- [ ] Menulis INSERT satu baris, banyak baris, dan INSERT ... SELECT.
- [ ] Menulis UPDATE dengan ekspresi, CASE, subquery, dan data dari tabel lain.
- [ ] Menulis DELETE dengan NOT EXISTS, dan menjelaskan DELETE vs TRUNCATE vs DROP.
- [ ] Menulis transaksi dengan BEGIN, COMMIT, ROLLBACK, dan SAVEPOINT.
- [ ] Menjelaskan ACID dengan contoh transfer.
- [ ] Menjelaskan lost update dan dua cara mencegahnya.
- [ ] Menulis CREATE TABLE dengan semua jenis constraint.
- [ ] Menulis upsert dengan ON CONFLICT.
- [ ] Menghapus duplikat dengan ROW_NUMBER secara aman.
- [ ] Berhenti dan bertanya sebelum menjalankan perintah yang mengarang data, menghapus terlalu banyak, atau tidak aman diulang.

**Rutinitas harian (15 menit):** tulis ulang bagian "Syntax inti" di Bab 10 dari ingatan, lalu kerjakan ulang Tugas 2, 4, 6, dan 9 tanpa melihat pembahasan.

**Berikutnya, [Section 9](/learn/sql/indexes-explain): performa, index, dan EXPLAIN.** Semua query yang kamu tulis sejauh ini berjalan seketika karena tabel latihan hanya berisi beberapa baris. Di production, tabel bisa berisi jutaan baris, dan query yang sama bisa butuh menit. Di [Section 9](/learn/sql/indexes-explain) kamu akan belajar bagaimana database mencari data, kapan index membantu dan kapan tidak, cara membaca EXPLAIN untuk menemukan penyebab query lambat, dan kebiasaan menulis query yang efisien. Ini sisi "haluan dan drift" dari analogi sopirmu: tahu bagian mana yang perlu dioptimasi.

### Catatan sumber

Definisi ACID dan asal akronimnya merujuk pada Haerder dan Reuter (1983) dan sumber pendukungnya (S6 dan S24); isolation level bawaan READ COMMITTED, kewajiban mengatur isolation level sebelum query pertama, dan error serialization failure merujuk pada dokumentasi PostgreSQL bab Transaction Isolation dan SET TRANSACTION (S14, S14b); bahwa EXPLAIN ANALYZE benar-benar menjalankan perintah merujuk pada S13; RETURNING pada perintah pengubah data di dalam WITH merujuk pada S11; seluruhnya tercantum di daftar sumber halaman [Cheat Sheet](/learn/sql/cheatsheet). Hasil contoh dihitung dari data tabel latihan. Fakta berikut berasal dari pengetahuan umum dan belum diverifikasi ulang ke manual masing-masing: ketiadaan DDL transaksional di MySQL, MERGE yang tersedia sejak PostgreSQL 15, fitur backup dan branching Supabase, perilaku Prisma (`update`/`updateMany`, `$transaction`, `@updatedAt`, `onDelete`, `upsert`), serta seluruh padanan MySQL dan SQL Server di tabel perbandingan Bab 10. Cek manual database yang kamu pakai bila ragu. Yang dijalankan langsung di PostgreSQL 16.15: teks pesan error PostgreSQL yang dikutip, perilaku transaksi aborted dan COMMIT yang menjadi ROLLBACK, UPDATE ... FROM yang hanya memakai satu dari beberapa baris yang cocok, CREATE TABLE AS yang tidak menyalin constraint, `LIKE ... INCLUDING ALL` yang menyalin constraint kecuali foreign key, DDL transaksional di PostgreSQL, ADD COLUMN dengan default konstan yang tidak menulis ulang tabel, CREATE INDEX CONCURRENTLY yang ditolak di dalam transaksi, MERGE, dan trigger `updated_at` yang butuh kolomnya ada lebih dulu. Penjelasan "Di balik layar" (trigger sistem untuk foreign key, perubahan `ctid` dan `xmin` setelah UPDATE, transaksi yang ditolak setelah error, serta perilaku CHECK, FOREIGN KEY, dan SET NOT NULL pada latihan) diverifikasi langsung di PostgreSQL 16. Penjelasan MVCC, VACUUM, WAL, kunci baris, dan ALTER TABLE merujuk pada dokumentasi resmi PostgreSQL. Gaya penulisan mengikuti *Pedoman Gaya Penulisan Kursus SQL*.
