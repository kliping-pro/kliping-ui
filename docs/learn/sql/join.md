---
title: "JOIN"
description: "INNER, LEFT, RIGHT, FULL, CROSS, SELF JOIN, anti-join, dan jebakan angka berlipat."
---

Sampai [Section 3](/learn/sql/group-by), setiap query-mu hanya membaca satu tabel. Akibatnya, laporan per departemen hanya bisa menampilkan angka 1, 2, 3, padahal atasanmu ingin melihat "Sales", "IT", "HR". Nama-nama itu tersimpan di tabel lain. JOIN adalah cara menyatukannya.

JOIN juga sumber kesalahan yang paling mahal di pekerjaan data. JOIN yang salah hampir tidak pernah menimbulkan error. Ia diam-diam **menghilangkan baris** atau **menggandakan angka**, dan laporan yang salah itu tetap terlihat rapi. Karena itu, section ini lebih panjang dari sebelumnya, dan latihannya penuh dengan jebakan seperti itu.

Di balik layar, kami akan menunjukkan bagaimana database benar-benar mencocokkan dua tabel, dan satu temuan yang mungkin mengejutkanmu: PostgreSQL kadang diam-diam mengubah LEFT JOIN-mu menjadi INNER JOIN.

## Sebelum mulai

### Peta seri

Halaman ini adalah section 4 dari seri [Learn SQL](/learn/sql/). Daftar lengkapnya ada di halaman ringkasan seri.

### Yang akan kamu kuasai

Setelah section ini, kamu bisa:

1. Menjelaskan kenapa data dipecah ke banyak tabel, dan bagaimana primary key dan foreign key menghubungkannya.
2. Memakai INNER, LEFT, RIGHT, FULL, CROSS, dan SELF JOIN, serta tahu kapan memakai masing-masing.
3. Menghitung per kelompok tanpa kehilangan kelompok yang kosong.
4. Mengenali dan mencegah angka yang tergandakan setelah JOIN.
5. Menemukan data yang tidak punya pasangan, termasuk data "yatim" yang merujuk ke sesuatu yang tidak ada.

### Cara belajar dengan halaman ini

Alurnya sama dengan section sebelumnya: kenapa penting, konsep, bentuk penulisan, contoh, 🔍 di balik layar, ⚠️ jebakan, dan 📌 wajib ingat. Untuk JOIN, ada satu kebiasaan tambahan yang kami minta kamu latih sejak awal: **hitung jumlah baris sebelum dan sesudah JOIN**. Kebiasaan sederhana ini menangkap sebagian besar kesalahan JOIN.

**Waktu yang dibutuhkan:** 2-3 jam membaca dan mencoba, ditambah 60 menit latihan. Kami sarankan membaginya menjadi dua hari.

**Bekal yang dibutuhkan:** SELECT, WHERE, GROUP BY, HAVING, dan cara kerja NULL dari [Section 1](/learn/sql/select) sampai 3.

### Data latihan kita

Section ini memakai dua tabel yang sudah kamu kenal, ditambah dua tabel baru.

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

**Tabel baru: `orders`** (penjualan yang ditangani karyawan)

| id | employee_id | amount | order_date |
| --- | --- | --- | --- |
| 101 | 1 | 500 | 2025-01-05 |
| 102 | 1 | 300 | 2025-01-20 |
| 103 | 3 | 700 | 2025-02-02 |
| 104 | 5 | 400 | 2025-02-10 |
| 105 | 1 | 200 | 2025-03-01 |
| 106 | 9 | 100 | 2025-03-05 |

**Tabel baru: `salary_grades`** (golongan gaji)

| grade | min_salary | max_salary |
| --- | --- | --- |
| A | 8000 | 10000 |
| B | 6000 | 7999 |
| C | 0 | 5999 |

### Keanehan yang sengaja kami taruh

Seluruh section ini dibangun dari kasus-kasus berikut. Perhatikan baik-baik, karena kasus seperti ini muncul setiap hari di data perusahaan sungguhan.

| Kasus | Detail | Dipakai untuk |
| --- | --- | --- |
| Karyawan tanpa departemen | **Eko** (`dept_id` NULL) | INNER vs LEFT JOIN |
| Departemen tanpa karyawan | **Finance** (id 4) | LEFT JOIN dari sisi departemen, anti-join |
| Satu karyawan, banyak pesanan | **Andi** punya 3 pesanan | Angka yang tergandakan |
| Karyawan tanpa pesanan | **Budi, Citra, Dewi, Eko, Fajar** | LEFT JOIN, anti-join |
| Pesanan dengan karyawan yang tidak ada | **Pesanan 106** milik `employee_id = 9` | FULL JOIN, data yatim |
| Gaji kosong | **Fajar** | JOIN ke rentang gaji |

### Siapkan dua tabel baru di Supabase

Tabel `employees` dan `departments` dibuat dengan script di [Section 1](/learn/sql/select), Bab 5. Jalankan script ini untuk dua tabel baru:

```sql
-- Sengaja TANPA foreign key, supaya pesanan 106 (employee_id 9)
-- bisa masuk dan mewakili "data yatim" yang sering ditemukan di data nyata.
CREATE TABLE orders (
  id INT PRIMARY KEY,
  employee_id INT,
  amount NUMERIC(10,2),
  order_date DATE
);

INSERT INTO orders (id, employee_id, amount, order_date) VALUES
  (101, 1, 500, '2025-01-05'),
  (102, 1, 300, '2025-01-20'),
  (103, 3, 700, '2025-02-02'),
  (104, 5, 400, '2025-02-10'),
  (105, 1, 200, '2025-03-01'),
  (106, 9, 100, '2025-03-05');

CREATE TABLE salary_grades (
  grade TEXT PRIMARY KEY,
  min_salary NUMERIC(10,2),
  max_salary NUMERIC(10,2)
);

INSERT INTO salary_grades (grade, min_salary, max_salary) VALUES
  ('A', 8000, 10000),
  ('B', 6000, 7999),
  ('C', 0, 5999);
```

Di sistem yang dirancang dengan baik, foreign key akan menolak pesanan 106. Tapi data dari sistem lama, hasil impor CSV, atau tabel tanpa constraint sering berisi data yatim seperti ini. Kamu perlu tahu cara menemukannya.

## Bab 1: Kenapa data dipecah ke banyak tabel?

### 1.1 Masalah tabel tunggal

Bayangkan semua data disimpan dalam satu tabel besar:

| employee | dept_name | dept_head | order_id | amount |
| --- | --- | --- | --- | --- |
| Andi | Sales | Pak Rudi | 101 | 500 |
| Andi | Sales | Pak Rudi | 102 | 300 |
| Andi | Sales | Pak Rudi | 105 | 200 |
| Ayu | Sales | Pak Rudi | 103 | 700 |

Kelihatannya praktis, tetapi ada tiga masalah serius:

1. **Boros dan berulang.** "Sales" dan "Pak Rudi" ditulis berkali-kali.
2. **Anomali update.** Kalau kepala Sales berganti, kamu harus mengubah banyak baris. Lupa satu, data jadi tidak konsisten: sebagian bilang Pak Rudi, sebagian bilang Bu Sari.
3. **Anomali insert dan delete.** Departemen Finance yang belum punya karyawan tidak bisa dicatat tanpa membuat baris karyawan palsu. Kalau semua pesanan Andi dihapus, data bahwa Andi bekerja di Sales ikut hilang.

Proses memecah tabel untuk menghindari masalah ini disebut **normalisasi**. Hasilnya: setiap fakta disimpan **di satu tempat saja**, dan tabel-tabel dihubungkan lewat **key**.

### 1.2 Primary key dan foreign key: jembatan antar tabel

Ingat dari [Section 1](/learn/sql/select):

- **Primary key (PK)**: kolom yang unik untuk setiap baris. `departments.id`, `employees.id`, `orders.id`.
- **Foreign key (FK)**: kolom yang menyimpan PK tabel lain. `employees.dept_id` menyimpan `departments.id`; `orders.employee_id` menyimpan `employees.id`.

Hubungan di data kita:

```
departments.id  ◄──────  employees.dept_id
employees.id    ◄──────  orders.employee_id
```

**Analogi KTP dan kartu keluarga.** Setiap orang punya NIK (primary key). Di dokumen lain, misalnya rekening bank, NIK itu dicatat lagi untuk menunjuk orang yang sama (foreign key). Bank tidak perlu menyalin seluruh data KTP; cukup NIK-nya, lalu data lengkap dicari ke data kependudukan bila perlu. JOIN adalah proses "mencari ke data kependudukan" itu.

### 1.3 Jenis hubungan

| Hubungan | Arti | Contoh di data kita |
| --- | --- | --- |
| **Satu ke banyak** (1:N) | satu baris di tabel A punya banyak pasangan di tabel B | satu departemen punya banyak karyawan; satu karyawan punya banyak pesanan |
| **Satu ke satu** (1:1) | satu baris punya tepat satu pasangan | satu karyawan punya satu profil detail |
| **Banyak ke banyak** (N:M) | banyak ke banyak, biasanya lewat tabel penghubung | karyawan dan proyek (satu karyawan ikut banyak proyek, satu proyek punya banyak karyawan) |

Hubungan **satu ke banyak** adalah yang paling sering, dan yang paling sering menimbulkan jebakan penggandaan baris (Bab 8).

**Pengalaman Prisma-mu berguna di sini.** Di schema Prisma, relasi seperti `employees Employee[]` dan `department Department @relation(fields: [deptId], references: [id])` adalah deklarasi hubungan satu-ke-banyak yang sama. Saat kamu menulis `include: { department: true }` di Prisma, di belakang layar Prisma menjalankan query yang setara dengan JOIN (atau beberapa query terpisah, tergantung versi dan pengaturannya). Section ini membuatmu bisa menulisnya sendiri.

> 📌 **Wajib ingat (Bab 1)**
> - Data dipecah agar setiap fakta **disimpan di satu tempat** (normalisasi).
> - **PK** = identitas unik baris. **FK** = kolom yang menyimpan PK tabel lain.
> - JOIN menghubungkan tabel lewat **FK = PK**.
> - Hubungan paling umum: **satu ke banyak**, sumber jebakan penggandaan baris.

## Bab 2: INNER JOIN

### 2.1 Konsep

**Konsep.** `INNER JOIN` menggabungkan baris dari dua tabel **hanya jika ada pasangan yang cocok** di kedua sisi, menurut syarat yang kamu tulis di `ON`. Baris yang tidak punya pasangan **dibuang dari kedua sisi**.

**Analogi pesta dansa.** Panitia memasangkan peserta laki-laki dan perempuan berdasarkan nomor undangan. Hanya yang menemukan pasangan yang boleh turun ke lantai dansa. Yang tidak punya pasangan, dari pihak mana pun, menunggu di pinggir. INNER JOIN hanya menampilkan pasangan di lantai dansa.

**Syntax:**

```sql
SELECT kolom
FROM tabel_a
INNER JOIN tabel_b
  ON tabel_a.kolom_fk = tabel_b.kolom_pk;
```

Kata `INNER` boleh dihilangkan: `JOIN` saja berarti INNER JOIN.

### 2.2 Contoh pertama: nama karyawan dan nama departemennya

```sql
SELECT employees.name, departments.dept_name
FROM employees
INNER JOIN departments
  ON employees.dept_id = departments.id;
```

Hasil (7 baris):

| name | dept_name |
| --- | --- |
| Andi | Sales |
| Budi | IT |
| Ayu | Sales |
| Citra | HR |
| Agus | IT |
| Dewi | Sales |
| Fajar | IT |

### 2.3 Cara database "berpikir"

Untuk setiap karyawan, database mencari departemen yang `id`-nya sama dengan `dept_id` karyawan itu:

| Karyawan | dept_id | Cari `departments.id = dept_id` | Pasangan | Masuk hasil? |
| --- | --- | --- | --- | --- |
| Andi | 1 | id 1 | Sales | Ya |
| Budi | 2 | id 2 | IT | Ya |
| Ayu | 1 | id 1 | Sales | Ya |
| Citra | 3 | id 3 | HR | Ya |
| Agus | 2 | id 2 | IT | Ya |
| Dewi | 1 | id 1 | Sales | Ya |
| **Eko** | **NULL** | `NULL = id`? Tidak pernah TRUE | tidak ada | **Tidak** |
| Fajar | 2 | id 2 | IT | Ya |

