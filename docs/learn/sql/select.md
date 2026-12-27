---
title: "Basics & SELECT"
description: "Apa itu database dan tabel, aturan menulis SQL, SELECT, alias, DISTINCT, ORDER BY, LIMIT."
---

Selamat datang di section pertama. Di sini kamu akan berkenalan dengan database dari akarnya, lalu menulis query pertamamu. Kami juga akan mengajakmu mengintip apa yang terjadi di dalam database setiap kali kamu menekan tombol **Run**. Bagian itu kami sebut **Di balik layar**.

Kamu tidak perlu latar belakang pemrograman. Lulusan matematika, ekonomi, sastra, atau jurusan apa pun bisa mengikuti materi ini dari awal. Kalau kamu lulusan Sistem Informasi, kamu akan menemukan banyak istilah yang dulu muncul di mata kuliah Basis Data. Bedanya, sekarang kita memakainya langsung untuk bekerja.

## Sebelum mulai

### Peta seri

Halaman ini adalah section 1 dari seri [Learn SQL](/learn/sql/). Daftar lengkapnya ada di halaman ringkasan seri.

### Cara belajar dengan halaman ini

Setiap konsep kami susun dengan alur yang sama:

1. **Kenapa penting**: masalah nyata yang ingin diselesaikan.
2. **Konsep**: penjelasan dengan kata sehari-hari.
3. **Bentuk penulisan**: syntax yang perlu kamu tulis.
4. **Contoh**: query beserta hasilnya.
5. 🔍 **Di balik layar**: apa yang dikerjakan database.
6. ⚠️ **Jebakan**: kesalahan yang paling sering terjadi.
7. 📌 **Wajib ingat**: ringkasan yang harus bisa kamu tulis dari kepala.

Setelah selesai satu bagian, tutup halaman ini, lalu tulis ulang contohnya dari ingatan. Cara ini memaksa otakmu mengingat, bukan sekadar mengenali. Hasilnya jauh lebih awet dibanding membaca berulang-ulang.

**Waktu yang dibutuhkan:** sekitar 90 menit membaca dan mencoba, ditambah 30 menit latihan.

**Database yang dipakai:** PostgreSQL, yang juga dipakai Supabase. Hampir semua isi section ini sama di MySQL dan SQL Server. Kalau ada perbedaan, kami tandai.

## Bab 1: Kenapa database ada

### 1.1 Masalah buku catatan

Bayangkan kamu mengelola toko dan mencatat setiap penjualan di buku tulis. Bulan pertama semuanya lancar. Setahun kemudian, bukumu sudah puluhan. Lalu atasanmu bertanya, "Berapa total penjualan bulan Maret di cabang Bandung?"

Kamu harus membuka halaman satu per satu, menjumlahkan dengan kalkulator, dan berharap tidak ada yang terlewat. Lambat, melelahkan, dan mudah salah.

**Database** lahir untuk menyelesaikan masalah itu. Database adalah tempat menyimpan data secara terstruktur, supaya data bisa disimpan, dicari, diubah, dan dihitung dengan cepat dan akurat. Bedanya dengan buku catatan, database punya aturan ketat tentang bentuk data, dan kamu bisa "bertanya" kepadanya dengan bahasa khusus.

### 1.2 DBMS: program yang mengurus database

Database tidak mengurus dirinya sendiri. Ada program yang menjaganya, menerima pertanyaanmu, dan mengambilkan jawaban. Program itu disebut **DBMS** (*Database Management System*). Kalau database adalah gudang, DBMS adalah petugas gudang.

| DBMS | Catatan |
| --- | --- |
| PostgreSQL | Gratis dan sangat lengkap. Dipakai Supabase |
| MySQL / MariaDB | Sangat populer untuk aplikasi web |
| SQL Server | Buatan Microsoft, banyak dipakai perusahaan besar |
| SQLite | Database kecil dalam satu file, sering dipakai aplikasi mobile |
| Oracle | Banyak dipakai bank dan korporasi besar |

Sehari-hari, orang sering menyebut DBMS-nya langsung sebagai "database". Kami juga akan melakukannya di seri ini.

### 1.3 Database relasional: data dalam bentuk tabel

Hampir semua database yang memakai SQL adalah **database relasional**. Idenya datang dari Edgar F. Codd, peneliti IBM, lewat makalahnya tahun 1970, *A Relational Model of Data for Large Shared Data Banks*.

Gagasannya sederhana, tapi mengubah dunia: simpan data dalam **tabel** berisi baris dan kolom, lalu biarkan orang mengambil data tanpa perlu tahu bagaimana data itu tersimpan secara fisik di komputer.

Kata "relasional" berasal dari istilah matematika *relation*. Dalam praktik, relation itu adalah tabel. Kalau kamu lulusan matematika, kamu mungkin mengenalnya sebagai himpunan tupel. Kalau kamu lulusan Sistem Informasi, kamu pernah menggambarnya sebagai kotak-kotak entitas di **ERD** (*Entity Relationship Diagram*). Semuanya membicarakan hal yang sama.

Tabel-tabel ini bisa saling terhubung, atau berelasi. Misalnya, tabel karyawan menyimpan nomor departemen, dan nomor itu merujuk ke tabel departemen.

**Analogi Excel.** Satu database mirip satu file Excel, dan setiap tabel mirip satu sheet. Bedanya:

- Setiap kolom punya **tipe data** tetap. Kolom gaji hanya boleh berisi angka, tidak bisa tiba-tiba berisi tulisan "belum tahu".
- Ada aturan yang mencegah data rusak. Misalnya, dua karyawan tidak boleh punya nomor ID yang sama.
- Data bisa mencapai jutaan baris dan tetap cepat dicari.
- Banyak orang dan aplikasi bisa memakainya bersamaan dengan aman.

## Bab 2: Istilah dasar

Istilah-istilah ini akan muncul di percakapan kerja, di dokumentasi, dan di pesan error. Kamu tidak perlu menghafal semuanya sekarang. Cukup kenali, nanti akan menempel sendiri karena terus dipakai.

| Istilah | Nama lain | Arti sederhana | Contoh |
| --- | --- | --- | --- |
| Tabel | relation | Kumpulan data tentang satu topik | Tabel `employees` |
| Baris | row, record, tuple | Satu data lengkap | Data satu karyawan bernama Andi |
| Kolom | column, field, attribute | Satu jenis informasi | Kolom `salary` |
| Nilai | value | Isi satu sel | Angka `6000` |
| Tipe data | data type | Jenis isi yang boleh di kolom | angka, teks, tanggal |
| Primary key (PK) | kunci utama | Kolom yang nilainya unik untuk mengenali satu baris | Kolom `id` |
| Foreign key (FK) | kunci tamu | Kolom yang merujuk ke primary key tabel lain | `employees.dept_id` merujuk `departments.id` |
| NULL | kosong | Nilai yang tidak diketahui atau tidak ada | Gaji yang belum diisi |
| Schema | skema | Wadah yang mengelompokkan tabel | Schema `public` di Supabase |
| Query | kueri | Pertanyaan atau perintah yang kamu kirim ke database | `SELECT name FROM employees;` |

### 2.1 Primary key: nomor KTP-nya sebuah baris

Pikirkan nomor KTP. Tidak ada dua orang dengan nomor yang sama, dan setiap orang pasti punya. Itulah **primary key**: nilainya **unik** dan **tidak boleh kosong**.

Nama tidak cocok menjadi primary key, karena bisa saja ada dua karyawan bernama Andi. Karena itu tabel biasanya punya kolom `id` khusus.

### 2.2 Foreign key: cara tabel saling menunjuk

Bayangkan kamu harus menulis nama departemen "Sales" di setiap baris karyawan. Selain boros, satu salah ketik ("Saels") membuat data berantakan.

Database relasional menyelesaikannya dengan cara lain. Tabel karyawan cukup menyimpan angka `dept_id = 1`, dan angka 1 itu dicari di tabel departemen. Kolom `dept_id` inilah yang disebut **foreign key**. Di mata kuliah Sistem Informasi, cara memecah data seperti ini disebut **normalisasi**.

Kamu akan memakai hubungan ini sepenuhnya di [Section 4](/learn/sql/join) (JOIN).

### 2.3 NULL: bukan nol, bukan kosong biasa

NULL berarti "tidak diketahui". Gaji NULL bukan berarti gajinya nol. Artinya, gajinya belum dicatat. Perbedaan ini terdengar sepele, tapi akan menjadi sumber banyak jebakan di seluruh seri. Simpan dulu kalimat ini: **NULL adalah ketidaktahuan, bukan angka.**

## Bab 3: Tipe data

Setiap kolom punya tipe data, yaitu jenis isi yang boleh disimpan di kolom itu. Kamu tidak perlu menghafal semua tipe. Cukup kenali kelompok besarnya.

| Kelompok | Tipe di PostgreSQL | Dipakai untuk | Catatan |
| --- | --- | --- | --- |
| Bilangan bulat | `INTEGER` / `INT`, `BIGINT`, `SMALLINT` | id, jumlah barang, umur | `BIGINT` untuk angka sangat besar |
| Desimal pasti | `NUMERIC(p, s)` / `DECIMAL` | uang, harga | `NUMERIC(10,2)` artinya total 10 digit, 2 di belakang koma |
| Desimal perkiraan | `REAL`, `DOUBLE PRECISION` / `FLOAT` | data ilmiah | Jangan untuk uang, bisa ada selisih pembulatan |
| Teks | `TEXT`, `VARCHAR(n)`, `CHAR(n)` | nama, alamat | `VARCHAR(100)` artinya maksimal 100 karakter |
| Tanggal | `DATE` | tanggal lahir, tanggal masuk | Ditulis `'2026-10-27'` |
| Tanggal dan jam | `TIMESTAMP`, `TIMESTAMPTZ` | waktu transaksi | `TIMESTAMPTZ` menyimpan zona waktu |
| Benar/salah | `BOOLEAN` | status aktif | `TRUE` / `FALSE` |
| JSON | `JSON`, `JSONB` | data fleksibel | Sering dipakai di Supabase |

🔍 **Di balik layar: kenapa uang tidak boleh FLOAT?**
Komputer menyimpan `FLOAT` dalam bentuk biner, dan banyak pecahan desimal tidak bisa disimpan persis dalam biner, mirip seperti 1/3 yang tidak pernah selesai ditulis dalam desimal (0,3333...). Akibatnya, 0,1 + 0,2 bisa menghasilkan 0,30000000000000004. Untuk data ilmiah selisih ini tidak berarti, tapi untuk saldo rekening jelas tidak boleh. `NUMERIC` menyimpan angka secara persis, digit demi digit, sehingga aman untuk uang.

📌 **Wajib ingat (Bab 3)**
- Angka bulat: `INT`. Uang: `NUMERIC(10,2)`. Teks: `TEXT` atau `VARCHAR(n)`. Tanggal: `DATE`. Waktu: `TIMESTAMP`.
- Teks dan tanggal ditulis dengan **petik tunggal**: `'Jakarta'`, `'2026-10-27'`.
- Jangan pakai `FLOAT` untuk uang.

## Bab 4: SQL dan perjalanan sebuah query

### 4.1 Apa itu SQL

**SQL** (*Structured Query Language*) adalah bahasa untuk berbicara dengan database relasional. Bahasa ini lahir di IBM pada pertengahan 1970-an. Donald Chamberlin dan Raymond Boyce awalnya menamainya **SEQUEL** (*Structured English Query Language*), lalu namanya berubah menjadi SQL. Itu sebabnya banyak orang mengucapkannya "sikuel", walau "es-kyu-el" juga benar.

Satu hal yang sering salah: SQL **bukan** singkatan dari *Standard Query Language*.

Chamberlin dan Boyce sengaja memakai kata bahasa Inggris sederhana seperti `SELECT`, `FROM`, dan `WHERE`, supaya orang yang bukan ahli komputer pun bisa memakainya. Karena itu, query SQL sering terbaca hampir seperti kalimat biasa:

```sql
SELECT name FROM employees;
-- "Pilih nama dari tabel karyawan."
```

### 4.2 Declarative: kamu menyebut apa, database memikirkan caranya

SQL disebut bahasa **declarative**. Artinya, kamu cukup menyebutkan **apa** yang kamu inginkan, bukan **bagaimana** cara mendapatkannya.

Bayangkan kamu memesan di restoran. Kamu bilang, "Satu nasi goreng pedas, tanpa telur." Kamu tidak menjelaskan cara menyalakan kompor atau urutan memasukkan bumbu. Koki yang menentukan caranya.

Bandingkan dengan bahasa pemrograman biasa, yang disebut *procedural*. Di sana kamu harus menulis langkah demi langkah: buka data, ulangi setiap baris, cek kondisinya, simpan hasilnya. Di SQL, semua itu cukup satu kalimat.

### 4.3 🔍 Di balik layar: apa yang terjadi saat kamu menekan Run

Inilah fondasi dari semua bagian "Di balik layar" di seri ini. Setiap kali kamu menjalankan query di PostgreSQL, query-mu melewati beberapa tahap. Kita ikuti perjalanannya dengan analogi restoran tadi.

| Tahap | Yang dikerjakan PostgreSQL | Analogi restoran |
| --- | --- | --- |
| 1. Koneksi | Aplikasimu (misalnya SQL Editor Supabase) membuka sambungan ke server database dan mengirim teks query | Kamu datang dan memanggil pelayan |
| 2. Parser | Memeriksa tata bahasa query. Kalau ada koma berlebih atau kata kunci salah tulis, query berhenti di sini dengan pesan *syntax error* | Pelayan memastikan pesananmu bisa dibaca |
| 3. Analyzer | Memeriksa apakah tabel dan kolom yang kamu sebut benar-benar ada. Kalau tidak, muncul error seperti *column does not exist* | Pelayan mengecek apakah menu itu ada di daftar |
| 4. Rewriter | Menerjemahkan hal-hal seperti view menjadi tabel aslinya | Pesanan paket diuraikan menjadi menu satuan |
| 5. Planner / optimizer | Menyusun beberapa kemungkinan cara mengambil data, memperkirakan biayanya, lalu memilih yang paling murah | Kepala koki memilih cara memasak tercepat |
| 6. Executor | Menjalankan rencana itu: membaca data, menghitung, mengurutkan, lalu mengirim hasil | Koki memasak, pelayan mengantar |

Bagian yang memilih cara tercepat itu disebut **query optimizer**. Ia memutuskan, misalnya, apakah perlu membaca seluruh tabel atau cukup memakai index. Kamu akan berkenalan langsung dengannya di [Section 9](/learn/sql/indexes-explain) lewat perintah `EXPLAIN`.

Ada dua pelajaran praktis dari tabel ini.

**Pertama, jenis error memberitahumu di mana query-mu gagal.** *Syntax error* artinya parser tidak bisa membaca tulisanmu, jadi cek koma, kurung, dan ejaan kata kunci. *Does not exist* artinya analyzer tidak menemukan nama tabel atau kolom, jadi cek ejaan nama dan huruf besar-kecilnya.

**Kedua, tempat data disimpan.** PostgreSQL menyimpan setiap tabel di disk dalam potongan-potongan kecil yang disebut **page**, masing-masing berukuran 8 KB secara bawaan. Setiap page berisi beberapa baris. Page yang sering dipakai disimpan sementara di memori supaya tidak perlu dibaca ulang dari disk. Ingat gambaran ini: tabel adalah tumpukan page, dan membaca tabel berarti membaca page-page itu.

### 4.4 Kelompok perintah SQL

Perintah SQL dikelompokkan berdasarkan fungsinya. Mengenal kelompoknya membantumu membaca dokumentasi dan mengikuti obrolan tim.

| Kelompok | Kepanjangan | Fungsi | Perintah | Dibahas di |
| --- | --- | --- | --- | --- |
| DQL | Data Query Language | Membaca data | `SELECT` | Section 1-7 |
| DML | Data Manipulation Language | Mengubah isi data | `INSERT`, `UPDATE`, `DELETE` | [Section 8](/learn/sql/modifying-data) |
| DDL | Data Definition Language | Mengubah struktur | `CREATE`, `ALTER`, `DROP`, `TRUNCATE` | [Section 8](/learn/sql/modifying-data) |
| DCL | Data Control Language | Mengatur hak akses | `GRANT`, `REVOKE` | [Section 8](/learn/sql/modifying-data) |
| TCL | Transaction Control Language | Mengatur transaksi | `BEGIN`, `COMMIT`, `ROLLBACK` | [Section 8](/learn/sql/modifying-data) |

Kabar baiknya: **sebagian besar pekerjaan membaca data hanya memakai `SELECT`**. Itu sebabnya Section 1 sampai 7 seluruhnya membahas cara membaca data.

📌 **Wajib ingat (Bab 4)**
- SQL = *Structured Query Language*, berasal dari SEQUEL (IBM, 1974).
- Model relasional dicetuskan E. F. Codd tahun 1970.
- Declarative: kamu menyebut *apa*, optimizer menentukan *caranya*.
- Perjalanan query: koneksi → parser → analyzer → rewriter → planner → executor.
- *Syntax error* = salah tulis. *Does not exist* = nama tabel/kolom tidak ditemukan.
- `SELECT` termasuk DQL; `INSERT/UPDATE/DELETE` = DML; `CREATE/ALTER/DROP` = DDL.

## Bab 5: Data latihan kita

Semua contoh di section ini memakai dua tabel berikut. Lihat isinya baik-baik, karena kamu akan membayangkan hasil query berdasarkan data ini.

### Tabel `employees` (karyawan)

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

Kami sengaja menaruh beberapa "keanehan" di data ini, karena keanehan seperti inilah yang paling sering kamu temui di data kerja sungguhan:

- **Eko** belum punya departemen (`dept_id` berisi NULL).
- **Fajar** belum punya data gaji (`salary` berisi NULL).
- **Ayu** dan **Dewi** punya gaji yang sama (7500). Ini akan penting saat kita mengurutkan.

### Tabel `departments` (departemen)

| id | dept_name |
| --- | --- |
| 1 | Sales |
| 2 | IT |
| 3 | HR |
| 4 | Finance |

Departemen Finance belum punya karyawan. Ini akan berguna di [Section 4](/learn/sql/join).

### Siapkan datanya di Supabase

Buka **SQL Editor** di Supabase, lalu jalankan script di bawah. Script ini membuat kedua tabel beserta isinya. Untuk sekarang, kamu tidak perlu memahami isinya; `CREATE TABLE` dan `INSERT` dibahas di [Section 8](/learn/sql/modifying-data). Kami sarankan menjalankannya di project latihan, bukan project yang dipakai aplikasi sungguhan.

```sql
CREATE TABLE departments (
  id INT PRIMARY KEY,
  dept_name TEXT NOT NULL
);

CREATE TABLE employees (
  id INT PRIMARY KEY,
  name TEXT NOT NULL,
  dept_id INT REFERENCES departments(id),
  salary NUMERIC(10,2),
  city TEXT,
  hired_at DATE
);

INSERT INTO departments (id, dept_name) VALUES
  (1, 'Sales'), (2, 'IT'), (3, 'HR'), (4, 'Finance');

INSERT INTO employees (id, name, dept_id, salary, city, hired_at) VALUES
  (1, 'Andi',  1,    6000, 'Jakarta',  '2022-03-01'),
  (2, 'Budi',  2,    9000, 'Bandung',  '2021-07-15'),
  (3, 'Ayu',   1,    7500, 'Jakarta',  '2023-01-10'),
  (4, 'Citra', 3,    5000, 'Surabaya', '2020-11-20'),
  (5, 'Agus',  2,    8500, 'Bandung',  '2022-09-05'),
  (6, 'Dewi',  1,    7500, 'Jakarta',  '2024-02-01'),
  (7, 'Eko',   NULL, 4500, 'Medan',    '2025-05-12'),
  (8, 'Fajar', 2,    NULL, 'Jakarta',  '2025-08-01');
```

Karena kolom `salary` bertipe `NUMERIC(10,2)`, PostgreSQL akan menampilkan gaji sebagai `6000.00`. Di halaman ini kami menulisnya tanpa `.00` supaya lebih mudah dibaca.

Kalau sudah selesai berlatih dan ingin menghapus tabelnya, jalankan `DROP TABLE employees; DROP TABLE departments;`. Urutannya penting: hapus `employees` dulu, karena tabel itu menunjuk ke `departments`.

## Bab 6: Tata bahasa SQL

Sebelum menulis query pertama, kenali dulu aturan tata bahasanya. Banyak error pemula bukan karena logikanya salah, tetapi karena aturan kecil ini terlewat. Ingat tahap parser di Bab 4: kesalahan di bab ini semuanya tertangkap di sana.

### 6.1 Huruf besar atau kecil sama saja untuk kata kunci