Dan dari sisi departemen:

| Departemen | Ada karyawan dengan dept_id ini? | Masuk hasil? |
| --- | --- | --- |
| Sales (1) | Andi, Ayu, Dewi | Ya (3 kali) |
| IT (2) | Budi, Agus, Fajar | Ya (3 kali) |
| HR (3) | Citra | Ya |
| **Finance (4)** | **tidak ada** | **Tidak** |

**Dua kehilangan dalam satu query:** Eko hilang karena NULL tidak pernah sama dengan apa pun (aturan [Section 2](/learn/sql/where)), dan Finance hilang karena tidak punya karyawan. Inilah sifat INNER JOIN: **hanya yang punya pasangan**.

Perhatikan juga bahwa Sales muncul **3 kali**. Setiap pasangan menghasilkan satu baris. Ini normal untuk hubungan satu-ke-banyak, dan inilah benih jebakan penggandaan di Bab 8.

🔍 **Di balik layar: Hash Join, mencocokkan lewat "buku saku"**
Tabel yang baru kamu lihat menggambarkan arti JOIN. Cara database mengerjakannya lebih cerdas dari mencocokkan semua kemungkinan satu per satu. Jalankan `EXPLAIN` pada query tadi, dan kamu akan melihat:

```
Hash Join
  Hash Cond: (e.dept_id = d.id)
  ->  Seq Scan on employees e
  ->  Hash
        ->  Seq Scan on departments d
```

Bacalah dari bawah. PostgreSQL membaca tabel yang lebih kecil, `departments`, lalu menyusunnya menjadi semacam buku saku (`Hash`) yang bisa langsung dibuka di halaman nomor departemen tertentu. Setelah itu, ia membaca `employees` satu per satu, dan untuk setiap karyawan langsung membuka buku saku di halaman `dept_id`-nya. Ketemu, pasangan dikirim. Tidak ketemu, karyawan itu dilewati. Eko, dengan `dept_id` NULL, tidak pernah punya halaman di buku saku, sehingga tidak pernah dipasangkan.

### 2.4 Alias tabel: wajib di JOIN

Menulis `employees.name` dan `departments.dept_name` terus-menerus melelahkan. Alias tabel ([Section 1](/learn/sql/select), Bab 7.4) membuatnya ringkas:

```sql
SELECT e.name, d.dept_name
FROM employees e
JOIN departments d ON e.dept_id = d.id;
```

Hasilnya sama persis. Mulai sekarang semua contoh memakai alias: `e` untuk employees, `d` untuk departments, `o` untuk orders, `g` untuk salary_grades.

**Kenapa alias wajib, bukan sekadar praktis?** Karena dua tabel bisa punya kolom bernama sama. Tabel `employees` dan `departments` sama-sama punya kolom `id`.

```sql
SELECT id, name, dept_name
FROM employees e
JOIN departments d ON e.dept_id = d.id;
-- ERROR: column reference "id" is ambiguous
```

Database tidak tahu `id` milik siapa. Solusinya, sebutkan pemiliknya:

```sql
SELECT e.id AS employee_id, e.name, d.id AS dept_id, d.dept_name
FROM employees e
JOIN departments d ON e.dept_id = d.id;
```

**Kebiasaan profesional: di query dengan JOIN, selalu awali setiap kolom dengan alias tabelnya**, bahkan untuk kolom yang tidak ambigu seperti `name`. Query jadi mudah dibaca, dan tidak akan rusak jika suatu hari tabel lain menambah kolom `name`.

### 2.5 INNER JOIN dengan WHERE dan ORDER BY

JOIN hanya membentuk "tabel gabungan". Setelah itu, semua yang kamu pelajari di [Section 1](/learn/sql/select)-3 berlaku seperti biasa.

**Permintaan:** tampilkan karyawan departemen IT beserta gajinya, dari gaji tertinggi.

```sql
SELECT e.name, d.dept_name, e.salary
FROM employees e
JOIN departments d ON e.dept_id = d.id
WHERE d.dept_name = 'IT'
ORDER BY e.salary DESC NULLS LAST;
```

| name | dept_name | salary |
| --- | --- | --- |
| Budi | IT | 9000 |
| Agus | IT | 8500 |
| Fajar | IT | NULL |

Urutan eksekusinya: **FROM + JOIN** membentuk tabel gabungan dulu, baru **WHERE** menyaring, lalu **SELECT**, lalu **ORDER BY**. JOIN adalah bagian dari langkah FROM.

Perhatikan bahwa kita memfilter berdasarkan `d.dept_name = 'IT'`, bukan `e.dept_id = 2`. Hasilnya sama, tetapi query dengan nama lebih mudah dipahami dan tidak bergantung pada hafalan nomor id.

### 2.6 INNER JOIN dengan GROUP BY

**Permintaan:** jumlah karyawan dan rata-rata gaji per **nama** departemen. Inilah pertanyaan yang tertunda sejak [Section 3](/learn/sql/group-by).

```sql
SELECT d.dept_name,
       COUNT(*)                AS jumlah,
       ROUND(AVG(e.salary), 2) AS rata_gaji
FROM employees e
JOIN departments d ON e.dept_id = d.id
GROUP BY d.dept_name
ORDER BY d.dept_name;
```

| dept_name | jumlah | rata_gaji |
| --- | --- | --- |
| HR | 1 | 5000.00 |
| IT | 3 | 8750.00 |
| Sales | 3 | 7000.00 |

Finance tidak muncul, karena INNER JOIN membuangnya. Eko juga tidak dihitung di mana pun. Kalau laporan harus menampilkan Finance dengan jumlah 0, kamu butuh LEFT JOIN (Bab 3.5).

> 📌 **Wajib ingat (Bab 2)**
> ```sql
> SELECT e.name, d.dept_name
> FROM employees e
> JOIN departments d ON e.dept_id = d.id;
> ```
> - INNER JOIN = **hanya baris yang punya pasangan di kedua sisi**. `JOIN` = `INNER JOIN`.
> - Baris dengan FK NULL **tidak pernah** cocok (NULL ≠ apa pun).
> - **Selalu pakai alias tabel** dan awali setiap kolom dengan aliasnya.
> - Error "**ambiguous**" = kolom bernama sama di dua tabel; sebutkan pemiliknya.
> - JOIN terjadi di langkah FROM, **sebelum** WHERE.

## Bab 3: LEFT JOIN

### 3.1 Konsep

**Konsep.** `LEFT JOIN` (lengkapnya `LEFT OUTER JOIN`) menampilkan **semua baris dari tabel kiri**, ditambah data pasangannya dari tabel kanan **jika ada**. Jika tidak ada pasangan, kolom dari tabel kanan diisi **NULL**.

"Kiri" adalah tabel yang ditulis **sebelum** kata JOIN (setelah FROM). "Kanan" adalah tabel **setelah** kata JOIN.

**Analogi daftar hadir.** Wali kelas membawa daftar semua siswa (tabel kiri) dan mencocokkannya dengan lembar tugas yang terkumpul (tabel kanan). Semua siswa tetap tercantum di laporan. Siswa yang tidak mengumpulkan tetap ada, dengan kolom nilai kosong. Tidak ada siswa yang "hilang" dari daftar hanya karena tidak mengumpulkan tugas.

**Syntax:**

```sql
SELECT kolom
FROM tabel_kiri
LEFT JOIN tabel_kanan
  ON tabel_kiri.kolom = tabel_kanan.kolom;
```

### 3.2 Contoh: semua karyawan, termasuk yang tanpa departemen

```sql
SELECT e.name, d.dept_name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.id;
```

Hasil (8 baris):

| name | dept_name |
| --- | --- |
| Andi | Sales |
| Budi | IT |
| Ayu | Sales |
| Citra | HR |
| Agus | IT |
| Dewi | Sales |
| **Eko** | **NULL** |
| Fajar | IT |

Bandingkan dengan INNER JOIN di Bab 2 (7 baris). **Eko kembali muncul**, dengan `dept_name` NULL karena tidak punya pasangan. Finance tetap tidak muncul, karena Finance ada di tabel **kanan**, dan LEFT JOIN hanya menjamin semua baris tabel **kiri**.

Menampilkan teks yang lebih ramah daripada NULL:

```sql
SELECT e.name, COALESCE(d.dept_name, 'Belum ada departemen') AS departemen
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.id;
-- Eko: "Belum ada departemen"
```

🔍 **Di balik layar: LEFT JOIN yang dikerjakan "terbalik"**
`EXPLAIN` untuk LEFT JOIN tadi menampilkan `Hash Left Join`. Bedanya dengan INNER JOIN hanya satu: saat karyawan tidak menemukan halaman di buku saku, ia tidak dilewati, melainkan tetap dikirim dengan kolom departemen berisi NULL.

Kadang kamu akan melihat `Hash Right Join` padahal kamu menulis LEFT JOIN. Jangan panik. Planner boleh memilih tabel mana yang dijadikan buku saku, dan kalau ternyata tabel kirimu yang lebih kecil, ia membalik peran keduanya sambil tetap menjaga artinya. Hasilnya selalu sama dengan yang kamu tulis.

### 3.3 Urutan tabel menentukan hasil

Di INNER JOIN, urutan tabel tidak mengubah hasil. Di LEFT JOIN, **urutan sangat penting**. Tukar posisinya, dan kamu mendapat jawaban untuk pertanyaan yang berbeda:

```sql
SELECT d.dept_name, e.name
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
ORDER BY d.dept_name, e.name;
```

Hasil (8 baris):

| dept_name | name |
| --- | --- |
| **Finance** | **NULL** |
| HR | Citra |
| IT | Agus |
| IT | Budi |
| IT | Fajar |
| Sales | Andi |
| Sales | Ayu |
| Sales | Dewi |

Sekarang **Finance muncul** (dengan karyawan NULL), dan **Eko hilang**, karena tabel kirinya kini `departments`.

**Cara memilih tabel kiri:** tanyakan "**daftar apa yang tidak boleh ada yang hilang?**"

| Permintaan berbunyi | Tabel kiri |
| --- | --- |
| "semua karyawan, beserta departemennya (jika ada)" | `employees` |
| "semua departemen, beserta karyawannya (jika ada)" | `departments` |
| "semua karyawan, beserta total penjualannya" | `employees` |

### 3.4 LEFT JOIN pada hubungan satu-ke-banyak

**Permintaan:** tampilkan semua karyawan beserta pesanannya.

```sql
SELECT e.name, o.id AS order_id, o.amount
FROM employees e
LEFT JOIN orders o ON o.employee_id = e.id
ORDER BY e.id, o.id;
```

Hasil (10 baris):

| name | order_id | amount |
| --- | --- | --- |
| Andi | 101 | 500 |
| Andi | 102 | 300 |
| Andi | 105 | 200 |
| Budi | NULL | NULL |
| Ayu | 103 | 700 |
| Citra | NULL | NULL |
| Agus | 104 | 400 |
| Dewi | NULL | NULL |
| Eko | NULL | NULL |
| Fajar | NULL | NULL |

Perhatikan tiga hal:

1. **Andi muncul 3 kali**, satu per pesanan. Tabel kiri punya 8 baris, hasilnya 10 baris. LEFT JOIN menjamin setiap baris kiri muncul **minimal sekali**, bukan **tepat sekali**.
2. Lima karyawan tanpa pesanan tetap muncul dengan NULL.
3. **Pesanan 106 tidak muncul**, karena `employee_id = 9` tidak cocok dengan karyawan mana pun, dan pesanan ada di tabel kanan.

### 3.5 Pola paling penting: menghitung termasuk yang nol

**Permintaan:** jumlah karyawan di setiap departemen, **termasuk departemen yang belum punya karyawan**.