`SELECT`, `select`, dan `Select` dianggap sama oleh database. Meski begitu, banyak orang sepakat pada satu kebiasaan: **kata kunci ditulis huruf besar**, nama tabel dan kolom huruf kecil. Tujuannya supaya query mudah dibaca.

```sql
-- Ketiganya sama, tapi yang pertama paling mudah dibaca
SELECT name FROM employees;
select name from employees;
Select Name From Employees;
```

⚠️ **Jebakan di PostgreSQL.** PostgreSQL otomatis mengubah nama tabel dan kolom menjadi huruf kecil, **kecuali** nama itu ditulis dalam petik ganda. Kalau sebuah tabel dibuat dengan nama `"Employees"` (huruf E besar, dengan petik ganda), kamu wajib selalu menulisnya `"Employees"`. Ini sering membingungkan pengguna Supabase yang membuat tabel lewat dashboard dengan huruf besar. Kebiasaan aman: beri nama tabel dan kolom dengan huruf kecil dan garis bawah, misalnya `hired_at`, bukan `HiredAt`.

### 6.2 Petik tunggal untuk nilai, petik ganda untuk nama

Inilah aturan yang paling sering tertukar.

| Petik | Dipakai untuk | Contoh |
| --- | --- | --- |
| Petik tunggal `' '` | Nilai teks dan tanggal | `'Jakarta'`, `'2026-10-27'` |
| Petik ganda `" "` | Nama tabel/kolom yang tidak biasa (ada spasi atau huruf besar) | `"Nama Lengkap"` |
| Tanpa petik | Angka, NULL, TRUE/FALSE, nama tabel/kolom biasa | `6000`, `NULL`, `employees` |

```sql
-- Benar
SELECT name FROM employees WHERE city = 'Jakarta';

-- Salah di PostgreSQL: "Jakarta" dianggap nama kolom, bukan teks
SELECT name FROM employees WHERE city = "Jakarta";
-- ERROR: column "Jakarta" does not exist
```

Perhatikan pesan errornya: *does not exist*. Sekarang kamu tahu artinya. Analyzer mencari kolom bernama Jakarta dan tidak menemukannya.

MySQL lebih longgar dan kadang menerima petik ganda untuk teks. Jangan jadikan itu kebiasaan, karena di tempat kerja kamu bisa berpindah dari satu database ke database lain. **Petik tunggal untuk teks selalu benar di semua database.**

Bagaimana menulis teks yang mengandung petik tunggal, seperti nama `D'Angelo`? Gandakan petiknya: `'D''Angelo'`.

### 6.3 Titik koma menutup perintah

Setiap perintah SQL diakhiri titik koma `;`. Kalau kamu menjalankan satu query saja, banyak editor tetap menerimanya tanpa titik koma. Tapi kalau menjalankan beberapa query sekaligus, titik koma wajib sebagai pemisah. Biasakan selalu menulisnya.

### 6.4 Spasi dan baris baru bebas

SQL tidak peduli spasi atau baris baru. Dua query ini sama persis:

```sql
SELECT name, salary FROM employees ORDER BY salary DESC LIMIT 3;

SELECT   name,
         salary
FROM     employees
ORDER BY salary DESC
LIMIT    3;
```

Versi kedua jauh lebih mudah dibaca dan diperiksa. Kebiasaan yang baik: **setiap klausa di baris baru**. Rekan kerjamu juga akan lebih mudah memeriksa query yang rapi.

### 6.5 Komentar

Komentar adalah catatan yang diabaikan database. Gunanya untuk menjelaskan maksud query, atau "mematikan" sebagian query sementara saat mencari kesalahan.

```sql
-- Komentar satu baris

/* Komentar
   beberapa baris */

SELECT name,
       salary   -- gaji bulanan
FROM employees;
```

### 6.6 Tidak ada koma setelah kolom terakhir

```sql
-- Benar
SELECT name, salary, city
FROM employees;

-- Salah: ada koma setelah city
SELECT name, salary, city,
FROM employees;
-- ERROR: syntax error at or near "FROM"
```

Kesalahan ini sangat sering terjadi saat kamu menghapus kolom terakhir dan lupa menghapus komanya. Pesan *syntax error* menandakan parser yang menolak. Kalau kamu melihat *at or near "FROM"*, hal pertama yang perlu dicek adalah koma sebelum `FROM`.

📌 **Wajib ingat (Bab 6)**
- Kata kunci huruf besar (kebiasaan), nama tabel/kolom huruf kecil.
- **Teks dan tanggal: petik tunggal** `'...'`. Petik ganda hanya untuk nama.
- Akhiri dengan `;`.
- Komentar: `--` satu baris, `/* */` beberapa baris.
- Tidak ada koma setelah kolom terakhir sebelum `FROM`.

## Bab 7: SELECT, perintah paling penting di SQL

Sekarang kita mulai menulis query. Semua yang ada di bab ini dibangun dari satu kalimat dasar: `SELECT ... FROM ...`.

### 7.1 SELECT ... FROM: mengambil kolom dari tabel

**Kenapa penting.** Hampir setiap pertanyaan ke database dimulai dengan "tampilkan sesuatu dari suatu tabel". Ini kalimat pertama yang harus lancar keluar dari tanganmu.

**Konsep.** `SELECT` artinya "pilih" atau "tampilkan". `FROM` artinya "dari tabel mana". Bayangkan tabel `employees` sebagai lembar Excel lengkap. `SELECT` memilih kolom mana yang ingin kamu lihat, seperti menyembunyikan kolom yang tidak dibutuhkan. Semua baris tetap tampil; cara memilih baris akan kamu pelajari di [Section 2](/learn/sql/where).

**Bentuk penulisan:**

```sql
SELECT kolom1, kolom2, kolom3
FROM nama_tabel;
```

**Contoh 1: satu kolom**

```sql
SELECT name
FROM employees;
```

| name |
| --- |
| Andi |
| Budi |
| Ayu |
| Citra |
| Agus |
| Dewi |
| Eko |
| Fajar |

**Contoh 2: beberapa kolom**

```sql
SELECT name, city, salary
FROM employees;
```

| name | city | salary |
| --- | --- | --- |
| Andi | Jakarta | 6000 |
| Budi | Bandung | 9000 |
| Ayu | Jakarta | 7500 |
| Citra | Surabaya | 5000 |
| Agus | Bandung | 8500 |
| Dewi | Jakarta | 7500 |
| Eko | Medan | 4500 |
| Fajar | Jakarta | NULL |

Perhatikan urutan kolomnya. Di tabel asli, `salary` ada sebelum `city`. Karena kita menulis `city` lebih dulu, hasilnya pun mengikuti. **Urutan kolom di hasil selalu mengikuti urutan yang kamu tulis.**

🔍 **Di balik layar: membaca tabel dari awal sampai akhir**
Query ini tidak punya syarat apa pun, jadi planner memilih cara paling sederhana: **Sequential Scan**. Executor membuka page pertama tabel `employees`, membaca setiap baris di dalamnya, mengambil kolom yang kamu minta, lalu pindah ke page berikutnya sampai habis. Mengambil sebagian kolom dari setiap baris ini disebut **proyeksi**, istilah yang mungkin kamu kenal dari aljabar relasional di kuliah Basis Data.

Baris dikirim sesuai urutan executor menemukannya di page. Urutan itu bisa berubah. Saat sebuah baris diubah, PostgreSQL tidak menimpa baris lama di tempatnya, melainkan menulis versi baru, sering kali di page lain. Akibatnya, urutan baris bisa bergeser setelah data diubah.

⚠️ **Jebakan: urutan baris tidak dijamin.** Hasil di atas tampak urut sesuai id, tapi itu kebetulan. Kamu baru saja melihat alasannya di kotak Di balik layar. Kalau urutan penting, **selalu** tulis `ORDER BY` (Bab 7.6).

### 7.2 SELECT *: mengambil semua kolom

**Konsep.** Tanda bintang `*` berarti "semua kolom". Praktis untuk melihat isi tabel dengan cepat.

```sql
SELECT *
FROM employees;
```

Hasilnya seluruh tabel `employees` seperti di Bab 5.

**Kapan boleh dan tidak boleh memakai `SELECT *`:**

| Situasi | Pakai `*`? | Alasan |
| --- | --- | --- |
| Melihat isi tabel yang belum kamu kenal | Boleh | Cepat mengenal strukturnya |
| Mengecek beberapa baris saat mencari kesalahan | Boleh, dengan `LIMIT` | `SELECT * FROM employees LIMIT 5;` |
| Laporan yang meminta kolom tertentu | **Tidak** | Penerima laporan hanya butuh kolom itu |
| Query di aplikasi atau laporan | **Tidak** | Membaca data berlebih, lebih lambat, dan rusak bila struktur tabel berubah |

🔍 **Di balik layar: kenapa `*` lebih mahal**
Setiap kolom tambahan berarti lebih banyak data yang dikirim dari server ke aplikasimu lewat jaringan. Di PostgreSQL, nilai yang sangat besar (teks panjang atau JSON besar) bahkan disimpan terpisah dari baris utamanya, lewat mekanisme bernama TOAST. Kalau kamu tidak memintanya, PostgreSQL tidak perlu mengambilnya. `SELECT *` memaksanya mengambil semuanya.

⚠️ **Jebakan: kolom berlebih.** Kalau permintaannya "tampilkan nama dan kota", jawablah dengan `SELECT name, city`, bukan `SELECT *`. Kolom tambahan membuat laporan sulit dibaca, dan bisa ikut menyebarkan data yang tidak seharusnya dilihat penerima, seperti gaji.

📌 **Wajib ingat (7.1-7.2)**
```sql
SELECT kolom1, kolom2
FROM tabel;
```
- `*` = semua kolom. Pakai untuk melihat-lihat, hindari di laporan dan aplikasi.
- Urutan kolom hasil = urutan yang kamu tulis.
- Urutan baris **tidak dijamin** tanpa `ORDER BY`.

### 7.3 Menghitung di dalam SELECT

**Kenapa penting.** Data mentah jarang langsung siap dipakai. Atasanmu mungkin bertanya gaji tahunan, padahal yang tersimpan gaji bulanan.

**Konsep.** `SELECT` tidak hanya menampilkan kolom apa adanya. Kamu bisa menghitung, menggabungkan teks, atau menampilkan nilai tetap. Hasilnya muncul sebagai kolom baru, tetapi **tidak mengubah data asli** di tabel. Mirip rumus di Excel yang menampilkan hasil tanpa mengubah sel sumbernya.