```sql
SELECT d.dept_name, COUNT(e.id) AS jumlah
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
GROUP BY d.dept_name
ORDER BY jumlah DESC, d.dept_name;
```

| dept_name | jumlah |
| --- | --- |
| IT | 3 |
| Sales | 3 |
| HR | 1 |
| Finance | **0** |

⚠️ **Jebakan klasik: `COUNT(*)` vs `COUNT(e.id)`.** Kalau kamu menulis `COUNT(*)`:

| dept_name | COUNT(*) |
| --- | --- |
| IT | 3 |
| Sales | 3 |
| HR | 1 |
| Finance | **1** |

Finance bernilai **1**, padahal tidak punya karyawan. Kenapa? LEFT JOIN menghasilkan **satu baris** untuk Finance (dengan kolom karyawan NULL), dan `COUNT(*)` menghitung **baris**, tidak peduli isinya. Sedangkan `COUNT(e.id)` menghitung baris yang `e.id`-nya **bukan NULL** ([Section 3](/learn/sql/group-by), Bab 2.2), sehingga Finance benar bernilai 0.

> **Aturan: setelah LEFT JOIN, hitung dengan `COUNT(kolom_dari_tabel_kanan)`, bukan `COUNT(*)`.** Pakai primary key tabel kanan, karena PK tidak pernah NULL kecuali barisnya memang tidak ada.

**Pola yang sama untuk total:** total penjualan setiap karyawan, termasuk yang nol.

```sql
SELECT e.name,
       COUNT(o.id)                AS jumlah_pesanan,
       COALESCE(SUM(o.amount), 0) AS total_penjualan
FROM employees e
LEFT JOIN orders o ON o.employee_id = e.id
GROUP BY e.id, e.name
ORDER BY total_penjualan DESC, e.name;
```

| name | jumlah_pesanan | total_penjualan |
| --- | --- | --- |
| Andi | 3 | 1000 |
| Ayu | 1 | 700 |
| Agus | 1 | 400 |
| Budi | 0 | 0 |
| Citra | 0 | 0 |
| Dewi | 0 | 0 |
| Eko | 0 | 0 |
| Fajar | 0 | 0 |

Tanpa `COALESCE`, karyawan tanpa pesanan akan menampilkan total NULL ([Section 3](/learn/sql/group-by), Bab 2.5).

Kenapa `GROUP BY e.id, e.name` dan bukan `GROUP BY e.name` saja? Dua karyawan bisa bernama sama. Mengelompokkan berdasarkan `id` menjamin setiap karyawan dihitung terpisah; `name` ditambahkan supaya boleh ditampilkan (aturan emas GROUP BY). Ini kebiasaan yang baik.

### 3.6 Jebakan besar: WHERE yang membunuh LEFT JOIN

Ini salah satu kesalahan paling sering, bahkan oleh orang yang sudah bertahun-tahun memakai SQL.

**Permintaan:** tampilkan semua karyawan, beserta pesanan mereka yang nilainya lebih dari 300.

Percobaan pertama:

```sql
SELECT e.name, o.id AS order_id, o.amount
FROM employees e
LEFT JOIN orders o ON o.employee_id = e.id
WHERE o.amount > 300;
```

| name | order_id | amount |
| --- | --- | --- |
| Andi | 101 | 500 |
| Ayu | 103 | 700 |
| Agus | 104 | 400 |

Hanya 3 baris. **Lima karyawan tanpa pesanan hilang**, padahal permintaannya "semua karyawan". LEFT JOIN-nya diam-diam berubah menjadi INNER JOIN.

**Kenapa?** Ingat urutannya: JOIN terjadi dulu, baru WHERE. Setelah LEFT JOIN, Budi punya `o.amount = NULL`. Lalu WHERE memeriksa `NULL > 300`, hasilnya NULL, bukan TRUE, sehingga baris Budi **dibuang** ([Section 2](/learn/sql/where), Bab 7). Semua baris tanpa pasangan pasti punya NULL di kolom kanan, jadi semuanya dibuang oleh syarat apa pun pada kolom kanan.

**Perbaikan: pindahkan syarat tabel kanan ke `ON`.**

```sql
SELECT e.name, o.id AS order_id, o.amount
FROM employees e
LEFT JOIN orders o
  ON o.employee_id = e.id
 AND o.amount > 300
ORDER BY e.id;
```

| name | order_id | amount |
| --- | --- | --- |
| Andi | 101 | 500 |
| Budi | NULL | NULL |
| Ayu | 103 | 700 |
| Citra | NULL | NULL |
| Agus | 104 | 400 |
| Dewi | NULL | NULL |
| Eko | NULL | NULL |
| Fajar | NULL | NULL |

Semua 8 karyawan muncul. Syarat di `ON` artinya "**pasangan yang boleh dipasangkan** hanya pesanan di atas 300". Karyawan yang tidak punya pasangan seperti itu tetap muncul dengan NULL. Pesanan Andi senilai 300 dan 200 tidak memenuhi syarat ON, jadi tidak dipasangkan, tetapi Andi tetap muncul karena punya pesanan 101.

**Beda ON dan WHERE pada LEFT JOIN:**

| Letak syarat | Arti | Efek pada baris kiri tanpa pasangan |
| --- | --- | --- |
| Di `ON` | syarat untuk **memasangkan** | tetap muncul dengan NULL |
| Di `WHERE` | syarat untuk **menyaring hasil akhir** | **dibuang** (jika syaratnya pada kolom kanan) |

Kapan syarat boleh di WHERE pada LEFT JOIN? Jika syaratnya tentang **tabel kiri**, misalnya `WHERE e.city = 'Jakarta'`. Itu aman dan memang menyaring karyawan. Masalah hanya muncul untuk syarat **kolom tabel kanan**, dengan satu pengecualian penting: `WHERE kolom_kanan IS NULL`, yang dipakai untuk anti-join (Bab 9).

Untuk INNER JOIN, syarat di ON atau WHERE memberi hasil yang sama. Perbedaan ini **khusus untuk OUTER JOIN** (LEFT, RIGHT, FULL).

🔍 **Di balik layar: bukti bahwa WHERE mengubah LEFT JOIN menjadi INNER JOIN**
Jebakan di Bab 3.6 bukan sekadar teori. PostgreSQL sendiri menyadarinya. Jalankan:

```sql
EXPLAIN
SELECT e.name, o.amount
FROM employees e
LEFT JOIN orders o ON o.employee_id = e.id
WHERE o.amount > 300;
```

```
Hash Join
  Hash Cond: (o.employee_id = e.id)
  ->  Seq Scan on orders o
        Filter: (amount > '300'::numeric)
  ->  Hash
        ->  Seq Scan on employees e
```

Tidak ada kata `Left` di sana. Planner tahu bahwa `o.amount > 300` tidak pernah TRUE untuk baris berisi NULL, sehingga semua baris tambahan dari LEFT JOIN pasti akan dibuang. Daripada repot membuatnya lalu membuangnya, planner langsung mengerjakannya sebagai INNER JOIN. Ia hanya menjalankan apa yang sebenarnya kamu tulis, bukan apa yang kamu maksud.

> 📌 **Wajib ingat (Bab 3)**
> ```sql
> SELECT d.dept_name, COUNT(e.id) AS jumlah
> FROM departments d
> LEFT JOIN employees e ON e.dept_id = d.id
> GROUP BY d.dept_name;
> ```
> - LEFT JOIN = **semua baris kiri**; kolom kanan **NULL** bila tidak ada pasangan.
> - Kiri = tabel setelah FROM. Pilih kiri dengan pertanyaan "**daftar apa yang tidak boleh hilang?**"
> - Setiap baris kiri muncul **minimal sekali**, bisa berkali-kali (satu-ke-banyak).
> - **Setelah LEFT JOIN, hitung pakai `COUNT(kolom_kanan)`, bukan `COUNT(*)`.**
> - Total yang bisa kosong: `COALESCE(SUM(...), 0)`.
> - **Syarat kolom tabel kanan taruh di ON, bukan WHERE**, atau LEFT JOIN berubah jadi INNER.

## Bab 4: RIGHT JOIN

**Konsep.** `RIGHT JOIN` adalah cermin LEFT JOIN: semua baris dari tabel **kanan**, ditambah pasangan dari tabel kiri jika ada.

```sql
SELECT e.name, d.dept_name
FROM employees e
RIGHT JOIN departments d ON e.dept_id = d.id;
```

Hasil: 7 pasangan yang cocok, ditambah **Finance** dengan `name` NULL. Eko tidak muncul.

Query ini **identik hasilnya** dengan:

```sql
SELECT e.name, d.dept_name
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id;
```

**Dalam praktik, kebanyakan orang tidak memakai RIGHT JOIN.** Membaca query yang mencampur LEFT dan RIGHT JOIN membingungkan, karena kamu harus terus mengingat sisi mana yang dijaga. Kebiasaan yang lebih baik: **taruh tabel utama di FROM dan selalu pakai LEFT JOIN**. Kamu tetap perlu mengenal RIGHT JOIN, karena kamu akan menemukannya di query buatan orang lain.

> 📌 **Wajib ingat (Bab 4)**
> - RIGHT JOIN = semua baris **kanan**.
> - `A RIGHT JOIN B` = `B LEFT JOIN A`. **Biasakan pakai LEFT saja.**

## Bab 5: FULL JOIN

**Konsep.** `FULL JOIN` (lengkapnya `FULL OUTER JOIN`) menampilkan **semua baris dari kedua tabel**. Pasangan yang cocok digabung; baris tanpa pasangan dari sisi mana pun tetap muncul dengan NULL di sisi lainnya.

```sql
SELECT e.name, d.dept_name
FROM employees e
FULL JOIN departments d ON e.dept_id = d.id
ORDER BY d.dept_name NULLS LAST, e.name;
```

Hasil (9 baris):

| name | dept_name |
| --- | --- |
| NULL | Finance |
| Citra | HR |
| Agus | IT |
| Budi | IT |
| Fajar | IT |
| Andi | Sales |
| Ayu | Sales |
| Dewi | Sales |
| Eko | NULL |

7 pasangan + **Finance** (tanpa karyawan) + **Eko** (tanpa departemen) = 9 baris.

**Kegunaan utama: audit data dua arah.** Misalnya mencocokkan data pesanan dengan data karyawan untuk menemukan ketidakcocokan di kedua sisi:

```sql
SELECT e.name, o.id AS order_id
FROM employees e
FULL JOIN orders o ON o.employee_id = e.id
WHERE e.id IS NULL OR o.id IS NULL;
```

| name | order_id |
| --- | --- |
| Budi | NULL |
| Citra | NULL |
| Dewi | NULL |
| Eko | NULL |
| Fajar | NULL |
| NULL | 106 |

Lima karyawan tanpa pesanan, dan satu **pesanan yatim** (106) yang karyawannya tidak ada. Dalam rekonsiliasi data (misalnya mencocokkan transaksi bank dengan catatan internal), pola ini sangat berharga.

⚠️ **MySQL tidak mendukung FULL JOIN.** Penggantinya adalah gabungan LEFT JOIN dan RIGHT JOIN dengan UNION:

```sql
-- MySQL
SELECT e.name, d.dept_name FROM employees e LEFT JOIN departments d ON e.dept_id = d.id
UNION
SELECT e.name, d.dept_name FROM employees e RIGHT JOIN departments d ON e.dept_id = d.id;
```

PostgreSQL, SQL Server, dan Oracle mendukung FULL JOIN.

> 📌 **Wajib ingat (Bab 5)**
> - FULL JOIN = **semua baris dari kedua sisi**; NULL di sisi yang tidak punya pasangan.
> - Kegunaan: **audit/rekonsiliasi** dua arah: `WHERE a.id IS NULL OR b.id IS NULL`.
> - **MySQL tidak punya FULL JOIN**: pakai LEFT JOIN UNION RIGHT JOIN.

## Bab 6: CROSS JOIN

**Konsep.** `CROSS JOIN` memasangkan **setiap baris kiri dengan setiap baris kanan**, tanpa syarat. Hasilnya disebut **produk kartesian**: jumlah baris = baris kiri × baris kanan. Tidak ada `ON`.

```sql
SELECT e.name, d.dept_name
FROM employees e
CROSS JOIN departments d;
-- 8 × 4 = 32 baris
```

**Kapan berguna?** Untuk membuat semua kombinasi, misalnya:

- Semua kombinasi ukuran × warna untuk katalog produk.
- Semua kombinasi toko × tanggal, untuk laporan yang harus menampilkan hari tanpa penjualan sebagai 0.
- Jadwal pertandingan: setiap tim melawan setiap tim lain.

```sql
-- Kombinasi kota × departemen, untuk kerangka laporan
SELECT c.city, d.dept_name
FROM (SELECT DISTINCT city FROM employees) c
CROSS JOIN departments d
ORDER BY c.city, d.dept_name;
-- 4 kota × 4 departemen = 16 baris
```

⚠️ **Bahaya CROSS JOIN tidak sengaja.** Jumlah baris meledak sangat cepat. Dua tabel berisi 10.000 baris menghasilkan 100.000.000 baris. Penyebab paling umum adalah **lupa atau salah menulis syarat ON**, atau memakai sintaks lama dengan koma tanpa WHERE (Bab 10.2). Kalau hasil query-mu tiba-tiba punya jutaan baris atau angka total jauh terlalu besar, curigai produk kartesian.

🔍 **Di balik layar: Nested Loop tanpa syarat**
`EXPLAIN SELECT * FROM employees CROSS JOIN departments` menampilkan `Nested Loop` dengan perkiraan `rows=32`. Tanpa syarat untuk dicocokkan, database tidak bisa membuat buku saku. Ia hanya punya satu cara: untuk setiap baris kiri, ulangi semua baris kanan. Itulah sebabnya jumlah baris hasilnya selalu kiri × kanan, dan kenapa CROSS JOIN tak sengaja di tabel besar bisa membuat query berjalan sangat lama.

> 📌 **Wajib ingat (Bab 6)**
> - CROSS JOIN = **setiap kiri × setiap kanan**, tanpa ON. Baris = kiri × kanan.
> - Berguna untuk **membuat semua kombinasi**.
> - Hasil meledak tiba-tiba? Curigai **JOIN tanpa syarat yang benar**.

## Bab 7: SELF JOIN

**Konsep.** Self join adalah menggabungkan tabel **dengan dirinya sendiri**. Tidak ada kata kunci khusus; kamu cukup menulis tabel yang sama dua kali dengan **alias berbeda**, lalu memperlakukannya seperti dua tabel terpisah.

**Analogi foto bersama.** Bayangkan kamu mencetak daftar karyawan dua kali, lalu meletakkan kedua lembar berdampingan untuk mencari pasangan karyawan yang tinggal di kota yang sama. Lembar pertama alias `a`, lembar kedua alias `b`.

### 7.1 Pasangan dalam kelompok yang sama

**Permintaan:** tampilkan semua pasangan karyawan yang tinggal di kota yang sama.

```sql
SELECT a.name AS karyawan_1, b.name AS karyawan_2, a.city
FROM employees a
JOIN employees b
  ON a.city = b.city
 AND a.id < b.id
ORDER BY a.city, a.name, b.name;
```

| karyawan_1 | karyawan_2 | city |
| --- | --- | --- |
| Budi | Agus | Bandung |
| Andi | Ayu | Jakarta |
| Andi | Dewi | Jakarta |
| Andi | Fajar | Jakarta |
| Ayu | Dewi | Jakarta |
| Ayu | Fajar | Jakarta |
| Dewi | Fajar | Jakarta |

Syarat `a.id < b.id` sangat penting. Tanpanya:

- Setiap orang dipasangkan dengan **dirinya sendiri** (Andi-Andi), karena kotanya sama.
- Setiap pasangan muncul **dua kali** (Andi-Ayu dan Ayu-Andi).

Dengan `a.id < b.id`, setiap pasangan hanya muncul sekali dan tidak ada pasangan dengan diri sendiri. (`a.id <> b.id` hanya membuang pasangan dengan diri sendiri, tetapi pasangan tetap muncul dua kali.)

### 7.2 Hierarki: karyawan dan atasannya

Kegunaan self join yang paling terkenal adalah data hierarki. Tabel karyawan di dunia nyata biasanya punya kolom `manager_id` yang menyimpan `id` karyawan lain (atasannya). Tabel contoh kita tidak punya kolom ini, tetapi polanya wajib kamu kenal karena sangat sering ditemui di data perusahaan:

```sql
-- Misalkan employees punya kolom manager_id
SELECT e.name AS karyawan,
       m.name AS atasan
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.id;
```

- `e` = karyawan, `m` = manajer. Keduanya tabel yang sama.
- **LEFT JOIN** dipakai karena pimpinan tertinggi tidak punya atasan (`manager_id` NULL), dan ia tetap harus muncul.

Permintaan klasik turunannya: **"karyawan yang gajinya lebih besar dari atasannya"**.

```sql
SELECT e.name, e.salary, m.name AS atasan, m.salary AS gaji_atasan
FROM employees e
JOIN employees m ON e.manager_id = m.id
WHERE e.salary > m.salary;
```

Hierarki yang lebih dalam (atasan dari atasan, dan seterusnya) membutuhkan CTE rekursif, yang dibahas di [Section 5](/learn/sql/subquery-cte).

> 📌 **Wajib ingat (Bab 7)**
> ```sql
> -- Pasangan unik dalam kelompok yang sama
> FROM employees a JOIN employees b ON a.city = b.city AND a.id < b.id
> -- Karyawan dan atasan
> FROM employees e LEFT JOIN employees m ON e.manager_id = m.id
> ```
> - Self join = tabel yang sama, **dua alias berbeda**.
> - `a.id < b.id` = pasangan unik, tanpa pasangan dengan diri sendiri.
> - Hierarki: **LEFT JOIN** agar pimpinan tertinggi tetap muncul.

## Bab 8: Jebakan terbesar, JOIN yang menggandakan angka

Kalau Bab 7 di [Section 2](/learn/sql/where) (NULL) adalah jebakan nomor satu untuk WHERE, bagian ini adalah jebakan nomor satu untuk JOIN. Kesalahan ini sering lolos ke laporan sungguhan dan membuat angka di rapat direksi salah besar, karena query-nya tidak error dan angkanya terlihat masuk akal.

### 8.1 Masalahnya (fan-out)

**Permintaan:** berapa total gaji karyawan yang pernah menangani pesanan?

Karyawan yang punya pesanan: Andi (6000), Ayu (7500), Agus (8500). Jawaban yang benar: **22000**.

Percobaan yang terlihat wajar:

```sql
SELECT SUM(e.salary) AS total_gaji
FROM employees e
JOIN orders o ON o.employee_id = e.id;
-- 34000   <- SALAH
```

**Kenapa 34000?** Lihat tabel gabungannya sebelum dijumlahkan:

| name | salary | order_id |
| --- | --- | --- |
| Andi | 6000 | 101 |
| Andi | 6000 | 102 |
| Andi | 6000 | 105 |
| Ayu | 7500 | 103 |
| Agus | 8500 | 104 |

Andi punya 3 pesanan, sehingga barisnya **digandakan 3 kali**, dan gajinya ikut terjumlah 3 kali: 6000 × 3 + 7500 + 8500 = 34000.

Fenomena ini disebut **fan-out** (menyebar): JOIN ke sisi "banyak" pada hubungan satu-ke-banyak membuat baris di sisi "satu" muncul berulang. Setiap kolom dari sisi "satu" (gaji karyawan) ikut berulang, dan semua agregat di atasnya (SUM, COUNT, AVG) ikut salah.

**Prinsip penting:** angka dari sisi **"banyak"** (amount pesanan) tetap benar setelah JOIN, karena setiap pesanan tetap muncul sekali. Yang rusak adalah angka dari sisi **"satu"** (gaji karyawan, anggaran departemen) yang ikut tergandakan.

🔍 **Di balik layar: database tidak tahu angkamu tergandakan**
Executor bekerja persis seperti yang diminta: setiap kali Andi cocok dengan satu pesanan, satu baris dikirim ke atas. Saat baris-baris itu sampai di wadah SUM, wadah tidak tahu bahwa tiga baris itu berasal dari orang yang sama. Ia hanya menjumlahkan. Tidak ada peringatan, tidak ada error. Satu-satunya pertahanan adalah kebiasaanmu: hitung baris sebelum dan sesudah JOIN, dan cocokkan total dengan tabel aslinya.

### 8.2 Perbaikan 1: jangan JOIN jika hanya butuh "ada atau tidak"

Permintaan ini hanya butuh tahu **apakah** karyawan punya pesanan, bukan detail pesanannya. Untuk itu, gunakan `EXISTS` (pembahasan lengkap di [Section 5](/learn/sql/subquery-cte)):

```sql
SELECT SUM(e.salary) AS total_gaji
FROM employees e
WHERE EXISTS (
  SELECT 1 FROM orders o WHERE o.employee_id = e.id
);
-- 22000   <- BENAR
```

`EXISTS` hanya bertanya "ada minimal satu pesanan?", tanpa menggandakan baris.

### 8.3 Perbaikan 2: agregasi dulu, baru JOIN

Ketika kamu butuh angka dari kedua sisi sekaligus, ringkas sisi "banyak" menjadi satu baris per kunci **sebelum** di-JOIN.

**Permintaan:** laporan per departemen berisi jumlah karyawan, total gaji, dan total penjualan.

Percobaan yang salah:

```sql
SELECT d.dept_name,
       COUNT(e.id)                AS jumlah_karyawan,
       SUM(e.salary)              AS total_gaji,
       COALESCE(SUM(o.amount), 0) AS total_penjualan
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
LEFT JOIN orders o    ON o.employee_id = e.id
GROUP BY d.dept_name
ORDER BY d.dept_name;
```

| dept_name | jumlah_karyawan | total_gaji | total_penjualan |
| --- | --- | --- | --- |
| Finance | 0 | NULL | 0 |
| HR | 1 | 5000 | 0 |
| IT | 3 | 17500 | 400 |
| Sales | **5** | **33000** | 1700 |

Sales salah dua kali: jumlah karyawannya 5 (seharusnya 3) dan total gajinya 33000 (seharusnya 21000), karena Andi tergandakan 3 kali. Total penjualan 1700 justru benar, karena berasal dari sisi "banyak".

Versi benar: ringkas pesanan per karyawan dulu, baru JOIN.

```sql
SELECT d.dept_name,
       COUNT(e.id)                AS jumlah_karyawan,
       SUM(e.salary)              AS total_gaji,
       COALESCE(SUM(p.total), 0)  AS total_penjualan
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
LEFT JOIN (
    SELECT employee_id, SUM(amount) AS total
    FROM orders
    GROUP BY employee_id
) p ON p.employee_id = e.id
GROUP BY d.dept_name
ORDER BY d.dept_name;
```

| dept_name | jumlah_karyawan | total_gaji | total_penjualan |
| --- | --- | --- | --- |
| Finance | 0 | NULL | 0 |
| HR | 1 | 5000 | 0 |
| IT | 3 | 17500 | 400 |
| Sales | 3 | 21000 | 1700 |

Subquery `p` menghasilkan **tepat satu baris per karyawan** (Andi 1000, Ayu 700, Agus 400), sehingga JOIN tidak lagi menggandakan apa pun. Teknik subquery di FROM ini dibahas tuntas di [Section 5](/learn/sql/subquery-cte), termasuk versi yang lebih rapi dengan CTE (`WITH`).

### 8.4 Perbaikan darurat: COUNT(DISTINCT)

Untuk **menghitung**, `COUNT(DISTINCT e.id)` memperbaiki jumlah karyawan (Sales menjadi 3). Tetapi **tidak ada `SUM(DISTINCT)` yang aman** untuk gaji: `SUM(DISTINCT e.salary)` akan menjumlahkan nilai **gaji unik**, sehingga Ayu dan Dewi (keduanya 7500) hanya terhitung sekali. Itu salah dengan cara yang lain. Jadi COUNT(DISTINCT) boleh dipakai untuk hitungan, tetapi untuk SUM dan AVG, gunakan perbaikan Bab 8.2 atau Bab 8.3.