| Operator | Arti | Contoh | Hasil untuk Andi |
| --- | --- | --- | --- |
| `+` | tambah | `salary + 500` | 6500 |
| `-` | kurang | `salary - 1000` | 5000 |
| `*` | kali | `salary * 12` | 72000 |
| `/` | bagi | `salary / 2` | 3000 |
| `%` | sisa bagi | `id % 2` | 1 (ganjil) |

**Contoh: gaji tahunan**

```sql
SELECT name, salary, salary * 12
FROM employees;
```

| name | salary | ?column? |
| --- | --- | --- |
| Andi | 6000 | 72000 |
| Budi | 9000 | 108000 |
| … | … | … |
| Eko | 4500 | 54000 |
| Fajar | NULL | NULL |

Ada dua hal yang perlu kamu perhatikan di hasil ini.

**Pertama, nama kolomnya aneh.** PostgreSQL menamai kolom hasil perhitungan `?column?`, karena kamu belum memberinya nama. Kita akan memperbaikinya dengan alias di Bab 7.4.

**Kedua, gaji tahunan Fajar NULL.** Ini aturan emas pertama tentang NULL: **perhitungan apa pun yang melibatkan NULL hasilnya NULL.** Ingat Bab 2.3: NULL adalah ketidaktahuan. "Tidak diketahui dikali 12" tetap tidak diketahui. Cara menanganinya dibahas di [Section 2](/learn/sql/where) dan 6. Sebagai bocoran:

```sql
SELECT name, COALESCE(salary, 0) * 12
FROM employees;
-- COALESCE mengganti NULL dengan 0 sebelum dikalikan, jadi Fajar menjadi 0
```

🔍 **Di balik layar: dihitung per baris, tidak disimpan**
Executor menghitung `salary * 12` untuk setiap baris tepat saat baris itu dibaca, lalu langsung mengirimkannya. Hasil perhitungan tidak pernah ditulis ke disk. Karena itu, menghitung di SELECT aman: data asli di tabel tetap utuh.

⚠️ **Jebakan: pembagian bilangan bulat.** Di PostgreSQL dan SQL Server, membagi dua bilangan bulat menghasilkan bilangan bulat; sisanya dibuang.

```sql
SELECT 7 / 2;           -- 3, bukan 3.5
SELECT 7.0 / 2;         -- 3.5
SELECT 7 / 2.0;         -- 3.5
SELECT 7::numeric / 2;  -- 3.5 (mengubah tipe di PostgreSQL)
```

Alasannya ada di tahap analyzer: PostgreSQL memilih operator pembagian berdasarkan tipe kedua angka. Integer dibagi integer memakai operator yang hasilnya integer. Jebakan ini sering muncul saat menghitung persentase, misalnya `jumlah_lulus / jumlah_total * 100` yang tiba-tiba hasilnya 0. MySQL berbeda: di sana `7 / 2` menghasilkan `3.5`. Supaya aman di semua database, kalikan salah satunya dengan `1.0`: `jumlah_lulus * 1.0 / jumlah_total`. Di data kita, kolom `salary` bertipe `NUMERIC`, jadi `salary / 2` aman.

**Menggabungkan teks.** Di PostgreSQL, penggabung teks adalah `||` (dua garis tegak).

```sql
SELECT name || ' tinggal di ' || city
FROM employees;
```

| ?column? |
| --- |
| Andi tinggal di Jakarta |
| Budi tinggal di Bandung |
| … |

Fungsi `CONCAT` juga tersedia dan bekerja di PostgreSQL, MySQL, dan SQL Server:

```sql
SELECT CONCAT(name, ' tinggal di ', city)
FROM employees;
```

Bedanya terasa saat ada NULL. Di PostgreSQL, `||` dengan NULL menghasilkan NULL, sedangkan `CONCAT` mengabaikan NULL dan tetap menggabungkan sisanya.

**Nilai tetap.** Kamu juga bisa menampilkan nilai yang sama di setiap baris, misalnya untuk memberi label.

```sql
SELECT name, 'Karyawan' AS status, 2026 AS tahun
FROM employees;
```

**SELECT sebagai kalkulator.** Di PostgreSQL dan MySQL, kamu bisa memakai `SELECT` tanpa `FROM`. Berguna untuk mencoba fungsi atau perhitungan dengan cepat.

```sql
SELECT 7.0 / 2;          -- 3.5
SELECT NOW();            -- waktu sekarang
SELECT UPPER('sql');     -- SQL
```

Di Oracle, kamu perlu menulis `FROM dual`.

📌 **Wajib ingat (7.3)**
- Operator: `+ - * / %`. Gabung teks di PostgreSQL: `||` atau `CONCAT()`.
- **Apa pun dihitung dengan NULL hasilnya NULL.** Ganti dulu dengan `COALESCE(kolom, 0)`.
- **`7 / 2 = 3`** di PostgreSQL dan SQL Server. Pakai `7.0 / 2` atau `* 1.0`.
- Perhitungan di SELECT **tidak mengubah data asli**.

### 7.4 Alias: memberi nama baru

**Kenapa penting.** Nama kolom `?column?` jelas tidak layak muncul di laporan. Nama kolom asli juga sering terlalu teknis untuk dibaca atasanmu.

**Konsep.** Alias adalah nama sementara untuk kolom atau tabel. Nama ini hanya berlaku di query itu dan tidak mengubah apa pun di database. Ada dua jenis.

**1. Alias kolom** mengganti nama kolom di hasil.

```sql
SELECT name        AS nama,
       salary      AS gaji_bulanan,
       salary * 12 AS gaji_tahunan
FROM employees;
```

| nama | gaji_bulanan | gaji_tahunan |
| --- | --- | --- |
| Andi | 6000 | 72000 |
| Budi | 9000 | 108000 |
| … | … | … |

Aturannya:

- Kata `AS` boleh dihilangkan (`salary gaji_bulanan`), tapi kami sarankan tetap ditulis supaya jelas dan tidak dikira salah ketik.
- Alias tanpa spasi tidak perlu petik: `AS gaji_tahunan`.
- Alias dengan spasi atau huruf besar wajib memakai petik **ganda**: `AS "Gaji Tahunan"`. Ingat Bab 6.2: petik ganda untuk nama, petik tunggal untuk nilai.
- Alias kolom **bisa dipakai di `ORDER BY`**, tetapi **tidak bisa dipakai di `WHERE`** pada query yang sama. Alasannya ada di Bab 8.

**2. Alias tabel** memberi nama pendek untuk tabel. Gunanya belum terasa sekarang, tapi akan **wajib** di [Section 4](/learn/sql/join), saat kamu menggabungkan beberapa tabel yang sama-sama punya kolom bernama `id`.

```sql
SELECT e.name, e.salary
FROM employees e;
```

`e.name` dibaca "kolom `name` milik tabel `e`". Biasakan pola ini dari sekarang. Alias tabel lebih umum ditulis tanpa `AS`, dan bentuk ini aman di semua database (Oracle bahkan menolak `AS` untuk alias tabel).

🔍 **Di balik layar: alias hanyalah label di hasil**
Alias kolom tidak disimpan di mana pun. Executor hanya menempelkan nama itu pada kolom hasil sebelum dikirim ke aplikasimu. Itu sebabnya alias "lahir" di tahap SELECT, dan bagian query yang dijalankan sebelum SELECT belum mengenalnya.

📌 **Wajib ingat (7.4)**
```sql
SELECT salary * 12 AS gaji_tahunan   -- alias kolom
FROM employees e;                     -- alias tabel
```
- Alias dengan spasi: petik **ganda**, `AS "Gaji Tahunan"`.
- Alias kolom: **boleh di ORDER BY, tidak boleh di WHERE**.

### 7.5 DISTINCT: membuang baris kembar

**Kenapa penting.** Kadang kamu hanya ingin tahu nilai apa saja yang ada, tanpa pengulangan. Misalnya, "karyawan kita tersebar di kota mana saja?" Tanpa bantuan, Jakarta akan muncul empat kali.

**Konsep.** `DISTINCT` membuang baris yang kembar dari hasil.

```sql
-- Tanpa DISTINCT: 8 baris, Jakarta muncul 4 kali
SELECT city
FROM employees;

-- Dengan DISTINCT
SELECT DISTINCT city
FROM employees;
```

| city |
| --- |
| Jakarta |
| Bandung |
| Surabaya |
| Medan |

Urutannya bisa berbeda di komputermu, karena tidak ada `ORDER BY`.

**DISTINCT pada beberapa kolom.** Bagian ini sering disalahpahami. `DISTINCT` tidak bekerja pada satu kolom saja. Ia bekerja pada **kombinasi semua kolom** yang kamu pilih. Sebuah baris dibuang hanya kalau **semua** kolomnya sama persis dengan baris lain.

```sql
SELECT DISTINCT dept_id, city
FROM employees;
```

| dept_id | city |
| --- | --- |
| 1 | Jakarta |
| 2 | Bandung |
| 3 | Surabaya |
| NULL | Medan |
| 2 | Jakarta |

Jakarta muncul dua kali karena kombinasinya berbeda: `(1, Jakarta)` milik Andi, Ayu, dan Dewi, sedangkan `(2, Jakarta)` milik Fajar.

**DISTINCT dan NULL.** Untuk urusan DISTINCT, semua NULL dianggap sama, jadi NULL hanya muncul sekali.

```sql
SELECT DISTINCT dept_id
FROM employees;
-- 1, 2, 3, NULL  (4 baris)
```

**Menghitung jumlah nilai unik.** Pola ini sangat sering dipakai dan dibahas lengkap di [Section 3](/learn/sql/group-by):

```sql
SELECT COUNT(DISTINCT city)
FROM employees;
-- 4
```

🔍 **Di balik layar: bagaimana database menemukan yang kembar**
PostgreSQL punya dua cara. Cara pertama, ia **mengurutkan** semua baris dulu, sehingga baris kembar berdampingan, lalu membuang yang sama dengan baris sebelumnya. Cara kedua, ia memasukkan setiap baris ke **tabel hash**, semacam daftar cepat yang langsung tahu apakah sebuah nilai sudah pernah muncul. Planner memilih cara yang diperkirakan lebih murah. Apa pun caranya, DISTINCT memaksa database memeriksa seluruh hasil, jadi jangan menambahkannya tanpa alasan.

⚠️ **Jebakan: tanda kurung tidak membuat DISTINCT berlaku ke satu kolom.** Menulis `SELECT DISTINCT(city), name` dengan harapan hanya `city` yang unik adalah kesalahan umum. Tanda kurung di situ tidak berpengaruh. DISTINCT tetap berlaku untuk kombinasi `city` dan `name`, sehingga semua 8 baris muncul. DISTINCT selalu ditulis tepat setelah `SELECT` dan berlaku untuk semua kolom.