### 8.5 Cara mendeteksi fan-out

Biasakan tiga kebiasaan ini setiap kali menulis JOIN:

1. **Hitung baris sebelum dan sesudah JOIN.** `employees` punya 8 baris. Setelah LEFT JOIN ke `orders`, menjadi 10. Bertambahnya baris adalah tanda fan-out.
2. **Tanyakan arah hubungan.** "Apakah tabel yang saya JOIN berada di sisi 'banyak' dari tabel yang angkanya saya jumlahkan?" Kalau ya, waspada.
3. **Cek angka dengan perhitungan manual kecil.** Ambil satu kelompok (misalnya Sales) dan hitung manual. Kalau berbeda, cari baris yang tergandakan.

> 📌 **Wajib ingat (Bab 8)**
> - JOIN ke sisi **"banyak"** menggandakan baris sisi **"satu"** (fan-out).
> - Angka sisi **"satu"** (gaji, anggaran) ikut tergandakan: **SUM, COUNT, AVG salah**.
> - Angka sisi **"banyak"** (amount pesanan) tetap benar.
> - Perbaikan: **EXISTS** bila hanya perlu "ada/tidak"; **agregasi dulu baru JOIN** bila perlu angka kedua sisi.
> - `COUNT(DISTINCT id)` boleh untuk hitungan; **jangan `SUM(DISTINCT)`**.
> - **Hitung baris sebelum dan sesudah JOIN.**

## Bab 9: Anti-join dan semi-join

Dua pola ini sangat sering muncul di permintaan kerja dengan kalimat "yang **tidak** punya ..." dan "yang **punya minimal satu** ...".

### 9.1 Anti-join: mencari yang tidak punya pasangan

**Konsep.** Anti-join menampilkan baris di tabel A yang **tidak punya** pasangan di tabel B. Caranya: LEFT JOIN, lalu ambil hanya baris yang kolom kanannya NULL.

**Permintaan:** departemen mana yang belum punya karyawan?

```sql
SELECT d.dept_name
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
WHERE e.id IS NULL;
-- Finance
```

**Cara kerjanya:** LEFT JOIN menghasilkan semua departemen. Departemen yang tidak punya karyawan mendapat `e.id = NULL`. `WHERE e.id IS NULL` hanya menyisakan baris-baris itu.

Ini satu-satunya syarat pada kolom kanan yang **aman ditaruh di WHERE** setelah LEFT JOIN (lihat Bab 3.6), karena memang tujuannya mencari NULL.

⚠️ **Cek kolom yang pasti tidak NULL.** Pakai primary key tabel kanan (`e.id`), bukan kolom yang bisa NULL secara alami. Kalau kamu menulis `WHERE e.salary IS NULL`, Fajar (yang punya departemen tetapi gajinya kosong) ikut dianggap "tidak punya pasangan", sehingga departemen IT ikut muncul. Hasilnya salah.

**Contoh lain dari data kita:**

```sql
-- Karyawan yang belum pernah menangani pesanan
SELECT e.name
FROM employees e
LEFT JOIN orders o ON o.employee_id = e.id
WHERE o.id IS NULL;
-- Budi, Citra, Dewi, Eko, Fajar

-- Pesanan yatim: karyawannya tidak ada di tabel employees
SELECT o.id, o.employee_id
FROM orders o
LEFT JOIN employees e ON e.id = o.employee_id
WHERE e.id IS NULL;
-- 106, employee_id 9
```

**Alternatif dengan NOT EXISTS** (dibahas di [Section 5](/learn/sql/subquery-cte)), sama hasilnya dan sering dianggap lebih jelas maksudnya:

```sql
SELECT d.dept_name
FROM departments d
WHERE NOT EXISTS (
  SELECT 1 FROM employees e WHERE e.dept_id = d.id
);
-- Finance
```

⚠️ **Jangan pakai NOT IN untuk anti-join** bila kolom di subquery bisa NULL. `WHERE d.id NOT IN (SELECT dept_id FROM employees)` mengembalikan **0 baris**, karena `dept_id` Eko adalah NULL ([Section 2](/learn/sql/where), Bab 7.5). LEFT JOIN + IS NULL dan NOT EXISTS aman dari jebakan ini.

🔍 **Di balik layar: Anti Join, berhenti begitu ketemu**
Jalankan `EXPLAIN` pada versi NOT EXISTS, dan kamu akan melihat `Hash Right Anti Join`. Kata **Anti** menandakan cara kerja khusus: untuk setiap departemen, database hanya perlu tahu apakah ada **satu saja** pasangan. Begitu satu ditemukan, departemen itu langsung dibuang tanpa mencari pasangan lainnya. Versi LEFT JOIN + IS NULL di PostgreSQL 16 tampil sebagai `Hash Right Join` dengan `Filter: (e.id IS NULL)`: semua pasangan dibentuk dulu, baru disaring. Hasil keduanya sama, tapi NOT EXISTS menyampaikan maksudmu lebih jelas kepada database, dan itu sebabnya banyak orang memilihnya.

### 9.2 Semi-join: yang punya minimal satu pasangan

**Permintaan:** tampilkan karyawan yang pernah menangani minimal satu pesanan.

Dengan JOIN biasa, Andi muncul 3 kali (fan-out):

```sql
SELECT e.name
FROM employees e
JOIN orders o ON o.employee_id = e.id;
-- Andi, Andi, Ayu, Agus, Andi
```

Dua cara memperbaikinya:

```sql
-- Cara 1: DISTINCT
SELECT DISTINCT e.name
FROM employees e
JOIN orders o ON o.employee_id = e.id;

-- Cara 2: EXISTS (lebih tepat maksudnya, tidak pernah menggandakan)
SELECT e.name
FROM employees e
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.employee_id = e.id);
```

Keduanya menghasilkan Andi, Ayu, Agus. Cara 2 lebih disukai di tabel besar dan lebih jujur terhadap pertanyaannya: kita tidak butuh data pesanan, hanya keberadaannya.

> 📌 **Wajib ingat (Bab 9)**
> ```sql
> -- Anti-join: A yang tidak punya pasangan di B
> SELECT a.* FROM A a LEFT JOIN B b ON b.a_id = a.id WHERE b.id IS NULL;
> -- Semi-join: A yang punya minimal satu pasangan di B
> SELECT a.* FROM A a WHERE EXISTS (SELECT 1 FROM B b WHERE b.a_id = a.id);
> ```
> - Anti-join: cek **primary key** tabel kanan `IS NULL`.
> - **Jangan NOT IN** bila subquery bisa berisi NULL; pakai LEFT JOIN + IS NULL atau NOT EXISTS.
> - Semi-join: **EXISTS** atau **DISTINCT**, agar tidak tergandakan.

## Bab 10: JOIN lebih dari dua tabel dan variasi lain

### 10.1 Rantai JOIN

**Konsep.** Kamu bisa menambahkan JOIN sebanyak yang diperlukan. Setiap JOIN menyambungkan satu tabel baru ke hasil gabungan sebelumnya.

**Permintaan:** detail setiap pesanan: nomor pesanan, nilai, nama karyawan, dan nama departemen.

```sql
SELECT o.id AS order_id, o.amount, e.name, d.dept_name
FROM orders o
JOIN employees e   ON o.employee_id = e.id
JOIN departments d ON e.dept_id = d.id
ORDER BY o.id;
```

| order_id | amount | name | dept_name |
| --- | --- | --- | --- |
| 101 | 500 | Andi | Sales |
| 102 | 300 | Andi | Sales |
| 103 | 700 | Ayu | Sales |
| 104 | 400 | Agus | IT |
| 105 | 200 | Andi | Sales |

Pesanan 106 hilang karena INNER JOIN ke `employees` tidak menemukan karyawan 9.

**Cara membaca rantai JOIN:** ikuti jalur kunci seperti mengikuti peta. `orders.employee_id` → `employees.id`, lalu `employees.dept_id` → `departments.id`. Setiap ON menyebut kunci yang menghubungkan tabel baru dengan tabel yang **sudah ada** di rantai.

### 10.2 Jebakan: LEFT JOIN diikuti INNER JOIN

**Permintaan:** total penjualan setiap departemen, **termasuk departemen tanpa penjualan**.

```sql
-- SALAH
SELECT d.dept_name, COALESCE(SUM(o.amount), 0) AS total
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
JOIN orders o         ON o.employee_id = e.id      -- INNER!
GROUP BY d.dept_name;
-- Hanya Sales 1700 dan IT 400. HR dan Finance hilang.
```

LEFT JOIN pertama menjaga semua departemen, tetapi INNER JOIN berikutnya membuang setiap baris yang tidak punya pesanan, termasuk HR dan Finance. Efeknya sama dengan WHERE yang membunuh LEFT JOIN (Bab 3.6).

```sql
-- BENAR: setelah LEFT JOIN, tabel yang menggantung di sisi kanan juga di-LEFT JOIN
SELECT d.dept_name, COALESCE(SUM(o.amount), 0) AS total
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
LEFT JOIN orders o    ON o.employee_id = e.id
GROUP BY d.dept_name
ORDER BY total DESC, d.dept_name;
```

| dept_name | total |
| --- | --- |
| Sales | 1700 |
| IT | 400 |
| Finance | 0 |
| HR | 0 |

**Aturan:** begitu kamu memakai LEFT JOIN untuk menjaga baris, **semua JOIN berikutnya yang tersambung ke tabel kanan itu juga harus LEFT JOIN**.

(Aman di sini karena kita hanya menjumlahkan `o.amount` dari sisi "banyak". Kalau kamu juga menjumlahkan gaji, ingat fan-out di Bab 8.)

### 10.3 JOIN dengan syarat bukan sama dengan (non-equi join)

**Konsep.** Syarat ON tidak harus `=`. Kamu bisa memakai `BETWEEN`, `<`, `>`, atau gabungan syarat. Kegunaan klasik: mencocokkan nilai dengan **rentang**.

**Permintaan:** tentukan golongan gaji setiap karyawan berdasarkan tabel `salary_grades`.

```sql
SELECT e.name, e.salary, g.grade
FROM employees e
LEFT JOIN salary_grades g
  ON e.salary BETWEEN g.min_salary AND g.max_salary
ORDER BY g.grade, e.name;
```

| name | salary | grade |
| --- | --- | --- |
| Agus | 8500 | A |
| Budi | 9000 | A |
| Andi | 6000 | B |
| Ayu | 7500 | B |
| Dewi | 7500 | B |
| Citra | 5000 | C |
| Eko | 4500 | C |
| Fajar | NULL | NULL |

Fajar tidak punya golongan karena `NULL BETWEEN ...` tidak pernah TRUE; LEFT JOIN membuatnya tetap muncul.

⚠️ **Celah rentang.** Golongan B berakhir di 7999 dan A mulai 8000. Gaji 7999,50 tidak masuk golongan mana pun. Desain yang lebih aman memakai rentang setengah terbuka ([Section 2](/learn/sql/where), Bab 5.3): `ON e.salary >= g.min_salary AND e.salary < g.next_min`.

### 10.4 ON dengan beberapa syarat

Kunci penghubung bisa terdiri dari lebih dari satu kolom (composite key), atau kamu bisa menambah syarat pemasangan:

```sql
-- Pola composite key (contoh umum)
FROM sales s
JOIN targets t
  ON s.store_id = t.store_id
 AND s.month    = t.month
```

Lupa salah satu kolom pada composite key adalah penyebab umum fan-out: setiap penjualan akan dipasangkan dengan target **semua bulan** di toko itu.

### 10.5 USING, NATURAL JOIN, dan sintaks lama

**USING.** Jika kolom penghubung bernama sama di kedua tabel, `USING` mempersingkat ON:

```sql
-- Jika kedua tabel punya kolom dept_id
SELECT * FROM employees JOIN dept_budgets USING (dept_id);
-- setara dengan: ON employees.dept_id = dept_budgets.dept_id
```

Di data kita tidak bisa dipakai, karena namanya berbeda (`employees.dept_id` dan `departments.id`). Ini alasan banyak tim memberi nama PK seperti `dept_id` di semua tabel.

**NATURAL JOIN.** Menggabungkan otomatis berdasarkan **semua kolom bernama sama**. **Hindari.** Jika suatu hari kedua tabel sama-sama mendapat kolom `created_at` atau `name`, NATURAL JOIN diam-diam ikut memakainya sebagai syarat, dan hasilnya berubah tanpa ada yang mengubah query.

**Sintaks lama dengan koma.** Kamu akan menemukannya di query lama:

```sql
SELECT e.name, d.dept_name
FROM employees e, departments d
WHERE e.dept_id = d.id;
```

Ini setara INNER JOIN. Masalahnya, syarat penghubung bercampur dengan syarat filter di WHERE, dan **lupa satu syarat langsung menjadi CROSS JOIN** tanpa peringatan. Tidak ada cara menulis LEFT JOIN dengan sintaks ini secara standar. **Selalu pakai `JOIN ... ON` yang eksplisit.**

### 10.6 🔍 Di balik layar: bagaimana database menjalankan JOIN

Secara logika, JOIN terjadi di langkah FROM, sebelum WHERE. Secara fisik, optimizer memilih algoritma yang paling murah:

| Algoritma | Cara kerja sederhana | Cocok untuk |
| --- | --- | --- |
| Nested loop | untuk setiap baris kiri, cari pasangan di kanan | tabel kecil, atau kanan punya index di kolom JOIN |
| Hash join | buat "kamus" dari satu tabel, lalu cocokkan tabel lain | tabel besar tanpa urutan, syarat `=` |
| Merge join | urutkan kedua tabel, lalu cocokkan berdampingan | data yang sudah terurut atau ber-index |

Kamu tidak memilih algoritmanya; optimizer yang menentukan (ingat sifat declarative SQL di [Section 1](/learn/sql/select)). Untuk INNER JOIN, urutan penulisan tabel juga tidak memengaruhi hasil, dan optimizer bebas mengubah urutannya. Yang bisa kamu bantu adalah memastikan **kolom JOIN ber-index**. Detailnya di [Section 9](/learn/sql/indexes-explain).

Satu contoh menarik ada di non-equi join (Bab 10.3). Query golongan gaji dengan `BETWEEN` tampil sebagai `Nested Loop` dengan `Join Filter`. Hash join hanya bisa dipakai untuk syarat sama dengan, karena buku saku hanya bisa dibuka di satu halaman yang tepat, bukan di rentang halaman. Untuk rentang, database kembali ke cara paling dasar: setiap karyawan diuji terhadap setiap golongan.

> 📌 **Wajib ingat (Bab 10)**
> - Rantai JOIN: ikuti jalur kunci, setiap ON menghubungkan tabel baru ke tabel yang sudah ada.
> - **Setelah LEFT JOIN, JOIN lanjutan dari sisi kanan juga LEFT.**
> - Non-equi join: `ON nilai BETWEEN min AND max` untuk mencocokkan rentang.
> - Composite key: **semua kolom kunci** wajib di ON.
> - **Hindari NATURAL JOIN dan sintaks koma.** Selalu `JOIN ... ON`.
> - Kolom JOIN sebaiknya **ber-index**.

## Bab 11: Strategi menulis query JOIN

Gunakan langkah-langkah ini setiap kali permintaan melibatkan lebih dari satu tabel.

| No | Pertanyaan | Hasilnya |
| --- | --- | --- |
| 1 | Kolom yang diminta ada di tabel mana saja? | daftar tabel yang dibutuhkan |
| 2 | Bagaimana tabel-tabel itu terhubung? (FK → PK) | syarat `ON` |
| 3 | **Daftar apa yang tidak boleh ada yang hilang?** | tabel di `FROM` (kiri) |
| 4 | Boleh ada baris tanpa pasangan di hasil? | ya → `LEFT JOIN`; tidak → `JOIN` |
| 5 | Syarat filter menyangkut tabel kanan dari LEFT JOIN? | taruh di `ON`, bukan `WHERE` |
| 6 | Saya menjumlahkan angka dari sisi "satu" setelah JOIN ke sisi "banyak"? | waspada fan-out: EXISTS atau agregasi dulu |
| 7 | Hitung pakai apa? | setelah LEFT JOIN: `COUNT(kolom_kanan)` |

**Contoh permintaan:** tampilkan semua departemen beserta jumlah pesanan dan total penjualan, termasuk departemen tanpa penjualan, urut dari total terbesar.

| No | Jawaban |
| --- | --- |
| 1 | `dept_name` di departments; jumlah dan total dari orders; penghubungnya employees |
| 2 | `employees.dept_id = departments.id`, `orders.employee_id = employees.id` |
| 3 | semua departemen → `FROM departments d` |
| 4 | departemen tanpa penjualan harus muncul → LEFT JOIN, dan LEFT lagi untuk orders |
| 5 | tidak ada filter |
| 6 | yang dijumlahkan `amount` dari sisi "banyak" → aman |
| 7 | `COUNT(o.id)`, `COALESCE(SUM(o.amount), 0)` |

```sql
SELECT d.dept_name,
       COUNT(o.id)                AS jumlah_pesanan,
       COALESCE(SUM(o.amount), 0) AS total_penjualan
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
LEFT JOIN orders o    ON o.employee_id = e.id
GROUP BY d.dept_name
ORDER BY total_penjualan DESC, d.dept_name;
```

| dept_name | jumlah_pesanan | total_penjualan |
| --- | --- | --- |
| Sales | 4 | 1700 |
| IT | 1 | 400 |
| Finance | 0 | 0 |
| HR | 0 | 0 |

**Kamus kata permintaan ke JOIN:**

| Kata di permintaan | SQL |
| --- | --- |
| "beserta nama departemen", "lengkap dengan" | JOIN ke tabel referensi |
| "semua X, termasuk yang tidak punya Y" | `X LEFT JOIN Y` |
| "hanya yang punya" | `JOIN` (INNER) |
| "X yang tidak punya Y", "belum pernah", "tanpa" | anti-join: `LEFT JOIN ... WHERE y.id IS NULL` |
| "X yang punya minimal satu Y", "pernah" | `EXISTS` atau `JOIN` + `DISTINCT` |
| "jumlah Y per X, termasuk nol" | `X LEFT JOIN Y`, `COUNT(y.id)` |
| "data yang tidak cocok di kedua sisi" | `FULL JOIN ... WHERE a.id IS NULL OR b.id IS NULL` |
| "semua kombinasi" | `CROSS JOIN` |
| "atasan", "pasangan dalam kelompok yang sama" | self join |
| "golongan", "rentang", "masuk kategori" | non-equi join dengan `BETWEEN` |

## Bab 12: Ringkasan satu halaman

### Enam jenis JOIN

| JOIN | Hasil | Baris tanpa pasangan |
| --- | --- | --- |
| `INNER JOIN` / `JOIN` | hanya pasangan yang cocok | dibuang dari kedua sisi |
| `LEFT JOIN` | semua kiri + pasangan | kiri tetap, kanan NULL |
| `RIGHT JOIN` | semua kanan + pasangan | kanan tetap, kiri NULL (pakai LEFT saja) |
| `FULL JOIN` | semua dari kedua sisi | keduanya tetap (tidak ada di MySQL) |
| `CROSS JOIN` | setiap kiri × setiap kanan | tidak ada syarat |
| Self join | tabel dengan dirinya sendiri | tergantung jenis JOIN yang dipakai |

### Hasil di data contoh (employees × departments)

| JOIN | Jumlah baris | Eko | Finance |
| --- | --- | --- | --- |
| INNER | 7 | hilang | hilang |
| employees LEFT departments | 8 | ada (dept NULL) | hilang |
| departments LEFT employees | 8 | hilang | ada (nama NULL) |
| FULL | 9 | ada | ada |
| CROSS | 32 | semua kombinasi | semua kombinasi |

### Pola wajib

```sql
-- 1. JOIN dasar
SELECT e.name, d.dept_name
FROM employees e
JOIN departments d ON e.dept_id = d.id;

-- 2. Hitung termasuk nol
SELECT d.dept_name, COUNT(e.id)
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
GROUP BY d.dept_name;

-- 3. Anti-join
SELECT d.dept_name
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
WHERE e.id IS NULL;

-- 4. Filter tabel kanan tanpa membunuh LEFT JOIN
SELECT e.name, o.amount
FROM employees e
LEFT JOIN orders o ON o.employee_id = e.id AND o.amount > 300;

-- 5. Self join pasangan unik
SELECT a.name, b.name
FROM employees a
JOIN employees b ON a.city = b.city AND a.id < b.id;

-- 6. Agregasi dulu, baru JOIN (anti fan-out)
SELECT e.name, COALESCE(p.total, 0)
FROM employees e
LEFT JOIN (SELECT employee_id, SUM(amount) AS total
           FROM orders GROUP BY employee_id) p
  ON p.employee_id = e.id;
```

### Dua belas aturan emas Section 4

1. JOIN menghubungkan tabel lewat **FK = PK**.
2. **Selalu pakai alias tabel**, dan awali setiap kolom dengan aliasnya.
3. INNER JOIN membuang baris tanpa pasangan **di kedua sisi**; FK NULL tidak pernah cocok.
4. LEFT JOIN menjaga **semua baris kiri**; pilih kiri dengan "**daftar apa yang tidak boleh hilang?**"
5. Setiap baris kiri muncul **minimal sekali**, bisa berkali-kali.
6. **Setelah LEFT JOIN, hitung pakai `COUNT(kolom_kanan)`**, bukan `COUNT(*)`.
7. **Syarat kolom kanan dari LEFT JOIN taruh di ON**, bukan WHERE (kecuali `IS NULL` untuk anti-join).
8. **Setelah LEFT JOIN, JOIN berikutnya dari sisi kanan juga LEFT.**
9. JOIN ke sisi "banyak" **menggandakan** angka sisi "satu" (fan-out). Pakai EXISTS atau agregasi dulu.
10. Anti-join: `LEFT JOIN ... WHERE kanan.id IS NULL` atau `NOT EXISTS`; **hindari NOT IN**.
11. RIGHT JOIN = LEFT JOIN dibalik; **biasakan LEFT saja**. MySQL tidak punya FULL JOIN.
12. **Hindari NATURAL JOIN dan sintaks koma**; hitung baris sebelum dan sesudah JOIN.

### Perbandingan antar database

| Kebutuhan | PostgreSQL | MySQL | SQL Server |
| --- | --- | --- | --- |
| INNER, LEFT, RIGHT, CROSS JOIN | ya | ya | ya |
| FULL JOIN | ya | **tidak** (pakai LEFT UNION RIGHT) | ya |
| `USING` | ya | ya | **tidak** |
| `NATURAL JOIN` | ya (hindari) | ya (hindari) | tidak |

## Bab 13: Latihan ketelitian

Kesalahan JOIN punya dua wajah: **baris yang hilang** dan **angka yang membengkak**. Keduanya tidak menimbulkan error, dan keduanya menghasilkan laporan yang tampak rapi. Latihan ini melatihmu menangkap keduanya sebelum laporan dikirim.

Untuk setiap tugas, lakukan tiga hal:

1. Tulis query-nya dan jalankan di Supabase.
2. Periksa hasilnya dengan lima pertanyaan ketelitian, lalu catat keanehan yang kamu temukan.
3. Tulis satu pertanyaan atau catatan untuk peminta.

**Lima pertanyaan ketelitian:** ada NULL? ada nilai kembar? permintaannya bisa dibaca dua cara? ada yang seharusnya muncul tapi tidak muncul? jumlah barisnya masuk akal?

Untuk Section 4, tambahkan dua pemeriksaan lagi:

- **Hitung baris sebelum dan sesudah JOIN.** Kalau bertambah, cari tahu kenapa. Kalau berkurang, cari tahu siapa yang hilang.
- **Cocokkan total.** Jumlah penjualan setelah JOIN harus sama dengan `SELECT SUM(amount) FROM orders`. Kalau beda, ada yang hilang atau tergandakan.