**Bonus khusus PostgreSQL: DISTINCT ON.** PostgreSQL punya versi khusus untuk mengambil satu baris pertama dari setiap kelompok. Contohnya, gaji tertinggi di tiap kota:

```sql
SELECT DISTINCT ON (city) city, name, salary
FROM employees
ORDER BY city, salary DESC NULLS LAST;
```

Fitur ini hanya ada di PostgreSQL. Untuk database lain, pola yang lebih umum memakai window function ([Section 7](/learn/sql/window-functions)). Cukup kenali dulu.

📌 **Wajib ingat (7.5)**
```sql
SELECT DISTINCT kolom1, kolom2 FROM tabel;
SELECT COUNT(DISTINCT kolom) FROM tabel;
```
- DISTINCT berlaku untuk **kombinasi semua kolom** yang dipilih.
- Semua NULL dianggap satu nilai oleh DISTINCT.

### 7.6 ORDER BY: mengurutkan hasil

**Kenapa penting.** Kamu sudah melihat dua kali bahwa database tidak menjamin urutan baris. `ORDER BY` adalah satu-satunya cara memastikannya. Hampir semua permintaan yang memakai kata "tertinggi", "terendah", "terbaru", "terlama", atau "urutkan" membutuhkan `ORDER BY`.

**Bentuk penulisan:**

```sql
SELECT kolom
FROM tabel
ORDER BY kolom1 [ASC | DESC], kolom2 [ASC | DESC];
```

- `ASC` (*ascending*) artinya naik: kecil ke besar, A ke Z, tanggal lama ke baru. **Ini bawaan** kalau tidak ditulis.
- `DESC` (*descending*) artinya turun: besar ke kecil, Z ke A, tanggal baru ke lama.

**Contoh 1: gaji terkecil ke terbesar**

```sql
SELECT name, salary
FROM employees
ORDER BY salary;      -- sama dengan ORDER BY salary ASC
```

| name | salary |
| --- | --- |
| Eko | 4500 |
| Citra | 5000 |
| Andi | 6000 |
| Ayu | 7500 |
| Dewi | 7500 |
| Agus | 8500 |
| Budi | 9000 |
| Fajar | NULL |

**Contoh 2: karyawan terbaru lebih dulu**

```sql
SELECT name, hired_at
FROM employees
ORDER BY hired_at DESC;
```

| name | hired_at |
| --- | --- |
| Fajar | 2025-08-01 |
| Eko | 2025-05-12 |
| Dewi | 2024-02-01 |
| Ayu | 2023-01-10 |
| Agus | 2022-09-05 |
| Andi | 2022-03-01 |
| Budi | 2021-07-15 |
| Citra | 2020-11-20 |

**Mengurutkan beberapa kolom.** Kolom kedua hanya dipakai sebagai penentu ketika nilai kolom pertama sama. Bayangkan daftar absen sekolah: diurutkan per kelas dulu, lalu di dalam setiap kelas diurutkan berdasarkan nama.

```sql
SELECT city, name, salary
FROM employees
ORDER BY city ASC, salary DESC NULLS LAST, name ASC;
```

| city | name | salary |
| --- | --- | --- |
| Bandung | Budi | 9000 |
| Bandung | Agus | 8500 |
| Jakarta | Ayu | 7500 |
| Jakarta | Dewi | 7500 |
| Jakarta | Andi | 6000 |
| Jakarta | Fajar | NULL |
| Medan | Eko | 4500 |
| Surabaya | Citra | 5000 |

Cara membacanya: urutkan kota dari A ke Z. Di dalam kota yang sama, urutkan gaji dari besar ke kecil, dengan NULL di akhir. Kalau gajinya juga sama, seperti Ayu dan Dewi, urutkan nama dari A ke Z.

🔍 **Di balik layar: mengurutkan butuh ruang kerja**
Untuk mengurutkan, executor harus mengumpulkan **semua** baris dulu, baru menyusunnya. Ia tidak bisa mengirim baris pertama sebelum tahu baris mana yang paling kecil. PostgreSQL mengurutkan di memori selama datanya muat dalam batas yang disebut `work_mem`. Kalau datanya terlalu besar, ia memecahnya dan menulis potongan sementara ke disk, lalu menggabungkannya. Cara kedua jauh lebih lambat. Di [Section 9](/learn/sql/indexes-explain) kamu akan belajar bahwa index bisa membuat langkah ini tidak perlu, karena index sudah menyimpan data dalam keadaan urut.

⚠️ **Jebakan 1: ASC/DESC berlaku per kolom.** `ORDER BY city, salary DESC` artinya `city` naik (bawaan) dan hanya `salary` yang turun. Banyak pemula mengira `DESC` di akhir berlaku untuk semua kolom.

⚠️ **Jebakan 2: nilai kembar butuh penentu terakhir.** Ayu dan Dewi sama-sama bergaji 7500. Kalau kamu hanya menulis `ORDER BY salary DESC`, urutan keduanya tidak dijamin dan bisa bertukar setiap kali query dijalankan. Supaya hasilnya selalu konsisten, tambahkan kolom unik sebagai penentu terakhir (*tie-breaker*), misalnya `name` atau `id`. Ini penting saat kamu memakai `LIMIT` dan membuat halaman.

⚠️ **Jebakan 3: posisi NULL berbeda di tiap database.**

| Database | `ORDER BY ... ASC` | `ORDER BY ... DESC` |
| --- | --- | --- |
| PostgreSQL, Oracle | NULL di **akhir** | NULL di **awal** |
| MySQL, SQL Server, SQLite | NULL di **awal** | NULL di **akhir** |

PostgreSQL memperlakukan NULL seolah lebih besar dari nilai apa pun. Akibatnya, `ORDER BY salary DESC` menaruh Fajar (gaji NULL) di **baris pertama**, di atas Budi. Kalau permintaannya "karyawan dengan gaji tertinggi" dan kamu memakai `LIMIT 1`, jawabanmu adalah Fajar yang gajinya kosong. Salah.

Di PostgreSQL, tulis posisinya secara jelas:

```sql
ORDER BY salary DESC NULLS LAST    -- NULL di akhir
ORDER BY salary ASC  NULLS FIRST   -- NULL di awal
```

`NULLS FIRST` dan `NULLS LAST` bekerja di PostgreSQL dan Oracle, tetapi **tidak** di MySQL dan SQL Server. Di sana, cara paling aman adalah membuang NULL dengan `WHERE salary IS NOT NULL` ([Section 2](/learn/sql/where)).

**Mengurutkan dengan alias, ekspresi, dan nomor kolom.**

```sql
-- Dengan alias (boleh, karena ORDER BY berjalan setelah SELECT)
SELECT name, salary * 12 AS gaji_tahunan
FROM employees
ORDER BY gaji_tahunan DESC NULLS LAST;

-- Dengan ekspresi langsung
SELECT name, salary
FROM employees
ORDER BY salary * 12 DESC NULLS LAST;

-- Dengan nomor urut kolom di SELECT (2 = kolom kedua)
SELECT name, salary
FROM employees
ORDER BY 2 DESC NULLS LAST;
```

Cara ketiga sah, tapi berbahaya. Kalau kamu menambah kolom di SELECT, nomornya bergeser tanpa peringatan. Pakai nama kolom atau alias.

**Mengurutkan dengan kolom yang tidak ditampilkan.** Ini boleh:

```sql
SELECT name
FROM employees
ORDER BY salary DESC NULLS LAST;
-- Hanya menampilkan nama, tapi urut berdasarkan gaji
```

Kecuali kalau kamu memakai DISTINCT. Query berikut error di PostgreSQL:

```sql
SELECT DISTINCT city
FROM employees
ORDER BY salary;
-- ERROR: for SELECT DISTINCT, ORDER BY expressions must appear in select list
```

Coba pikirkan dari sisi database. Setelah DISTINCT, Jakarta tinggal satu baris, padahal ada empat gaji yang berbeda di Jakarta. Gaji mana yang harus dipakai untuk mengurutkan? Database tidak bisa memutuskan, jadi ia menolak.

📌 **Wajib ingat (7.6)**
```sql
ORDER BY kolom1 ASC, kolom2 DESC
```
- **ASC bawaan** (kecil ke besar). DESC = besar ke kecil.
- ASC/DESC berlaku **per kolom**.
- **PostgreSQL: NULL di awal saat DESC.** Tambahkan `NULLS LAST` untuk permintaan "tertinggi".
- Tambahkan **tie-breaker** (nama atau id) supaya urutan konsisten.
- Tanpa ORDER BY, urutan baris **tidak dijamin**.

### 7.7 LIMIT dan OFFSET: membatasi jumlah baris

**Kenapa penting.** "Tiga karyawan dengan gaji tertinggi", "sepuluh transaksi terakhir", atau "halaman kedua dari daftar pelanggan". Semua pertanyaan itu meminta sebagian baris, bukan seluruhnya.

**Konsep.** `LIMIT n` mengambil `n` baris pertama dari hasil. `OFFSET m` melewati `m` baris pertama. Keduanya hampir selalu dipakai bersama `ORDER BY`, karena "tiga baris pertama" hanya bermakna kalau urutannya jelas.

**Contoh 1: tiga gaji tertinggi**

```sql
SELECT name, salary
FROM employees
ORDER BY salary DESC NULLS LAST, name
LIMIT 3;
```

| name | salary |
| --- | --- |
| Budi | 9000 |
| Agus | 8500 |
| Ayu | 7500 |

Sekarang lihat apa yang terjadi **tanpa** `NULLS LAST` di PostgreSQL:

```sql
SELECT name, salary
FROM employees
ORDER BY salary DESC
LIMIT 3;
-- Fajar (NULL), Budi (9000), Agus (8500)   <- salah untuk permintaan "gaji tertinggi"
```

Perhatikan juga: Dewi bergaji 7500, sama dengan Ayu, tetapi tidak ikut masuk. `LIMIT` memotong secara kaku tanpa peduli nilai kembar. Kalau permintaannya "semua karyawan dengan tiga gaji tertinggi, termasuk yang kembar", kamu butuh `DENSE_RANK` ([Section 7](/learn/sql/window-functions)). Di sinilah membaca permintaan dengan teliti sangat penting.

**Contoh 2: membagi data per halaman.** Aplikasi sering menampilkan data per halaman, misalnya tiga baris per halaman. Rumusnya:

> `OFFSET = (nomor_halaman - 1) × jumlah_per_halaman`