### 13.1 Permintaan kerja

**Tugas 1. Pesan dari Bu Rina (HR)**
> "Tolong kirim daftar nama karyawan beserta nama departemennya."

**Tugas 2. Pesan lanjutan dari Bu Rina**
> "Sekalian, jumlah karyawan per departemen. Pakai nama departemen ya, bukan nomor."

**Tugas 3. Pesan dari Pak Dodi (Keuangan)**
> "Saya butuh total penjualan setiap karyawan."

**Tugas 4. Pesan lanjutan dari Pak Dodi**
> "Berapa total gaji karyawan yang pernah menangani pesanan? Untuk menghitung rasio biaya penjualan."

**Tugas 5. Pesan dari Mbak Sinta (tim pelatihan)**
> "Siapa saja karyawan yang belum pernah menangani pesanan? Mau kami ikutkan pelatihan penjualan."

**Tugas 6. Pesan dari tim data**
> "Kami curiga ada pesanan yang tercatat atas nama karyawan yang tidak terdaftar. Bisa dicek?"

**Tugas 7. Pesan dari Pak Dodi**
> "Buatkan laporan per departemen: jumlah karyawan, total gaji, dan total penjualan."

**Tugas 8. Pesan dari Mas Yoga (HR)**
> "Tolong tentukan golongan gaji setiap karyawan berdasarkan tabel `salary_grades`."

**Tugas 9. Pesan dari Mbak Sinta**
> "Kami mau bikin program berangkat bareng. Tolong pasangkan karyawan yang tinggal di kota yang sama."

**Tugas 10. Pesan dari Pak Dodi**
> "Total penjualan per departemen, termasuk departemen yang belum ada penjualannya."

### 13.2 Periksa query rekanmu

**Tugas 11.** Rekanmu ingin "semua karyawan, beserta pesanan mereka yang nilainya di atas 300". Hasilnya hanya 3 baris. Kenapa?

```sql
SELECT e.name, o.id, o.amount
FROM employees e
LEFT JOIN orders o ON o.employee_id = e.id
WHERE o.amount > 300;
```

**Tugas 12.** Laporan ini menyebut Finance punya 1 karyawan. Apa yang salah?

```sql
SELECT d.dept_name, COUNT(*) AS jumlah
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
GROUP BY d.dept_name;
```

**Tugas 13.** Rekanmu ingin total penjualan **semua** departemen, tapi HR dan Finance hilang. Kenapa?

```sql
SELECT d.dept_name, SUM(o.amount) AS penjualan
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
JOIN orders o ON o.employee_id = e.id
GROUP BY d.dept_name;
```

**Tugas 14.** Query ini menghasilkan 32 baris. Rekanmu mengira datanya rusak. Apa yang terjadi?

```sql
SELECT e.name, d.dept_name
FROM employees e, departments d;
```

### 13.3 Pembahasan

**Tugas 1**

Versi pertama yang biasanya ditulis:

```sql
SELECT e.name, d.dept_name
FROM employees e
JOIN departments d ON e.dept_id = d.id;
-- 7 baris
```

🔎 Tabel karyawan berisi 8 orang, tapi hasilnya 7. **Eko hilang**, karena `dept_id`-nya NULL dan INNER JOIN hanya menampilkan yang punya pasangan. Untuk daftar karyawan, hampir pasti semua orang harus muncul:

```sql
SELECT e.name, COALESCE(d.dept_name, 'Belum ada departemen') AS departemen
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.id
ORDER BY e.name;
-- 8 baris, Eko tampil dengan "Belum ada departemen"
```

💬 "Bu, ini daftar 8 karyawan. Eko belum tercatat departemennya, jadi saya tulis 'Belum ada departemen'."

**Tugas 2**

```sql
SELECT d.dept_name, COUNT(e.id) AS jumlah
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
GROUP BY d.id, d.dept_name
ORDER BY d.id;
```

| dept_name | jumlah |
| --- | --- |
| Sales | 3 |
| IT | 3 |
| HR | 1 |
| Finance | 0 |

🔎 Ada dua hal. Pertama, Finance tampil dengan 0, karena kita mulai dari tabel departemen dan memakai `COUNT(e.id)`. Kedua, jumlahnya 3 + 3 + 1 + 0 = **7, bukan 8**. Eko tidak masuk departemen mana pun, jadi ia tidak terhitung di laporan yang dimulai dari departemen. Laporan ini benar, tapi pembacanya bisa bingung kalau mencocokkannya dengan total karyawan.

💬 "Bu, totalnya 7 karena satu karyawan, Eko, belum punya departemen. Finance memang belum punya karyawan."

**Tugas 3**

```sql
SELECT e.name, COALESCE(SUM(o.amount), 0) AS total_penjualan, COUNT(o.id) AS jumlah_pesanan
FROM employees e
LEFT JOIN orders o ON o.employee_id = e.id
GROUP BY e.id, e.name
ORDER BY total_penjualan DESC, e.name;
```

Hasilnya: Andi 1000 (3 pesanan), Ayu 700, Agus 400, dan lima karyawan lain 0.

🔎 Coba cocokkan total: 1000 + 700 + 400 = **2.100**. Sementara `SELECT SUM(amount) FROM orders` memberi **2.200**. Selisih 100 berasal dari pesanan 106 milik `employee_id = 9`, karyawan yang tidak ada di tabel. Karena laporan dimulai dari karyawan, pesanan itu tidak punya tempat dan hilang tanpa suara.

💬 "Pak, total per karyawan 2.100, sedangkan total semua pesanan 2.200. Selisih 100 dari satu pesanan yang tercatat atas karyawan nomor 9, yang tidak ada di data karyawan."

**Tugas 4**

Versi yang langsung terpikir:

```sql
SELECT SUM(e.salary)
FROM employees e
JOIN orders o ON o.employee_id = e.id;
-- 34000
```

🔎 Angka ini **salah**. Andi punya tiga pesanan, sehingga barisnya muncul tiga kali dan gajinya ikut terjumlah tiga kali: 6000 × 3 + 7500 + 8500 = 34.000. Pak Dodi hanya butuh tahu **apakah** seseorang pernah menangani pesanan, bukan berapa kali. Untuk itu, pakai `EXISTS`:

```sql
SELECT SUM(e.salary) AS total_gaji
FROM employees e
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.employee_id = e.id);
-- 22000
```

Selisih 12.000 ini akan membuat rasio biaya penjualan tampak jauh lebih buruk dari kenyataan.

💬 Tidak perlu bertanya. Tapi sebutkan bahwa angka ini dihitung dari tiga karyawan: Andi, Ayu, dan Agus.

**Tugas 5**

```sql
SELECT e.name, e.dept_id
FROM employees e
LEFT JOIN orders o ON o.employee_id = e.id
WHERE o.id IS NULL
ORDER BY e.name;
```

Hasilnya: Budi (2), Citra (3), Dewi (1), Eko (NULL), Fajar (2).

🔎 Query-nya benar, tapi daftarnya patut dipertanyakan. Budi dan Fajar ada di IT, Citra di HR. Mereka mungkin memang tidak bertugas menjual, sehingga wajar tidak punya pesanan. Kalau pelatihannya untuk tim penjualan, hanya **Dewi** dari Sales (departemen 1) yang benar-benar relevan. Eko juga perlu dicek karena departemennya belum tercatat.

💬 "Mbak, ada lima orang tanpa pesanan, tapi tiga di antaranya dari IT dan HR. Pelatihannya untuk semua, atau hanya tim Sales? Kalau hanya Sales, cuma Dewi."

**Tugas 6**

```sql
SELECT o.*
FROM orders o
LEFT JOIN employees e ON e.id = o.employee_id
WHERE e.id IS NULL;
```

| id | employee_id | amount | order_date |
| --- | --- | --- | --- |
| 106 | 9 | 100 | 2025-03-05 |

🔎 Pesanan 106 adalah **data yatim**: ia menunjuk ke karyawan nomor 9 yang tidak ada. Penyebabnya bisa macam-macam: karyawan yang sudah dihapus, salah ketik nomor, atau data impor yang tidak dicek. Tabel `orders` juga tidak punya foreign key, sehingga database tidak menolaknya. Laporkan temuan ini apa adanya, jangan dihapus atau diperbaiki sendiri.

💬 "Ada satu pesanan, nomor 106 senilai 100, yang tercatat atas karyawan nomor 9. Karyawan itu tidak ada di data. Apakah ia karyawan lama yang sudah dihapus, atau salah input?"

**Tugas 7**

Versi yang langsung terpikir, dengan tiga tabel sekaligus:

```sql
SELECT d.dept_name, COUNT(e.id) AS jumlah_karyawan,
       SUM(e.salary) AS total_gaji, SUM(o.amount) AS total_penjualan
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
LEFT JOIN orders o ON o.employee_id = e.id
GROUP BY d.id, d.dept_name
ORDER BY d.id;
```

| dept_name | jumlah_karyawan | total_gaji | total_penjualan |
| --- | --- | --- | --- |
| Sales | 5 | 33000 | 1700 |
| IT | 3 | 17500 | 400 |
| HR | 1 | 5000 | NULL |
| Finance | 0 | NULL | NULL |

🔎 **Sales punya 3 karyawan, bukan 5, dan total gajinya 21.000, bukan 33.000.** Andi digandakan tiga kali oleh pesanannya. Perhatikan bahwa total penjualan tetap benar, karena setiap pesanan tetap muncul sekali. Yang rusak adalah angka dari sisi "satu", yaitu karyawan. Perbaikannya: ringkas setiap tabel dulu, baru gabungkan.

```sql
WITH per_karyawan AS (
  SELECT dept_id, COUNT(*) AS jumlah, SUM(salary) AS gaji
  FROM employees
  GROUP BY dept_id
),
per_penjualan AS (
  SELECT e.dept_id, SUM(o.amount) AS jual
  FROM orders o
  JOIN employees e ON e.id = o.employee_id
  GROUP BY e.dept_id
)
SELECT d.dept_name,
       COALESCE(k.jumlah, 0) AS jumlah_karyawan,
       k.gaji                AS total_gaji,
       COALESCE(p.jual, 0)   AS total_penjualan
FROM departments d
LEFT JOIN per_karyawan k  ON k.dept_id = d.id
LEFT JOIN per_penjualan p ON p.dept_id = d.id
ORDER BY d.id;
```

| dept_name | jumlah_karyawan | total_gaji | total_penjualan |
| --- | --- | --- | --- |
| Sales | 3 | 21000 | 1700 |
| IT | 3 | 17500 | 400 |
| HR | 1 | 5000 | 0 |
| Finance | 0 | NULL | 0 |

`WITH` (CTE) dibahas lengkap di [Section 5](/learn/sql/subquery-cte). Untuk sekarang, bacalah sebagai "siapkan dua tabel ringkasan, lalu gabungkan". Total gaji IT juga belum termasuk Fajar, dan pesanan 106 serta Eko tidak tercakup di laporan per departemen.

💬 "Pak, total gaji IT belum termasuk Fajar. Satu pesanan senilai 100 dan satu karyawan tanpa departemen tidak masuk ke departemen mana pun."

**Tugas 8**

```sql
SELECT e.name, e.salary, g.grade
FROM employees e
LEFT JOIN salary_grades g ON e.salary BETWEEN g.min_salary AND g.max_salary
ORDER BY e.id;
```

Hasilnya: Andi B, Budi A, Ayu B, Citra C, Agus A, Dewi B, Eko C, Fajar NULL.

🔎 Ada dua hal. Pertama, dengan INNER JOIN, **Fajar hilang**, karena gaji NULL tidak masuk rentang mana pun. Kami memakai LEFT JOIN supaya ia tetap tampil. Kedua, perhatikan batas golongan: B berakhir di 7.999, A mulai di 8.000. Kolom gaji kita bertipe `NUMERIC(10,2)`, jadi gaji 7.999,50 secara teknis bisa ada, dan ia **tidak masuk golongan mana pun**. Celah seperti ini sering lolos sampai suatu hari ada data yang jatuh ke dalamnya.

💬 "Mas, Fajar belum bisa ditentukan golongannya karena gajinya belum tercatat. Selain itu, ada celah antara 7.999 dan 8.000 di tabel golongan. Apakah batasnya perlu diperjelas?"

**Tugas 9**

```sql
SELECT a.name AS karyawan_1, b.name AS karyawan_2, a.city
FROM employees a
JOIN employees b ON a.city = b.city AND a.id < b.id
ORDER BY a.city, a.id, b.id;
```

Hasilnya 7 pasangan: satu di Bandung (Budi-Agus) dan enam di Jakarta.

🔎 Kalau syaratnya `a.id <> b.id`, hasilnya **14 baris**, karena setiap pasangan muncul dua kali (Andi-Ayu dan Ayu-Andi). Syarat `a.id < b.id` memastikan setiap pasangan muncul sekali. Keanehan berikutnya ada di makna permintaannya: Jakarta punya empat orang, jadi enam pasangan saling tumpang tindih. Yang dibutuhkan Mbak Sinta mungkin bukan semua pasangan, melainkan daftar rombongan per kota. Eko di Medan dan Citra di Surabaya tidak punya pasangan sama sekali.

💬 "Mbak, yang dibutuhkan daftar semua pasangan, atau daftar rombongan per kota? Eko dan Citra tidak punya teman sekota."

**Tugas 10**

```sql
SELECT d.dept_name, COALESCE(SUM(o.amount), 0) AS total_penjualan
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
LEFT JOIN orders o ON o.employee_id = e.id
GROUP BY d.id, d.dept_name
ORDER BY d.id;
```

Hasilnya: Sales 1700, IT 400, HR 0, Finance 0.

🔎 Cocokkan total: 1700 + 400 = **2.100**, bukan 2.200. Pesanan 106 tidak bisa dimasukkan ke departemen mana pun, karena karyawannya tidak ada. Perhatikan juga bahwa JOIN kedua harus **LEFT JOIN**. Kalau INNER, HR dan Finance hilang (lihat Tugas 13).

💬 "Pak, total per departemen 2.100. Satu pesanan senilai 100 tidak bisa dikaitkan ke departemen mana pun karena karyawannya tidak terdaftar."

**Tugas 11**

Syarat `o.amount > 300` di WHERE dikerjakan setelah LEFT JOIN. Untuk karyawan tanpa pesanan, `o.amount` bernilai NULL, dan `NULL > 300` tidak TRUE, sehingga mereka dibuang. LEFT JOIN-nya berubah menjadi INNER JOIN. Perbaikannya: pindahkan syarat itu ke ON.

```sql
SELECT e.name, o.id, o.amount
FROM employees e
LEFT JOIN orders o ON o.employee_id = e.id AND o.amount > 300;
-- 8 baris: Andi (101), Ayu (103), Agus (104), lima lainnya kosong
```

**Tugas 12**

`COUNT(*)` menghitung baris, dan LEFT JOIN tetap menghasilkan satu baris untuk Finance, dengan kolom karyawan berisi NULL. Hitunglah kolom dari tabel kanan: `COUNT(e.id)`. Hasilnya Finance 0.

**Tugas 13**

Setelah LEFT JOIN, JOIN berikutnya juga harus LEFT. `JOIN orders` (INNER) membuang setiap baris yang tidak punya pesanan, termasuk HR dan Finance yang sudah susah payah dipertahankan oleh LEFT JOIN pertama. Perbaikannya: ganti `JOIN orders` menjadi `LEFT JOIN orders`, seperti di Tugas 10.

**Tugas 14**

Sintaks koma tanpa syarat menghasilkan **CROSS JOIN**: setiap karyawan dipasangkan dengan setiap departemen, 8 × 4 = 32 baris. Datanya tidak rusak; query-nya yang lupa syarat penghubung. Selalu tulis `JOIN ... ON`, jangan sintaks koma.

### 13.4 Menilai dirimu sendiri

| Yang dihitung | Cara menghitung |
| --- | --- |
| **Query benar** | Berapa tugas yang query-nya menghasilkan data yang tepat (dari 14) |
| **Keanehan ditemukan sendiri** | Berapa keanehan di Tugas 1-10 yang kamu catat **sebelum** membaca pembahasan |

Perhatian khusus untuk Tugas 3, 4, 7, dan 10. Keempatnya hanya bisa ditangkap dengan dua pemeriksaan tambahan di awal bab ini: menghitung baris sebelum dan sesudah JOIN, dan mencocokkan total dengan tabel aslinya.

| Hasil | Langkah berikutnya |
| --- | --- |
| Query hampir semua benar, keanehan banyak ditemukan | Siap lanjut ke [Section 5](/learn/sql/subquery-cte) |
| Query benar, keanehan sedikit ditemukan | Ulangi latihan besok, dan cocokkan total untuk setiap hasil |
| Query banyak yang salah | Baca ulang Bab 3, 8, dan 9, lalu coba lagi |

## Bab 14: Jelaskan dengan kata-katamu

Bayangkan rekan baru di timmu bertanya hal-hal berikut. Jawab dengan suara, satu sampai tiga kalimat, tanpa melihat catatan. Setelah itu, bandingkan dengan contoh jawaban.

| Pertanyaan rekan baru | Contoh jawaban |
| --- | --- |
| "INNER JOIN sama LEFT JOIN bedanya apa?" | INNER hanya menampilkan baris yang punya pasangan di kedua tabel. LEFT menampilkan semua baris tabel kiri, dengan NULL di kolom kanan kalau tidak ada pasangan. |
| "LEFT sama RIGHT JOIN bedanya apa?" | Sisi yang dijaga. A RIGHT JOIN B sama dengan B LEFT JOIN A. Dalam praktik, cukup pakai LEFT JOIN supaya mudah dibaca. |
| "FULL JOIN dipakai buat apa?" | Menampilkan semua baris dari kedua tabel. Berguna untuk mencocokkan dua sumber data dan menemukan yang tidak cocok di kedua sisi. |
| "CROSS JOIN itu apa?" | Setiap baris kiri dipasangkan dengan setiap baris kanan. Berguna untuk membuat semua kombinasi, dan berbahaya kalau terjadi tanpa sengaja. |
| "Self join itu gimana?" | Menggabungkan tabel dengan dirinya sendiri memakai dua alias. Contohnya karyawan beserta atasannya, atau pasangan karyawan sekota. |
| "Gimana cari baris yang nggak punya pasangan?" | LEFT JOIN lalu `WHERE` primary key tabel kanan `IS NULL`, atau pakai NOT EXISTS. Hindari NOT IN kalau ada NULL. |
| "Syarat di ON sama di WHERE bedanya apa?" | Di ON, syarat menentukan baris mana yang dipasangkan, dan baris kiri tetap muncul. Di WHERE, syarat menyaring hasil akhir, sehingga syarat pada kolom kanan bisa mengubah LEFT JOIN menjadi INNER JOIN. |
| "Kenapa jumlah baris bisa bertambah setelah JOIN?" | Karena hubungan satu-ke-banyak. Setiap baris di sisi "satu" muncul sekali untuk setiap pasangannya di sisi "banyak". |
| "Gimana biar angka nggak dobel setelah JOIN?" | Ringkas tabel sisi "banyak" dulu sebelum JOIN, atau pakai EXISTS kalau hanya perlu mengecek keberadaan. Selalu cek jumlah baris dan cocokkan total. |
| "Kenapa COUNT(*) kasih angka 1 untuk departemen kosong?" | Karena LEFT JOIN tetap menghasilkan satu baris berisi NULL. COUNT(*) menghitung baris, jadi seharusnya pakai COUNT dari kolom tabel kanan. |
| "JOIN bisa pakai syarat selain sama dengan?" | Bisa, misalnya `ON nilai BETWEEN min AND max` untuk mencocokkan rentang. Ini disebut non-equi join. |
| "Database ngejalanin JOIN gimana?" | Optimizer memilih algoritmanya: nested loop untuk data kecil atau ber-index, hash join untuk tabel besar dengan syarat sama dengan, dan merge join untuk data yang sudah urut. |

## Penutup

Dengan Section 4, kamu sudah melewati topik yang paling menentukan kualitas laporan. Kemampuan memilih jenis JOIN yang tepat dan menghindari fan-out membedakan orang yang "bisa menulis JOIN" dengan orang yang hasil laporannya bisa dipercaya.

**Checklist sebelum lanjut.** Pastikan kamu bisa melakukan semua ini **tanpa melihat catatan**:

- [ ] Menjelaskan PK, FK, dan hubungan satu-ke-banyak.
- [ ] Menulis INNER JOIN dan LEFT JOIN dengan alias tabel.
- [ ] Memilih tabel kiri yang benar dengan pertanyaan "daftar apa yang tidak boleh hilang?".
- [ ] Menghitung termasuk nol dengan `COUNT(kolom_kanan)` setelah LEFT JOIN.
- [ ] Menjelaskan dan memperbaiki WHERE yang membunuh LEFT JOIN.
- [ ] Menulis anti-join untuk mencari data tanpa pasangan.
- [ ] Menulis rantai JOIN tiga tabel dan menjaga LEFT JOIN sampai akhir.
- [ ] Mengenali fan-out dan memperbaikinya dengan EXISTS atau agregasi dulu.
- [ ] Menulis self join untuk pasangan unik dan pola atasan.
- [ ] Menjelaskan beda INNER, LEFT, RIGHT, FULL, dan CROSS JOIN dalam satu kalimat masing-masing.
- [ ] Menghitung baris sebelum dan sesudah JOIN, dan mencocokkan total dengan tabel aslinya.

**Rutinitas harian (15-20 menit):** tulis ulang enam pola wajib di Bab 12 dari ingatan, lalu kerjakan ulang Tugas 3, 4, 7, dan 11 tanpa melihat pembahasan.

**Berikutnya, [Section 5](/learn/sql/subquery-cte): subquery dan CTE.** Di section ini kamu sudah beberapa kali "mengintip" teknik [Section 5](/learn/sql/subquery-cte): `EXISTS`, subquery di FROM untuk mencegah fan-out, dan `WHERE salary = (SELECT MAX(salary) ...)`. Di [Section 5](/learn/sql/subquery-cte) kamu akan mempelajarinya dengan benar: query di dalam query, `IN` dan `EXISTS` dengan subquery, correlated subquery, dan CTE (`WITH`) yang membuat query panjang terbaca seperti cerita berurutan. Kamu juga akan bertemu CTE rekursif untuk hierarki atasan-bawahan berlapis.

### Catatan sumber

Jenis JOIN yang didukung PostgreSQL (INNER, LEFT, RIGHT, FULL, CROSS, NATURAL, klausa ON dan USING), aturan bahwa JOIN berlangsung di langkah FROM sebelum WHERE, dan bahwa optimizer menentukan cara eksekusi tanpa pengguna menyebut urutan atau jalur akses merujuk pada dokumentasi PostgreSQL untuk SELECT (S10) dan makalah Selinger dkk. 1979 (S7), yang tercantum di daftar sumber halaman [Cheat Sheet](/learn/sql/cheatsheet). Penjelasan normalisasi dan anomali merujuk pada sumber S9 di daftar yang sama. Hasil contoh dihitung dari data tabel contoh. Fakta berikut berasal dari pengetahuan umum dan belum diverifikasi ulang ke manual masing-masing di sesi ini: tidak adanya FULL JOIN di MySQL, tidak adanya USING dan NATURAL JOIN di SQL Server, cara Prisma menerjemahkan `include` menjadi query, serta deskripsi algoritma nested loop, hash join, dan merge join. Cek manual database yang kamu pakai bila ragu. Penjelasan "Di balik layar" (Hash Join, Hash Left/Right Join, perubahan LEFT JOIN menjadi INNER JOIN saat syarat WHERE menolak NULL, Nested Loop untuk CROSS JOIN dan non-equi join, serta Hash Right Anti Join untuk NOT EXISTS) diverifikasi langsung di PostgreSQL 16. Gaya penulisan mengikuti *Pedoman Gaya Penulisan Kursus SQL*.