```sql
-- Halaman 1
SELECT id, name FROM employees ORDER BY id LIMIT 3 OFFSET 0;   -- id 1, 2, 3
-- Halaman 2
SELECT id, name FROM employees ORDER BY id LIMIT 3 OFFSET 3;   -- id 4, 5, 6
-- Halaman 3
SELECT id, name FROM employees ORDER BY id LIMIT 3 OFFSET 6;   -- id 7, 8
```

Halaman 3 hanya berisi dua baris karena datanya habis. Itu normal, bukan error.

**Contoh 3: gaji tertinggi kedua.** Permintaan ini sering muncul di pekerjaan. Dengan bekal Section 1, caranya:

```sql
SELECT DISTINCT salary
FROM employees
WHERE salary IS NOT NULL
ORDER BY salary DESC
LIMIT 1 OFFSET 1;
-- 8500
```

`DISTINCT` mencegah gaji kembar dihitung dua kali, dan `WHERE salary IS NOT NULL` membuang NULL (kamu akan mempelajarinya di [Section 2](/learn/sql/where)). Cara lain dengan subquery dan window function menyusul di [Section 5](/learn/sql/subquery-cte) dan 7.

🔍 **Di balik layar: LIMIT bisa menghemat kerja, OFFSET tidak**
Saat melihat `ORDER BY ... LIMIT 3`, PostgreSQL cukup cerdas untuk tidak mengurutkan semua baris secara penuh. Ia hanya menyimpan tiga baris terbaik sambil membaca data, dan membuang sisanya. Teknik ini disebut *top-N heapsort*, dan namanya akan kamu lihat di [Section 9](/learn/sql/indexes-explain).

`OFFSET` tidak seberuntung itu. Untuk melewati 10.000 baris, database tetap harus membaca dan mengurutkan 10.000 baris itu, lalu membuangnya. Karena itu, halaman ke-1.000 dari sebuah daftar jauh lebih lambat daripada halaman pertama. Untuk data yang sangat besar ada cara lain bernama *keyset pagination*, yang dibahas di Kamus Besar dan [Section 9](/learn/sql/indexes-explain).

**Penulisan di database lain.** Ini penting kalau kamu bekerja dengan lebih dari satu jenis database.

| Database | Ambil 3 baris pertama | Lewati 3, ambil 3 |
| --- | --- | --- |
| PostgreSQL, MySQL, SQLite | `LIMIT 3` | `LIMIT 3 OFFSET 3` |
| SQL Server | `SELECT TOP 3 ...` | `ORDER BY ... OFFSET 3 ROWS FETCH NEXT 3 ROWS ONLY` |
| Standar SQL (PostgreSQL, Oracle 12c+) | `FETCH FIRST 3 ROWS ONLY` | `OFFSET 3 ROWS FETCH NEXT 3 ROWS ONLY` |

```sql
-- SQL Server
SELECT TOP 3 name, salary
FROM employees
ORDER BY salary DESC;

-- Standar SQL, juga diterima PostgreSQL
SELECT name, salary
FROM employees
ORDER BY salary DESC NULLS LAST
FETCH FIRST 3 ROWS ONLY;
```

SQL Server mendukung `FETCH NEXT`, tapi hanya bersama `OFFSET` dan `ORDER BY`. MySQL punya bentuk singkat `LIMIT 3, 3` yang artinya "lewati 3, ambil 3". Urutannya terbalik dari `LIMIT 3 OFFSET 3`, jadi mudah tertukar. Kami sarankan memakai `LIMIT ... OFFSET ...` supaya jelas.

📌 **Wajib ingat (7.7)**
```sql
ORDER BY kolom DESC NULLS LAST
LIMIT 3 OFFSET 0;
```
- LIMIT **selalu bersama ORDER BY**.
- Halaman: `OFFSET = (halaman - 1) × per_halaman`.
- SQL Server: `SELECT TOP n`. Standar: `FETCH FIRST n ROWS ONLY`.
- LIMIT memotong kaku; nilai kembar bisa terpotong.
- OFFSET besar itu lambat, karena baris yang dilewati tetap dibaca.

## Bab 8: Urutan menulis berbeda dengan urutan kerja

Konsep inilah yang membedakan orang yang menghafal syntax dengan orang yang benar-benar paham SQL. Query **ditulis** dalam satu urutan, tetapi **dikerjakan** database dalam urutan lain.

Untuk klausa yang sudah kamu pelajari:

| Urutan menulis | Urutan kerja | Yang terjadi |
| --- | --- | --- |
| 1. `SELECT` | 1. `FROM` | Database mengambil tabel |
| 2. `DISTINCT` | 2. `SELECT` | Menghitung kolom, ekspresi, dan alias |
| 3. `FROM` | 3. `DISTINCT` | Membuang baris kembar |
| 4. `ORDER BY` | 4. `ORDER BY` | Mengurutkan |
| 5. `LIMIT` | 5. `LIMIT` / `OFFSET` | Memotong hasil |

Bayangkan seperti memasak. Kamu mengambil bahan dulu (`FROM`), lalu memotong dan mengolahnya (`SELECT`), membuang yang dobel (`DISTINCT`), menata di piring (`ORDER BY`), lalu menyajikan beberapa porsi saja (`LIMIT`).

Dari urutan ini muncul dua aturan yang sudah kamu temui:

1. **Alias boleh dipakai di ORDER BY**, karena ORDER BY dikerjakan setelah SELECT, saat alias sudah "lahir".
2. **LIMIT dikerjakan paling akhir**, setelah pengurutan. Karena itu `ORDER BY ... LIMIT 3` benar-benar memberi tiga teratas, bukan tiga baris acak yang kemudian diurutkan.

Di [Section 2](/learn/sql/where) dan 3, tabel ini akan bertambah dengan `WHERE`, `GROUP BY`, dan `HAVING`. Urutan lengkapnya nanti:

> **FROM → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT**

Kamu belum perlu memahami semuanya sekarang. Cukup ingat satu hal: **WHERE dikerjakan sebelum SELECT**, sehingga alias belum ada saat WHERE bekerja. Itu alasan query ini gagal:

```sql
SELECT name, salary * 12 AS gaji_tahunan
FROM employees
WHERE gaji_tahunan > 80000;
-- ERROR: column "gaji_tahunan" does not exist
```

Solusinya, yang dibahas di [Section 2](/learn/sql/where), adalah menulis ulang ekspresinya: `WHERE salary * 12 > 80000`.

🔍 **Di balik layar: "urutan kerja" adalah urutan logis**
Tabel di atas menggambarkan urutan **logis**: urutan yang menentukan arti query dan nama apa yang sudah dikenal di setiap tahap. Planner boleh mengatur ulang pekerjaannya secara fisik demi kecepatan, misalnya memakai index supaya tidak perlu mengurutkan, atau berhenti membaca begitu `LIMIT` terpenuhi. Hasil akhirnya tetap sama seperti kalau dikerjakan sesuai urutan logis. Itulah janji bahasa declarative: kamu menentukan arti, database menentukan cara.

📌 **Wajib ingat (Bab 8)**
- Urutan **menulis**: SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT.
- Jembatan keledai: **S**ay **F**ine **W**e **G**ot **H**ome **O**n **L**ate.
- Urutan **kerja**: FROM, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT.
- Alias: **boleh di ORDER BY, tidak boleh di WHERE**.

## Bab 9: Ringkasan satu halaman

Kalau waktumu sangat sempit, halaman inilah yang harus bisa kamu tulis dari kepala.

### Kerangka query Section 1

```sql
SELECT DISTINCT kolom1,
       kolom2 * 12 AS alias_kolom
FROM nama_tabel t
ORDER BY alias_kolom DESC NULLS LAST, kolom1 ASC
LIMIT 10 OFFSET 0;
```

### Fungsi setiap bagian

| Klausa | Fungsi | Pertanyaan pengingat |
| --- | --- | --- |
| `SELECT` | Pilih kolom atau ekspresi | "Tampilkan apa?" |
| `DISTINCT` | Buang baris kembar (kombinasi semua kolom) | "Yang unik saja?" |
| `AS` | Beri nama baru | "Panggil dengan nama apa?" |
| `FROM` | Sumber tabel | "Dari mana?" |
| `ORDER BY` | Urutkan | "Disusun bagaimana?" |
| `LIMIT` / `OFFSET` | Batasi / lewati baris | "Ambil berapa, mulai dari mana?" |

### Sepuluh aturan emas

1. Teks dan tanggal pakai **petik tunggal**; petik ganda untuk nama kolom/tabel.
2. Tidak ada koma setelah kolom terakhir sebelum `FROM`.
3. Tanpa `ORDER BY`, urutan baris **tidak dijamin**.
4. `ASC` bawaan; `ASC/DESC` berlaku **per kolom**.
5. PostgreSQL menaruh **NULL di awal saat DESC**: pakai `NULLS LAST` untuk permintaan "tertinggi".
6. Tambahkan tie-breaker supaya urutan konsisten.
7. `LIMIT` selalu bersama `ORDER BY`.
8. **Apa pun dihitung dengan NULL hasilnya NULL.**
9. **`7 / 2 = 3`** di PostgreSQL dan SQL Server; pakai `7.0 / 2`.
10. Alias **boleh di ORDER BY, tidak boleh di WHERE**.

### Lima hal di balik layar

1. Query melewati parser → analyzer → rewriter → planner → executor.
2. *Syntax error* datang dari parser; *does not exist* datang dari analyzer.
3. Tabel disimpan sebagai kumpulan page 8 KB; tanpa syarat, database membaca semuanya (Sequential Scan).
4. Mengurutkan butuh semua baris terkumpul dulu; data besar bisa tumpah ke disk.
5. `LIMIT` bisa menghemat kerja; `OFFSET` besar tetap membaca baris yang dilewati.

### Perbandingan antar database

| Kebutuhan | PostgreSQL | MySQL | SQL Server |
| --- | --- | --- | --- |
| Batasi baris | `LIMIT n` | `LIMIT n` | `SELECT TOP n` |
| Gabung teks | `\|\|` atau `CONCAT` | `CONCAT` | `+` atau `CONCAT` |
| Posisi NULL saat DESC | awal | akhir | akhir |
| `NULLS LAST` tersedia | Ya | Tidak | Tidak |
| `7 / 2` | 3 | 3.5000 | 3 |

## Bab 10: Latihan ketelitian

Di dunia kerja, permintaan data jarang datang dalam bentuk rapi. Biasanya berupa pesan singkat dari rekan atau atasan, dan datanya menyimpan keanehan yang tidak disebutkan siapa pun. Orang yang dipercaya memegang data bukan cuma yang bisa menulis query, tapi yang **menyadari keanehan sebelum hasilnya dikirim**.

Karena itu, latihan di bab ini kami susun sebagai permintaan kerja. Setiap permintaan menyimpan setidaknya satu keanehan. Tugasmu ada tiga:

1. Tulis query-nya dan jalankan di Supabase.
2. Periksa hasilnya, lalu catat keanehan yang kamu temukan.
3. Tulis satu pertanyaan yang sebaiknya kamu ajukan balik ke peminta.

Jangan buka pembahasan sebelum ketiganya selesai.

### 10.1 Lima pertanyaan ketelitian

Pakai daftar ini setiap kali kamu selesai menjalankan query, di latihan ini maupun di pekerjaan nanti:

1. **Ada NULL?** Kolom mana yang kosong, dan apa akibatnya pada hasil?
2. **Ada nilai kembar?** Apakah urutan atau potongan `LIMIT` jadi tidak adil?
3. **Permintaannya bisa dibaca lebih dari satu cara?** "Paling baru", "tertinggi", "semua" sering ambigu.
4. **Ada yang seharusnya muncul tapi tidak muncul?** Bandingkan dengan yang kamu tahu tentang datanya.
5. **Jumlah barisnya masuk akal?** Terlalu banyak atau terlalu sedikit adalah tanda ada yang salah.

### 10.2 Permintaan kerja

**Tugas 1. Pesan dari Bu Rina (HR)**
> "Tolong kirim daftar departemen yang kita punya, lengkap dengan nomornya ya."

**Tugas 2. Pesan lanjutan dari Bu Rina**
> "Sekalian, departemen mana saja yang sekarang sudah ada orangnya? Nomornya saja cukup."

Bandingkan hasilmu dengan Tugas 1.

**Tugas 3. Pesan dari Pak Dodi (Keuangan)**
> "Untuk anggaran tahun depan, saya butuh nama setiap karyawan dan gaji setahunnya. Urut nama saja."

**Tugas 4. Pesan lanjutan dari Pak Dodi**
> "Tiga orang dengan gaji tertinggi akan dapat bonus akhir tahun. Siapa saja orangnya?"

**Tugas 5. Pesan dari Mas Yoga (tim orientasi)**
> "Siapa karyawan paling baru? Mau saya undang ke sesi orientasi."

**Tugas 6. Pesan dari Mbak Sinta (tim fasilitas)**
> "Kami mau survei kantor cabang. Karyawan kita tersebar di kota mana saja? Urut abjad ya."

**Tugas 7. Pesan dari tim aplikasi**
> "Halaman daftar karyawan menampilkan 3 orang per halaman, diurutkan berdasarkan kota. Tolong buatkan query untuk halaman 2."

**Tugas 8. Pesan lanjutan dari Mbak Sinta**
> "Buatkan teks label kartu nama dengan format `Nama (Kota)`, urut nama."

Sebelum menulis query, periksa dulu kolom yang akan kamu pakai.

**Tugas 9. Pesan dari Pak Dodi**
> "Berapa persen gaji tiap karyawan dibanding gaji acuan 10.000? Tampilkan nama dan persentasenya. Oh iya, tadi rekan saya coba `SELECT 6000 / 10000 * 100;` hasilnya 0, aneh ya?"

### 10.3 Periksa query rekanmu

Rekan kerja sering meminta bantuan memeriksa query mereka. Untuk setiap query di bawah, jelaskan apa yang salah, kenapa terjadi, dan bagaimana memperbaikinya.

**Tugas 10.** Query ini error. Temukan dua kesalahannya, dan sebutkan tahap mana di database yang menolaknya.

```sql
SELECT name, salary,
FROM employees
ORDER salary DESC;
```

**Tugas 11.** Rekanmu memakai query ini untuk menjawab "siapa karyawan dengan gaji tertinggi?". Tidak ada error, tapi jawabannya salah. Kenapa?

```sql
SELECT name, salary
FROM employees
ORDER BY salary DESC
LIMIT 1;
```

**Tugas 12.** Query ini error. Kenapa?

```sql
SELECT name, salary * 12 AS gaji_tahunan
FROM employees
WHERE gaji_tahunan > 80000;
```

**Tugas 13.** Rekanmu ingin daftar kota unik, tapi hasilnya 8 baris. Kenapa?

```sql
SELECT DISTINCT(city), name
FROM employees;
```

### 10.4 Pembahasan

Setiap pembahasan berisi query, hasil, 🔎 keanehan yang seharusnya kamu temukan, dan 💬 pertanyaan yang layak diajukan balik.

**Tugas 1**

```sql
SELECT id, dept_name
FROM departments
ORDER BY id;
```

| id | dept_name |
| --- | --- |
| 1 | Sales |
| 2 | IT |
| 3 | HR |
| 4 | Finance |

🔎 Hasil ini sendiri tampak normal. Keanehannya baru terlihat saat dibandingkan dengan Tugas 2. Kebiasaan menyimpan hasil sebelumnya untuk dibandingkan adalah bagian dari ketelitian.

**Tugas 2**

```sql
SELECT DISTINCT dept_id
FROM employees
ORDER BY dept_id;
```

| dept_id |
| --- |
| 1 |
| 2 |
| 3 |
| NULL |

🔎 Ada dua keanehan. Pertama, ada **NULL**: seseorang belum punya departemen (Eko). Kedua, **departemen 4 (Finance) tidak muncul**, padahal ada di daftar Tugas 1. Artinya Finance belum punya karyawan.

💬 "Bu, ada satu karyawan yang belum tercatat departemennya, dan Finance belum punya orang. Apakah memang begitu, atau datanya belum diperbarui?"

**Tugas 3**

```sql
SELECT name, salary * 12 AS gaji_tahunan
FROM employees
ORDER BY name;
```

| name | gaji_tahunan |
| --- | --- |
| Agus | 102000 |
| Andi | 72000 |
| Ayu | 90000 |
| Budi | 108000 |
| Citra | 60000 |
| Dewi | 90000 |
| Eko | 54000 |
| Fajar | NULL |

🔎 Gaji tahunan Fajar **NULL**, karena gaji bulanannya belum dicatat. Jangan diam-diam menggantinya dengan 0 lewat `COALESCE`. Kalau anggaran dihitung dengan nol, perusahaan akan kekurangan dana untuk satu orang.

💬 "Pak, gaji Fajar belum tercatat di sistem, jadi belum bisa saya hitung. Apakah ada angka sementara yang bisa saya pakai?"

**Tugas 4**

```sql
SELECT name, salary
FROM employees
ORDER BY salary DESC NULLS LAST, name
LIMIT 3;
```

| name | salary |
| --- | --- |
| Budi | 9000 |
| Agus | 8500 |
| Ayu | 7500 |

🔎 Ada dua keanehan. Pertama, **Ayu dan Dewi sama-sama bergaji 7500**, tapi `LIMIT 3` hanya memasukkan Ayu karena namanya lebih dulu di abjad. Menentukan bonus berdasarkan abjad jelas tidak adil. Kedua, **gaji Fajar tidak diketahui**. Bisa saja sebenarnya ia termasuk tiga besar. Tanpa `NULLS LAST`, Fajar malah muncul di urutan pertama.

💬 "Pak, posisi ketiga ada dua orang dengan gaji sama, Ayu dan Dewi. Bonusnya untuk tiga orang, atau untuk semua yang masuk tiga tingkat gaji tertinggi? Selain itu, gaji Fajar belum tercatat."

**Tugas 5**

```sql
SELECT name, hired_at
FROM employees
ORDER BY hired_at DESC
LIMIT 1;
```

| name | hired_at |
| --- | --- |
| Fajar | 2025-08-01 |

🔎 "Paling baru" bisa berarti satu orang atau semua karyawan baru. Kalau kamu lihat tanpa `LIMIT`, Eko juga masuk di tahun yang sama (2025-05-12). Selain itu, Fajar adalah karyawan yang gajinya belum tercatat. Data karyawan baru sering belum lengkap, dan itu layak dilaporkan ke HR.

💬 "Mas, yang paling baru Fajar. Tapi Eko juga masuk tahun ini. Orientasinya untuk satu orang atau semua yang masuk sejak tanggal tertentu?"

**Tugas 6**

```sql
SELECT DISTINCT city
FROM employees
ORDER BY city;
```

| city |
| --- |
| Bandung |
| Jakarta |
| Medan |
| Surabaya |

🔎 Hasilnya bersih, tapi ada dua hal yang perlu diperiksa. Pertama, Medan hanya diisi satu orang, yaitu Eko yang belum punya departemen. Mungkin ia bekerja jarak jauh, bukan di kantor cabang. Kedua, di data sungguhan, nama kota sering ditulis tidak seragam, misalnya `Jakarta`, `jakarta`, dan `Jakarta ` dengan spasi di akhir. DISTINCT menganggap ketiganya berbeda. Di data latihan kita semuanya rapi, tapi biasakan memeriksa ini setiap kali memakai DISTINCT.

💬 "Mbak, karyawan di Medan hanya satu dan belum punya departemen. Apakah di sana memang ada kantor, atau ia bekerja dari rumah?"

**Tugas 7**

```sql
SELECT name, city
FROM employees
ORDER BY city, id
LIMIT 3 OFFSET 3;
```

Urutan lengkapnya: Budi, Agus, Andi | **Ayu, Dewi, Fajar** | Eko, Citra.

| name | city |
| --- | --- |
| Ayu | Jakarta |
| Dewi | Jakarta |
| Fajar | Jakarta |

🔎 Ada empat karyawan di Jakarta, dan mereka terbelah antara halaman 1 dan 2. Kalau kamu hanya menulis `ORDER BY city`, urutan di antara keempatnya tidak dijamin. Akibatnya, pengguna aplikasi bisa melihat orang yang sama di dua halaman, atau ada orang yang tidak pernah muncul sama sekali. Tambahan `id` sebagai penentu terakhir menutup celah itu.

💬 Tidak perlu bertanya balik. Cukup beri tahu tim aplikasi kenapa kamu menambahkan `id`, supaya mereka tidak menghapusnya nanti.

**Tugas 8**

Periksa dulu apakah ada kota yang kosong:

```sql
SELECT name, city
FROM employees
ORDER BY city NULLS FIRST
LIMIT 3;
```

Di data kita tidak ada kota NULL, jadi aman memakai `||`:

```sql
SELECT name || ' (' || city || ')' AS label
FROM employees
ORDER BY name;
```

Hasilnya diawali `Agus (Bandung)`, `Andi (Jakarta)`, `Ayu (Jakarta)`.

🔎 Keanehannya bukan di hasil, tapi di risiko. Kalau suatu hari ada karyawan tanpa kota, `||` akan menghasilkan NULL, dan kartu namanya tercetak kosong tanpa ada yang sadar. `CONCAT(name, ' (', city, ')')` lebih aman karena mengabaikan NULL. Memeriksa kolom sebelum memakainya adalah kebiasaan yang menyelamatkanmu dari kesalahan diam-diam.

**Tugas 9**

```sql
SELECT name, salary / 10000 * 100 AS persen_dari_acuan
FROM employees
ORDER BY name;
```

Andi menghasilkan 60, Budi 90, Eko 45, dan Fajar NULL. PostgreSQL mungkin menampilkan banyak angka nol di belakang koma; cara merapikannya dengan `ROUND` ada di [Section 6](/learn/sql/case-functions).

🔎 Query rekan Pak Dodi menghasilkan 0 karena **pembagian bilangan bulat**: `6000 / 10000` dihitung sebagai integer, hasilnya 0, lalu 0 × 100 tetap 0. Kolom `salary` kita bertipe `NUMERIC`, jadi query di atas aman. Kalau kolomnya `INT`, tulis `salary * 1.0 / 10000 * 100`. Fajar kembali NULL.

💬 "Pak, hasil 0 itu karena pembagian angka bulat di PostgreSQL, bukan karena datanya salah. Persentase Fajar belum bisa dihitung karena gajinya belum tercatat."

**Tugas 10**

Dua kesalahan: ada koma setelah `salary` sebelum `FROM`, dan `ORDER` seharusnya `ORDER BY`. Keduanya kesalahan tata bahasa, jadi **parser** yang menolaknya dengan pesan *syntax error*.

```sql
SELECT name, salary
FROM employees
ORDER BY salary DESC;
```

**Tugas 11**

Di PostgreSQL, `DESC` menaruh NULL di awal, sehingga hasilnya Fajar yang gajinya kosong. Perbaikannya:

```sql
SELECT name, salary
FROM employees
ORDER BY salary DESC NULLS LAST
LIMIT 1;
-- Budi, 9000
```

Kalau ada dua orang dengan gaji tertinggi yang sama, `LIMIT 1` hanya menampilkan salah satunya. Cara menampilkan semuanya ada di [Section 5](/learn/sql/subquery-cte): `WHERE salary = (SELECT MAX(salary) FROM employees)`.

**Tugas 12**

WHERE dikerjakan sebelum SELECT, sehingga alias `gaji_tahunan` belum ada. **Analyzer** tidak menemukannya dan memberi pesan *does not exist*. Perbaikannya, tulis ulang ekspresinya:

```sql
SELECT name, salary * 12 AS gaji_tahunan
FROM employees
WHERE salary * 12 > 80000;
-- Budi (108000), Agus (102000), Ayu (90000), Dewi (90000)
```

**Tugas 13**

DISTINCT berlaku untuk kombinasi semua kolom (`city` dan `name`), bukan hanya `city`. Tanda kurung tidak mengubah apa pun. Karena setiap nama berbeda, semua kombinasi unik dan 8 baris muncul. Perbaikannya: `SELECT DISTINCT city FROM employees;`

### 10.5 Menilai dirimu sendiri

Hitung dua angka secara terpisah.

| Yang dihitung | Cara menghitung |
| --- | --- |
| **Query benar** | Berapa tugas yang query-nya menghasilkan data yang tepat (dari 13) |
| **Keanehan ditemukan sendiri** | Berapa keanehan di Tugas 2-9 yang kamu catat **sebelum** membaca pembahasan |

Angka kedua lebih penting dari angka pertama. Query yang benar tapi dikirim tanpa menyadari NULL atau nilai kembar tetap bisa menyesatkan orang yang memakainya.

| Hasil | Langkah berikutnya |
| --- | --- |
| Query hampir semua benar, keanehan banyak ditemukan | Siap lanjut ke [Section 2](/learn/sql/where) |
| Query benar, keanehan sedikit ditemukan | Ulangi latihan besok, kali ini jalankan lima pertanyaan ketelitian untuk setiap hasil |
| Query banyak yang salah | Baca ulang Bab 6 dan 7, tulis ulang semua kotak 📌 dari ingatan, lalu coba lagi |

## Bab 11: Jelaskan dengan kata-katamu

Cara terbaik menguji pemahaman adalah menjelaskannya kepada orang lain. Bayangkan ada rekan baru di timmu yang belum pernah memakai SQL. Jawab setiap pertanyaannya dalam satu sampai tiga kalimat, dengan suara, tanpa melihat catatan. Setelah itu, bandingkan dengan contoh jawaban.

| Pertanyaan rekan baru | Contoh jawaban |
| --- | --- |
| "SQL itu apa sih?" | Bahasa untuk mengambil dan mengelola data di database relasional. Asalnya SEQUEL dari IBM tahun 1974. |
| "Database relasional maksudnya gimana?" | Database yang menyimpan data dalam tabel berisi baris dan kolom, dan tabel-tabelnya bisa saling terhubung lewat key. Modelnya dicetuskan E. F. Codd tahun 1970. |
| "Kenapa kita nggak perlu nulis langkah-langkahnya?" | Karena SQL bahasa declarative. Kita cukup menyebut hasil yang diinginkan, lalu query optimizer yang memilih cara menjalankannya. |
| "Apa yang terjadi waktu aku klik Run?" | Query diperiksa tata bahasanya oleh parser, dicek keberadaan tabel dan kolomnya, lalu planner memilih rencana termurah, dan executor menjalankannya. |
| "Primary key sama foreign key bedanya apa?" | Primary key mengenali satu baris secara unik dan tidak boleh kosong. Foreign key adalah kolom yang menunjuk primary key tabel lain untuk menghubungkan dua tabel. |
| "Kenapa jangan pakai `SELECT *`?" | Karena mengambil data lebih banyak dari yang perlu, jadi lebih lambat, dan hasilnya bisa berubah kalau struktur tabel berubah. |
| "DISTINCT itu buat apa?" | Membuang baris kembar, berdasarkan kombinasi semua kolom yang dipilih. |
| "Hasil query selalu urut nggak?" | Tidak. Tanpa ORDER BY, database bebas menentukan urutan, dan urutannya bisa berubah setelah data diubah. |
| "NULL itu ditaruh di mana kalau diurutkan?" | Tergantung database. Di PostgreSQL NULL dianggap paling besar, jadi di akhir saat ASC dan di awal saat DESC. Bisa diatur dengan NULLS FIRST atau NULLS LAST. |
| "Kenapa alias nggak bisa dipakai di WHERE?" | Karena WHERE dikerjakan sebelum SELECT, saat alias belum dibuat. ORDER BY bisa, karena dikerjakan setelah SELECT. |
| "Gimana bikin halaman di daftar data?" | ORDER BY kolom yang unik, lalu `LIMIT ukuran OFFSET (halaman - 1) × ukuran`. Untuk data sangat besar, keyset pagination lebih cepat. |

## Penutup

Selamat, fondasimu sudah berdiri. Semua query yang akan kamu tulis ke depan dibangun dari kerangka yang sama: `SELECT ... FROM ... ORDER BY ... LIMIT`. Kamu juga sudah tahu apa yang terjadi di dalam database saat kerangka itu dijalankan. Bekal kedua inilah yang nanti membuatmu bisa membaca error dengan tenang dan memahami kenapa sebuah query lambat.

**Checklist sebelum lanjut.** Pastikan kamu bisa melakukan semua ini **tanpa melihat catatan**:

- [ ] Menulis `SELECT` beberapa kolom dari satu tabel.
- [ ] Memberi alias kolom dan tabel.
- [ ] Menghitung ekspresi sederhana dan tahu efek NULL.
- [ ] Menghindari jebakan pembagian bilangan bulat.
- [ ] Memakai `DISTINCT` dan tahu bahwa ia berlaku untuk kombinasi kolom.
- [ ] Mengurutkan beberapa kolom dengan ASC/DESC yang berbeda.
- [ ] Menangani NULL saat mengurutkan di PostgreSQL.
- [ ] Mengambil top N dan membuat halaman dengan `LIMIT`/`OFFSET`.
- [ ] Menjelaskan kenapa alias tidak bisa dipakai di WHERE.
- [ ] Menceritakan perjalanan query dari parser sampai executor.
- [ ] Memeriksa setiap hasil dengan lima pertanyaan ketelitian sebelum mengirimkannya.

**Rutinitas harian (10 menit).** Buka editor kosong, tulis ulang Bab 9 dari ingatan, lalu cocokkan. Ulangi sampai tidak ada yang salah dua hari berturut-turut.

**Berikutnya, [Section 2](/learn/sql/where): memfilter data dengan WHERE.** Sejauh ini query-mu selalu menampilkan semua baris. Di [Section 2](/learn/sql/where) kamu akan belajar memilih baris tertentu: karyawan di Jakarta saja, gaji di atas 7000, atau nama yang diawali huruf A. Kamu juga akan belajar cara yang benar menangani NULL (`IS NULL`, bukan `= NULL`), dan melihat kenapa `AND` dan `OR` tanpa tanda kurung bisa diam-diam memberi jawaban salah.

### Catatan sumber

Bagian sejarah dan konsep merujuk pada riset di halaman [Cheat Sheet](/learn/sql/cheatsheet) (bagian 1 dan 12.6), khususnya makalah E. F. Codd (1970), tulisan Donald Chamberlin tentang sejarah awal SQL, dan makalah Selinger dkk. (1979) tentang query optimizer. Penjelasan "Di balik layar" (tahap parser, rewriter, planner, executor; page 8 KB; Sequential Scan; pengurutan dengan `work_mem`; top-N heapsort; TOAST; perilaku `ORDER BY ... NULLS FIRST/LAST`, `LIMIT`, dan `FETCH FIRST`) merujuk pada dokumentasi resmi PostgreSQL, terutama bab *Overview of PostgreSQL Internals* dan halaman perintah `SELECT`. Perilaku khusus MySQL, SQL Server, dan Oracle (posisi NULL, `TOP`, pembagian bilangan bulat, `LIMIT x, y`) berasal dari pengetahuan umum dan belum diverifikasi ulang ke manual masing-masing; cek manual database yang kamu pakai bila ragu. Gaya penulisan mengikuti *Pedoman Gaya Penulisan Kursus SQL*.
