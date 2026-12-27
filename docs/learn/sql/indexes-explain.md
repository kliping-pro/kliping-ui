---
title: "Indexes & EXPLAIN"
description: "Cara database mencari data, EXPLAIN, index B-tree, multikolom, dan diagnosis query lambat."
---

Sampai [Section 8](/learn/sql/modifying-data), semua query-mu selesai seketika. Itu karena tabel latihan kita hanya berisi delapan karyawan. Di pekerjaan sungguhan, tabel bisa berisi jutaan baris. Query yang **benar** bisa butuh puluhan detik, membuat halaman aplikasi macet, dan membebani database untuk semua orang.

Section ini membahas sisi yang jarang diajarkan: **kenapa** query yang benar bisa lambat, dan **bagaimana** kamu menemukan penyebabnya. Kalau delapan section sebelumnya mengajarimu menyetir dan menentukan arah, section ini mengajarimu membaca dasbor mesin.

Di balik layar, kamu akan melihat database bekerja dengan angka sungguhan. Semua rencana eksekusi di halaman ini kami jalankan langsung di PostgreSQL 16, pada tabel 200.000 baris yang juga akan kamu buat. Salah satu temuannya mungkin mengejutkanmu: index yang sudah dibuat dan benar-benar dipakai tetap bisa membaca **seluruh** tabel.

## Sebelum mulai

### Peta seri

Halaman ini adalah section 9 dari seri [Learn SQL](/learn/sql/). Daftar lengkapnya ada di halaman ringkasan seri.

### Yang akan kamu kuasai

Setelah section ini, kamu bisa:

1. Menjelaskan cara database mencari data, dan kenapa query bisa lambat.
2. Membaca hasil `EXPLAIN` dan `EXPLAIN ANALYZE` untuk menemukan bagian yang mahal.
3. Membuat index B-tree yang tepat, dan membuktikan hasilnya dengan angka.
4. Mengenali query yang tidak bisa memakai index, lalu menulis ulang query itu.
5. Menyusun index multikolom dengan urutan kolom yang benar.
6. Memilih partial index, expression index, atau covering index sesuai kebutuhan.
7. Menulis query yang efisien sejak awal: pagination yang cepat dan tanpa masalah N+1.

### Cara belajar dengan halaman ini

Alurnya sama dengan section sebelumnya: kenapa penting, konsep, bentuk penulisan, contoh, 🔍 di balik layar, ⚠️ jebakan, dan 📌 wajib ingat.

Satu hal khusus di section ini: **angka waktu di komputermu akan berbeda** dari angka kami. Versi PostgreSQL, spesifikasi server, dan isi cache memengaruhinya. Yang sama di mana pun adalah **jenis langkah** di rencana (Seq Scan, Index Scan, dan seterusnya), **jumlah baris**, dan **perbandingan** sebelum dan sesudah. Fokuslah ke sana.

**Waktu yang dibutuhkan:** 2-3 jam membaca dan mencoba, ditambah 60 menit latihan.

**Bekal yang dibutuhkan:** [Section 1](/learn/sql/select) sampai 8, terutama WHERE ([Section 2](/learn/sql/where)), JOIN ([Section 4](/learn/sql/join)), fungsi pada kolom ([Section 6](/learn/sql/case-functions)), dan transaksi ([Section 8](/learn/sql/modifying-data)).

## Data latihan kita

### Tabel `transaksi_besar`

Untuk merasakan bedanya, kita butuh banyak data. Script berikut membuat **200.000 baris** sekaligus dengan `generate_series`. Isinya dihitung dengan rumus tetap, bukan acak, jadi jumlah setiap kelompok bisa diketahui pasti dan hasilmu bisa dicocokkan dengan hasil kami.

```sql
CREATE TABLE transaksi_besar (
  id          BIGINT PRIMARY KEY,
  customer_id INT           NOT NULL,
  status      TEXT          NOT NULL,
  amount      NUMERIC(12,2) NOT NULL,
  email       TEXT          NOT NULL,
  created_at  TIMESTAMPTZ   NOT NULL
);

INSERT INTO transaksi_besar (id, customer_id, status, amount, email, created_at)
SELECT g,
       (g % 20000) + 1,
       CASE WHEN g % 100 = 0 THEN 'batal'
            WHEN g % 10  = 0 THEN 'proses'
            ELSE 'selesai' END,
       (g % 1000) * 10 + 5000,
       'User' || ((g % 20000) + 1) || '@Mail.com',
       TIMESTAMPTZ '2024-01-01 00:00:00+07'
         + (g % 730) * INTERVAL '1 day'
         + (g % 86400) * INTERVAL '1 second'
FROM generate_series(1, 200000) AS g;

ANALYZE transaksi_besar;
```

`ANALYZE` mengumpulkan statistik tentang isi tabel. Database memakai statistik ini untuk memilih cara menjalankan query (Bab 2.6).

| Ukuran | Nilai |
| --- | --- |
| Jumlah baris | 200.000 |
| Pelanggan berbeda | 20.000, masing-masing 10 transaksi |
| `status = 'selesai'` | 180.000 baris (90%) |
| `status = 'proses'` | 18.000 baris (9%) |
| `status = 'batal'` | 2.000 baris (1%) |
| `created_at` | Januari 2024 sampai Desember 2025 |
| `email` | `User123@Mail.com`, huruf besar sengaja |
| Ukuran tabel | 16 MB, tersimpan dalam 2.062 halaman |

Kami sengaja membuat status timpang. Kamu akan melihat index sangat membantu mencari status yang **jarang**, tapi tidak membantu mencari status yang **umum**.

### Tabel `customers`

Untuk contoh JOIN di Bab 8, buat juga daftar pelanggan:

```sql
CREATE TABLE customers AS
SELECT g AS id, 'Pelanggan ' || g AS nama
FROM generate_series(1, 20000) AS g;

ALTER TABLE customers ADD PRIMARY KEY (id);
ANALYZE customers;
```

Kedua tabel ini berukuran puluhan MB, aman untuk Supabase versi gratis. Jalankan di project latihan, bukan project yang dipakai aplikasi sungguhan. Setelah selesai, hapus dengan `DROP TABLE transaksi_besar, customers;`.

## Bab 1: Bagaimana database mencari data

### 1.1 Data disimpan dalam halaman

Bayangkan arsip kantor yang disimpan dalam map. Setiap map berisi beberapa puluh lembar. Untuk membaca satu lembar, kamu harus mengambil seluruh mapnya dari lemari.

Database bekerja dengan cara yang sama. Tabel tidak disimpan sebagai satu daftar panjang. Tabel disimpan di disk dalam potongan berukuran tetap yang disebut **halaman** (*page*). Di PostgreSQL, satu halaman berukuran 8 KB dan berisi puluhan sampai ratusan baris. Untuk membaca satu baris, PostgreSQL membaca seluruh halaman tempat baris itu berada.

Mengambil halaman dari disk jauh lebih lambat daripada mengolah data di memori. Karena itu, ukuran utama mahal-murahnya sebuah query adalah **jumlah halaman yang dibaca**.

🔍 **Di balik layar: 2.062 halaman**
Kamu bisa melihat jumlah halaman tabelmu sendiri:

```sql
SELECT pg_relation_size('transaksi_besar') / 8192 AS halaman;
-- 2062
```

200.000 baris dibagi 2.062 halaman berarti sekitar 97 baris per halaman. Angka 2.062 ini akan muncul berkali-kali di section ini. Setiap kali kamu melihatnya di sebuah rencana, artinya database membaca seluruh tabel.

### 1.2 Sequential scan: membaca semuanya

Bayangkan buku setebal 1.000 halaman yang tidak punya daftar isi maupun indeks. Kamu ingin menemukan semua halaman yang membahas "gaji". Satu-satunya cara: buka halaman 1, baca, buka halaman 2, baca, terus sampai halaman 1.000.

Cara ini disebut **sequential scan** (Seq Scan): database membaca setiap halaman tabel dari awal sampai akhir, lalu memeriksa setiap baris apakah cocok dengan WHERE.

```sql
SELECT * FROM transaksi_besar WHERE customer_id = 123;
```

Hanya 10 baris yang cocok. Tapi tanpa index, PostgreSQL memeriksa **200.000 baris** untuk menemukan 10 baris itu. Waktunya tumbuh sebanding dengan ukuran tabel: tabel sepuluh kali lebih besar butuh kira-kira sepuluh kali lebih lama.

### 1.3 Index: daftar isi untuk tabel

Buku yang baik punya indeks di halaman belakang: "gaji: hlm. 45, 312, 780". Kamu membaca indeks yang tersusun abjad, menemukan "gaji" dengan cepat, lalu langsung membuka tiga halaman itu.

**Index database** bekerja dengan cara yang sama. Index adalah struktur terpisah yang menyimpan nilai sebuah kolom secara terurut, beserta alamat baris yang memiliki nilai itu. Dengan index pada `customer_id`, PostgreSQL menemukan 10 baris tadi dengan membaca beberapa halaman index dan beberapa halaman tabel, bukan seluruh tabel.

### 1.4 Optimizer: siapa yang memutuskan

Ingat sifat SQL dari [Section 1](/learn/sql/select): kamu menulis **apa** yang kamu inginkan, database menentukan **caranya**. Bagian database yang menentukan cara itu disebut *query planner* atau *optimizer*.

Gagasan ini berasal dari System R di IBM. Makalah Selinger dan kawan-kawan tahun 1979 menjelaskan bahwa pengguna tidak perlu menyebut index mana yang dipakai atau urutan JOIN. Optimizer menghitung **perkiraan biaya** beberapa rencana, lalu memilih yang **termurah**. PostgreSQL masih memakai prinsip yang sama.

Akibatnya ada tiga hal yang perlu kamu pegang:

- **Membuat index tidak memaksa database memakainya.** Index hanya menambah pilihan. Optimizer tetap memilih rencana yang menurut perkiraannya termurah, dan kadang itu Seq Scan.
- Optimizer memperkirakan biaya dari **statistik** tentang data: berapa barisnya, seberapa sering setiap nilai muncul. Statistik yang usang membuat perkiraannya meleset.
- Kamu tidak memerintah optimizer. Kamu **membantunya** dengan menyediakan index yang tepat, menulis query yang bisa memakai index, dan menjaga statistik tetap segar.

> 📌 **Wajib ingat (Bab 1)**
> - Data disimpan dalam **halaman** 8 KB. Biaya utama sebuah query = **jumlah halaman yang dibaca**.
> - **Seq Scan** membaca seluruh tabel. **Index** membawa database langsung ke baris yang dicari.
> - **Optimizer** memilih rencana dengan perkiraan biaya termurah, berdasarkan **statistik**.
> - Membuat index **tidak memaksa** database memakainya.

## Bab 2: EXPLAIN, melihat rencana eksekusi

### 2.1 Konsep

Sebelum berangkat, kamu bisa melihat rute di aplikasi peta. `EXPLAIN` melakukan hal yang sama untuk query: ia menampilkan **rencana** yang dipilih optimizer, **tanpa menjalankan** query-nya.

```sql
EXPLAIN
SELECT * FROM transaksi_besar WHERE customer_id = 123;
```

Hasilnya di PostgreSQL 16, sebelum ada index:

```
Seq Scan on transaksi_besar  (cost=0.00..4562.00 rows=10 width=50)
  Filter: (customer_id = 123)
```

### 2.2 Membaca satu baris rencana

| Bagian | Arti |
| --- | --- |
| `Seq Scan on transaksi_besar` | **jenis langkah** (disebut *node*) dan tabelnya |
| `cost=0.00..4562.00` | perkiraan biaya: **biaya awal** sebelum baris pertama keluar `..` **biaya total** |
| `rows=10` | **perkiraan** jumlah baris yang keluar dari langkah ini |
| `width=50` | perkiraan ukuran rata-rata satu baris, dalam byte |
| `Filter: (customer_id = 123)` | syarat yang diperiksa pada setiap baris yang dibaca |

**Cost bukan detik dan bukan milidetik.** Cost adalah angka relatif. Pakai cost untuk **membandingkan** dua rencana, bukan untuk menebak waktu.

🔍 **Di balik layar: dari mana angka 4562 datang**
Dokumentasi PostgreSQL menjelaskan rumus biaya Seq Scan: jumlah halaman dikali `seq_page_cost`, ditambah jumlah baris dikali `cpu_tuple_cost`. Karena ada WHERE, setiap baris juga diperiksa satu kali dengan biaya `cpu_operator_cost`. Kita bisa menghitungnya sendiri:

```sql
SHOW seq_page_cost;      -- 1
SHOW cpu_tuple_cost;     -- 0.01
SHOW cpu_operator_cost;  -- 0.0025
```

| Komponen | Hitungan | Hasil |
| --- | --- | --- |
| Membaca halaman | 2.062 × 1 | 2.062 |
| Mengolah baris | 200.000 × 0,01 | 2.000 |
| Memeriksa `customer_id = 123` | 200.000 × 0,0025 | 500 |
| **Total** | | **4.562** |

Angkanya cocok persis. Cost hanyalah hitungan dari jumlah halaman dan baris yang diperkirakan akan disentuh. Itulah sebabnya cost berguna untuk membandingkan, tapi tidak bisa diubah menjadi detik.

### 2.3 Rencana berbentuk pohon

Query yang lebih rumit menghasilkan rencana bertingkat. Baca rencana **dari dalam ke luar**: langkah yang paling menjorok ke kanan dikerjakan lebih dulu, lalu hasilnya diserahkan ke langkah di atasnya.

```sql
EXPLAIN
SELECT status, COUNT(*)
FROM transaksi_besar
WHERE created_at >= '2025-01-01'
GROUP BY status;
```

Hasilnya:

```
Finalize GroupAggregate  (cost=4824.73..4825.12 rows=3 width=15)
  Group Key: status
  ->  Gather Merge  (cost=4824.73..4825.08 rows=3 width=15)
        Workers Planned: 1
        ->  Sort  (cost=3824.72..3824.73 rows=3 width=15)
              Sort Key: status
              ->  Partial HashAggregate  (cost=3824.67..3824.70 rows=3 width=15)
                    Group Key: status
                    ->  Parallel Seq Scan on transaksi_besar  (cost=0.00..3532.59 rows=58416 width=7)
                          Filter: (created_at >= '2025-01-01 00:00:00+00'::timestamp with time zone)
```

Dibaca dari dalam: **Parallel Seq Scan** membaca tabel dan menyaring tahun 2025, **Partial HashAggregate** menghitung per status, hasilnya diurutkan, digabung oleh **Gather Merge**, lalu dijumlahkan sekali lagi oleh **Finalize GroupAggregate**. Urutan ini sama dengan urutan kerja yang kamu pelajari di [Section 3](/learn/sql/group-by): FROM dan WHERE dulu, baru GROUP BY.

🔍 **Di balik layar: dua pekerja membaca bersamaan**
Kata *Parallel*, *Gather*, dan *Workers Planned: 1* artinya PostgreSQL membagi pekerjaan. Proses utama dan satu proses pembantu (*worker*) masing-masing membaca sebagian tabel. Setiap proses menghitung sendiri (*Partial*), lalu hasilnya digabung (*Gather*) dan dijumlahkan (*Finalize*). PostgreSQL baru memakai cara ini bila tabelnya cukup besar. Tabel latihan di section sebelumnya tidak pernah mendapatkannya.

### 2.4 Jenis node yang paling sering muncul

Kamu tidak perlu menghafal semuanya. Kenali yang bertanda ★.

| Node | Arti | Biasanya pertanda |
| --- | --- | --- |
| ★ `Seq Scan` | membaca seluruh tabel | wajar untuk tabel kecil atau saat mengambil sebagian besar baris; **mencurigakan** bila mencari sedikit baris di tabel besar |
| ★ `Index Scan` | menelusuri index, lalu mengambil baris dari tabel | bagus untuk sedikit baris |
| ★ `Index Only Scan` | menjawab langsung dari index, tanpa membuka tabel | sangat bagus (Bab 5.4) |
| ★ `Bitmap Index Scan` + `Bitmap Heap Scan` | kumpulkan alamat baris dari index, lalu baca halaman tabel secara berurutan | jumlah baris menengah, atau gabungan beberapa index |
| `Parallel Seq Scan` + `Gather` | Seq Scan yang dikerjakan beberapa proses | tabel besar tanpa index yang cocok |
| `Nested Loop` | JOIN: untuk setiap baris kiri, cari pasangannya di kanan | bagus bila sisi kiri kecil dan sisi kanan punya index |
| `Hash Join` | JOIN: buat tabel hash dari satu sisi, cocokkan sisi lain | JOIN tabel besar dengan `=` |
| `Merge Join` | JOIN: gabungkan dua input yang sudah terurut | input sudah terurut atau punya index |
| `HashAggregate` / `GroupAggregate` | GROUP BY | |
| `Sort` | mengurutkan | ORDER BY; mahal bila datanya besar |
| `Limit` | memotong hasil | LIMIT |

Algoritma JOIN yang sama (nested loop, hash, merge) sudah kamu temui sekilas di [Section 4](/learn/sql/join).

### 2.5 EXPLAIN ANALYZE: menjalankan dan mengukur

`EXPLAIN` hanya **memperkirakan**. `EXPLAIN ANALYZE` **benar-benar menjalankan** query, lalu menampilkan rencana beserta **waktu dan jumlah baris yang sebenarnya**.

```sql
EXPLAIN ANALYZE
SELECT * FROM transaksi_besar WHERE customer_id = 123;
```

Hasilnya:

```
Seq Scan on transaksi_besar  (cost=0.00..4562.00 rows=10 width=50)
                             (actual time=0.024..14.738 rows=10 loops=1)
  Filter: (customer_id = 123)
  Rows Removed by Filter: 199990
Planning Time: 0.052 ms
Execution Time: 14.759 ms
```

| Bagian baru | Arti |
| --- | --- |
| `actual time=0.024..14.738` | waktu sebenarnya dalam **milidetik**: sampai baris pertama `..` sampai selesai |
| `rows=10` (di bagian actual) | jumlah baris **sebenarnya** |
| `loops=1` | berapa kali langkah ini dijalankan; di dalam Nested Loop bisa ratusan kali |
| `Rows Removed by Filter: 199990` | baris yang dibaca lalu dibuang |
| `Execution Time` | total waktu menjalankan query |

`Rows Removed by Filter: 199990` adalah petunjuk paling jelas di rencana ini. PostgreSQL membaca 200.000 baris untuk mendapatkan 10. Angka besar di sini hampir selalu berarti **kandidat index**. Kita memperbaikinya di Bab 3.

**Opsi BUFFERS** menunjukkan berapa halaman yang disentuh: dari memori (`shared hit`) atau dari disk (`read`). Jumlah halaman lebih stabil daripada waktu, karena tidak bergantung pada seberapa sibuk komputermu.

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM transaksi_besar WHERE customer_id = 123;
-- ...
--   Rows Removed by Filter: 199990
--   Buffers: shared hit=2062
```

`shared hit=2062`: ini angka dari Bab 1.1. Seluruh tabel dibaca.

### 2.6 Perkiraan vs kenyataan

Bandingkan `rows` perkiraan dengan `rows` sebenarnya. Kalau selisihnya jauh, optimizer bekerja dengan informasi yang salah dan bisa memilih rencana yang buruk.

Kami mencobanya. Tabel latihan kami matikan dari perawatan otomatis, lalu kami tambahkan 50.000 transaksi berstatus baru, `refund`, tanpa menjalankan `ANALYZE`:

```
Index Scan using idx_trx_status on transaksi_besar  (cost=0.29..5.62 rows=1 width=50)
                                                     (actual time=0.019..5.108 rows=50000 loops=1)
```

Optimizer mengira hanya **1** baris. Kenyataannya **50.000**. Statistiknya belum pernah melihat status `refund`. Setelah `ANALYZE transaksi_besar;`, perkiraannya menjadi `rows=50458`, dekat dengan kenyataan, dan rencananya berganti ke Bitmap Heap Scan.

Statistik berasal dari sampel acak yang diperbarui oleh `ANALYZE`. PostgreSQL menjalankannya otomatis secara berkala lewat *autovacuum*. Tapi setelah memasukkan atau mengubah data dalam jumlah besar, jalankan sendiri:

```sql
ANALYZE transaksi_besar;
```

⚠️ **Jebakan: EXPLAIN ANALYZE pada INSERT, UPDATE, DELETE.** Karena `EXPLAIN ANALYZE` benar-benar menjalankan perintahnya, memakainya pada UPDATE atau DELETE **benar-benar mengubah data**. Pakai kebiasaan dari [Section 8](/learn/sql/modifying-data): bungkus dengan transaksi, lalu batalkan.

```sql
BEGIN;
EXPLAIN ANALYZE
DELETE FROM transaksi_besar WHERE status = 'batal';
-- Delete on transaksi_besar (actual time=12.414..12.416 rows=0 loops=1)
--   ->  Seq Scan on transaksi_besar (actual ... rows=2000 loops=1)
--         Filter: (status = 'batal'::text)
--         Rows Removed by Filter: 198000
ROLLBACK;

SELECT COUNT(*) FROM transaksi_besar WHERE status = 'batal';
-- 2000, tidak ada yang terhapus
```

⚠️ **Jebakan: waktu pertama selalu lebih lambat.** Jalankan query yang sama dua kali, dan yang kedua biasanya lebih cepat. Halaman yang dibaca pertama kali disimpan di **cache** memori. Saat membandingkan sebelum dan sesudah, jalankan setiap versi beberapa kali, atau bandingkan jumlah halaman dengan BUFFERS.

> 📌 **Wajib ingat (Bab 2)**
> ```sql
> EXPLAIN SELECT ...;                       -- rencana + perkiraan, tidak dijalankan
> EXPLAIN ANALYZE SELECT ...;               -- dijalankan + waktu dan baris sebenarnya
> EXPLAIN (ANALYZE, BUFFERS) SELECT ...;    -- + jumlah halaman yang disentuh
> BEGIN; EXPLAIN ANALYZE UPDATE ...; ROLLBACK;
> ANALYZE nama_tabel;                       -- segarkan statistik
> ```
> - Baca rencana **dari dalam ke luar**.
> - **Cost** = angka relatif untuk membandingkan, **bukan waktu**.
> - Tanda masalah: **Seq Scan** di tabel besar untuk sedikit baris, **Rows Removed by Filter** yang besar, perkiraan rows yang **jauh** dari actual rows.
> - **EXPLAIN ANALYZE menjalankan query.** DML dibungkus BEGIN dan ROLLBACK.

## Bab 3: Index B-tree

### 3.1 Cara kerja B-tree

Jenis index bawaan PostgreSQL, dan hampir semua database, adalah *B-tree* (pohon seimbang). Kamu tidak perlu memahami algoritmanya. Cukup gambaran ini:

```
                        [ 10000 | 20000 ]                     ← akar
              /                 |                  \
   [ 2500 | 5000 | 7500 ]   [ ... ]         [ ... | 17500 ]    ← cabang
      /    |    \
 [1,1,1,...,2,2,2...]  ...                                     ← daun: nilai terurut + alamat baris
```

- **Daun** berisi semua nilai kolom yang sudah **terurut**, masing-masing dengan alamat barisnya di tabel.
- **Cabang dan akar** berisi penunjuk jalan: "kurang dari 10000 ke kiri, sisanya ke kanan".
- Mencari satu nilai cukup turun dari akar ke daun.

Bayangkan mencari kata "rumah" di kamus. Kamu tidak membaca dari halaman pertama. Kamu membuka sekitar huruf R, lalu menyempit ke "ru", lalu ke "rum". B-tree melakukan hal yang sama secara sistematis.

Karena daunnya **terurut**, B-tree cepat untuk mencari nilai yang persis sama, dan juga untuk **rentang** dan **urutan**.

🔍 **Di balik layar: pohonnya pendek sekali**
Ekstensi `pageinspect` bisa memperlihatkan tinggi pohon sebuah index:

```sql
CREATE EXTENSION IF NOT EXISTS pageinspect;
SELECT level FROM bt_metap('transaksi_besar_pkey');
-- 2
```

Ekstensi ini butuh hak akses penuh. Di Supabase, kamu mungkin tidak bisa memasangnya; cukup ikuti hasil kami. `level` 2 artinya ada dua tingkat di atas daun: akar, satu tingkat cabang, lalu daun. Jadi untuk menemukan satu `id` di antara 200.000 baris, PostgreSQL hanya membaca **tiga halaman index**. Satu tingkat tambahan bisa menampung ratusan kali lipat lebih banyak baris. Itulah kenapa index tetap cepat walau tabelnya tumbuh menjadi jutaan baris.

### 3.2 Apa yang dipercepat B-tree

| Operasi | Contoh | Dibantu B-tree? |
| --- | --- | --- |
| Sama dengan | `WHERE customer_id = 123` | Ya |
| Rentang | `WHERE created_at >= '2025-01-01'`, `BETWEEN`, `<`, `>` | Ya |
| Daftar | `WHERE customer_id IN (1, 2, 3)` | Ya |
| IS NULL | `WHERE kolom IS NULL` | Ya |
| Urutan | `ORDER BY created_at DESC LIMIT 10` | Ya, tanpa Sort |
| Awalan teks | `WHERE email LIKE 'User1%'` | Hanya dengan pengaturan khusus (Bab 4.3) |
| Tidak sama dengan | `WHERE status <> 'selesai'` | Biasanya tidak |
| Akhiran atau tengah teks | `WHERE email LIKE '%Mail.com'` | Tidak |

### 3.3 Membuat index dan membuktikan hasilnya

**Bentuk penulisan:**

```sql
CREATE INDEX nama_index ON nama_tabel (kolom);
```

Nama yang umum dipakai: `idx_<tabel>_<kolom>`. Nama yang jelas memudahkanmu saat membaca rencana dan saat menghapus index.

**Contoh.** Kita sudah punya hasil "sebelum" di Bab 2.5: Seq Scan, 199.990 baris dibuang, 2.062 halaman, 14,7 ms. Sekarang buat index-nya:

```sql
CREATE INDEX idx_trx_customer ON transaksi_besar (customer_id);

EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM transaksi_besar WHERE customer_id = 123;
```

Hasilnya:

```
Bitmap Heap Scan on transaksi_besar  (cost=4.37..42.41 rows=10 width=50)
                                     (actual time=0.045..0.062 rows=10 loops=1)
  Recheck Cond: (customer_id = 123)
  Heap Blocks: exact=10
  Buffers: shared hit=10 read=2
  ->  Bitmap Index Scan on idx_trx_customer  (cost=0.00..4.37 rows=10 width=0)
                                             (actual time=0.037..0.037 rows=10 loops=1)
        Index Cond: (customer_id = 123)
        Buffers: shared read=2
Execution Time: 0.082 ms
```

| | Sebelum | Sesudah |
| --- | --- | --- |
| Langkah | Seq Scan | Bitmap Index Scan + Bitmap Heap Scan |
| Syarat diperiksa | `Filter` di setiap baris | `Index Cond` di index |
| Baris dibuang | 199.990 | 0 |
| Halaman disentuh | 2.062 | 12 |
| Waktu | 14,7 ms | 0,08 ms |

Yang perlu kamu perhatikan:

- **Seq Scan** berganti menjadi langkah yang memakai `idx_trx_customer`. Kadang optimizer memilih **Index Scan** biasa. Keduanya sama-sama memakai index.
- `Filter` berganti menjadi `Index Cond`: syaratnya kini diselesaikan **di dalam index**.
- Halaman yang disentuh turun dari 2.062 menjadi 12. Dua halaman index, sepuluh halaman tabel tempat 10 baris itu berada.
- Waktunya turun sekitar 180 kali. Angka di komputermu akan berbeda, tapi selisih ratusan kali lipat untuk kasus seperti ini wajar.

### 3.4 Selektivitas: kapan index layak dipakai

Index paling membantu ketika query mengambil **sedikit** baris dari tabel besar. Ukuran ini disebut **selektivitas**. Makin sedikit baris yang cocok, makin selektif syaratnya, makin besar manfaat index.

Buat index pada status, lalu bandingkan tiga query:

```sql
CREATE INDEX idx_trx_status ON transaksi_besar (status);

EXPLAIN ANALYZE SELECT * FROM transaksi_besar WHERE status = 'batal';    -- 1%
EXPLAIN ANALYZE SELECT * FROM transaksi_besar WHERE status = 'proses';   -- 9%
EXPLAIN ANALYZE SELECT * FROM transaksi_besar WHERE status = 'selesai';  -- 90%
```

Hasil di PostgreSQL 16:

| Query | Baris cocok | Rencana | Waktu |
| --- | --- | --- | --- |
| `status = 'batal'` | 2.000 (1%) | Index Scan | 1,6 ms |
| `status = 'proses'` | 18.000 (9%) | Bitmap Index Scan + Bitmap Heap Scan | 5,3 ms |
| `status = 'selesai'` | 180.000 (90%) | **Seq Scan**, index diabaikan | 24,0 ms |

Untuk `selesai`, optimizer tidak salah. Hampir semua halaman tetap harus dibaca. Menelusuri index lalu meloncat-loncat ke tabel justru lebih mahal daripada membaca tabel dari awal sampai akhir.

🔍 **Di balik layar: index dipakai, tapi seluruh tabel tetap dibaca**
Lihat lebih dekat rencana untuk `proses`:

```
Bitmap Heap Scan on transaksi_besar  (actual time=0.796..4.744 rows=18000 loops=1)
  Recheck Cond: (status = 'proses'::text)
  Heap Blocks: exact=2062
  ->  Bitmap Index Scan on idx_trx_status  (actual time=0.533..0.534 rows=18000 loops=1)
```

`Heap Blocks: exact=2062`. Index-nya dipakai, tapi PostgreSQL tetap membuka **semua 2.062 halaman** tabel. Penyebabnya: transaksi `proses` tersebar merata, satu di setiap sepuluh baris. Setiap halaman berisi sekitar sembilan transaksi `proses`, jadi tidak ada halaman yang bisa dilewati. Index membantu menemukan **baris**, tapi yang mahal adalah membaca **halaman**. Selektivitas 9% terdengar kecil, tapi bagi tabel ini sama saja dengan "semua halaman".

Pelajarannya: tulisan "memakai index" di rencana belum tentu berarti hemat. Lihat jumlah halamannya.

Akibat praktisnya:

- Index pada kolom dengan **sedikit nilai berbeda yang tersebar merata** (jenis kelamin, kolom boolean) jarang berguna untuk mencari nilai yang umum.
- Index pada kolom dengan **banyak nilai berbeda** (id pelanggan, email, nomor pesanan) hampir selalu berguna.
- Untuk kolom timpang seperti status, index berguna untuk nilai yang **jarang**. Partial index (Bab 6.2) lebih cocok lagi untuk kasus ini.

### 3.5 Index otomatis dan index yang sering terlupa

| Constraint | Index dibuat otomatis? |
| --- | --- |
| `PRIMARY KEY` | **Ya** (unique index) |
| `UNIQUE` | **Ya** (unique index) |
| `FOREIGN KEY` | **Tidak**, di PostgreSQL |

⚠️ **Jebakan: kolom foreign key tidak otomatis punya index di PostgreSQL.** Padahal kolom seperti `orders.employee_id` hampir selalu dipakai untuk JOIN, dan untuk pemeriksaan saat baris induknya dihapus. Kolom penghubung tanpa index adalah salah satu penyebab paling umum JOIN dan DELETE yang lambat. Kebiasaan yang baik: **buat index untuk setiap kolom penghubung antar tabel**, kecuali tabelnya sangat kecil.

```sql
CREATE INDEX idx_orders_employee ON orders (employee_id);
```

Di data latihan kita, `orders.employee_id` sengaja dibuat tanpa constraint foreign key (ingat pesanan 106 milik karyawan 9 yang tidak ada di [Section 4](/learn/sql/join)). Kolom itu tetap kolom penghubung, dan tetap layak diberi index. MySQL dengan InnoDB membuat index untuk foreign key secara otomatis. Perbedaan ini sering mengejutkan orang yang pindah dari MySQL ke PostgreSQL.

> 📌 **Wajib ingat (Bab 3)**
> ```sql
> CREATE INDEX idx_tabel_kolom ON tabel (kolom);
> DROP INDEX idx_tabel_kolom;
> ```
> - B-tree = **pohon terurut** yang pendek: cepat untuk `=`, rentang, IN, dan ORDER BY.
> - Tanda berhasil: **Seq Scan → Index/Bitmap Scan**, **Filter → Index Cond**, halaman turun.
> - Index berguna untuk syarat yang **selektif**. Untuk sebagian besar tabel, Seq Scan bisa lebih murah.
> - "Memakai index" belum tentu hemat: lihat **Heap Blocks** dan **Buffers**.
> - PRIMARY KEY dan UNIQUE otomatis punya index. **Kolom penghubung tidak**: buat sendiri.

## Bab 4: Ketika index tidak dipakai

Rekan kerja datang dengan keluhan: "Index sudah dibuat, tapi query-nya tetap lambat." Ini salah satu situasi yang paling sering kamu temui. Buku *Use The Index, Luke* karya Markus Winand membahasnya panjang lebar. Bab tentang WHERE di buku itu menekankan bahwa WHERE yang ditulis tanpa memikirkan index adalah sumber utama query lambat.

### 4.1 Fungsi pada kolom

```sql
CREATE INDEX idx_trx_email ON transaksi_besar (email);

-- 1. Memakai index
EXPLAIN ANALYZE SELECT * FROM transaksi_besar WHERE email = 'User123@Mail.com';

-- 2. Tidak memakai index
EXPLAIN ANALYZE SELECT * FROM transaksi_besar WHERE LOWER(email) = 'user123@mail.com';
```

Hasilnya:

| Query | Rencana | Waktu |
| --- | --- | --- |
| `email = 'User123@Mail.com'` | Bitmap Index Scan on `idx_trx_email` | 0,11 ms |
| `LOWER(email) = 'user123@mail.com'` | Parallel Seq Scan, 99.995 baris dibuang per proses | 45,7 ms |

**Kenapa?** `idx_trx_email` berisi nilai `email` apa adanya, terurut. Query kedua mencari berdasarkan `LOWER(email)`, nilai yang **tidak ada** di index. PostgreSQL harus menghitung `LOWER()` untuk setiap baris, jadi ia kembali membaca seluruh tabel.

Hal yang sama berlaku untuk perhitungan:

```sql
WHERE amount * 2 > 29000     -- tidak memakai index pada amount
WHERE amount > 14500         -- memakai index: kolomnya dibiarkan "telanjang"
```

Kami mencobanya dengan index pada `amount`. Versi pertama menghasilkan Seq Scan. Versi kedua memakai Bitmap Index Scan. Keduanya mengembalikan 9.800 baris yang sama.

**Perbaikan 1: pindahkan perhitungan ke sisi nilai.** Kolomnya dibiarkan tanpa fungsi, seperti contoh di atas.

**Perbaikan 2: buat *expression index*,** yaitu index dari hasil sebuah fungsi:

```sql
CREATE INDEX idx_trx_email_lower ON transaksi_besar (LOWER(email));
ANALYZE transaksi_besar;
-- WHERE LOWER(email) = 'user123@mail.com' sekarang memakai index ini: 0,08 ms
```

⚠️ **Jebakan: ekspresinya harus persis sama.** Index `LOWER(email)` tidak membantu `UPPER(email)`, juga tidak membantu `LOWER(TRIM(email))`. Kami mencobanya: dengan `LOWER(TRIM(email))`, rencananya kembali menjadi Parallel Seq Scan.

### 4.2 Tanggal: jangan potong kolomnya

Ini kasus yang paling sering terjadi di laporan. Buat index pada `created_at`, lalu bandingkan dua cara menghitung transaksi tanggal 1 Maret 2025:

```sql
CREATE INDEX idx_trx_created ON transaksi_besar (created_at);

-- Tidak memakai index
SELECT COUNT(*) FROM transaksi_besar WHERE created_at::date = '2025-03-01';

-- Memakai index: rentang setengah terbuka
SELECT COUNT(*) FROM transaksi_besar
WHERE created_at >= '2025-03-01' AND created_at < '2025-03-02';
```

| Query | Rencana | Waktu |
| --- | --- | --- |
| `created_at::date = '2025-03-01'` | Parallel Seq Scan | 18,4 ms |
| `created_at >= ... AND created_at < ...` | Bitmap Index Scan on `idx_trx_created` | 0,45 ms |

`EXTRACT(YEAR FROM created_at) = 2025` dan `DATE(created_at) = ...` bernasib sama dengan versi pertama. Inilah alasan teknis kenapa [Section 2](/learn/sql/where) dan [Section 6](/learn/sql/case-functions) menyarankan rentang setengah terbuka. Selain benar untuk timestamp, pola itu **bisa memakai index**.

Syarat yang bisa memakai index disebut *sargable* (dari *search argument able*). Kalimat yang perlu kamu ingat: **jangan bungkus kolom yang difilter dengan fungsi.**

⚠️ **Jebakan: sargable bukan berarti pasti memakai index.** Kami menulis ulang `EXTRACT(YEAR FROM created_at) = 2025` menjadi rentang setahun penuh. Rencananya tetap Parallel Seq Scan. Penyebabnya Bab 3.4: tahun 2025 mencakup sekitar separuh tabel, jadi membaca seluruh tabel memang lebih murah. Sargable hanya **membuka kemungkinan**. Selektivitas yang memutuskan.

### 4.3 LIKE dengan wildcard

```sql
WHERE email LIKE 'User12%'      -- awalan
WHERE email LIKE '%@Mail.com'   -- akhiran: tidak bisa memakai B-tree
WHERE email LIKE '%123%'        -- tengah: tidak bisa memakai B-tree
```

B-tree terurut berdasarkan karakter dari depan, seperti kamus. Mencari kata yang **diawali** "rum" mudah. Mencari kata yang **diakhiri** "mah" mengharuskanmu membaca seluruh kamus.

Untuk awalan pun ada syaratnya. Dengan index biasa `idx_trx_email`, query `LIKE 'User12%'` di database latihan kami tetap menjadi Seq Scan. PostgreSQL hanya bisa memakai B-tree biasa untuk LIKE bila database memakai *collation* (aturan urutan huruf) `C`. Database kami memakai `C.UTF-8`, dan Supabase memakai `en_US.UTF-8`. Keduanya bukan `C`. Solusinya: index dengan *operator class* khusus.

```sql
CREATE INDEX idx_trx_email_pattern ON transaksi_besar (email text_pattern_ops);
```

🔍 **Di balik layar: LIKE diubah menjadi rentang**
Dengan index `text_pattern_ops`, rencananya berubah:

```
Bitmap Heap Scan on transaksi_besar  (cost=157.88..2343.56 rows=10094 width=50)
  Filter: (email ~~ 'User12%'::text)
  ->  Bitmap Index Scan on idx_trx_email_pattern
        Index Cond: ((email ~>=~ 'User12'::text) AND (email ~<~ 'User13'::text))
```

PostgreSQL menerjemahkan `LIKE 'User12%'` menjadi rentang: "lebih besar atau sama dengan `User12`, dan lebih kecil dari `User13`". Semua teks yang diawali `User12` pasti ada di rentang itu. Inilah inti kenapa awalan bisa memakai index tapi akhiran tidak: awalan bisa diubah menjadi rentang, akhiran tidak.

Untuk pencarian di tengah teks (`'%kata%'`), PostgreSQL menyediakan index GIN dengan ekstensi `pg_trgm`, atau pencarian teks penuh (*full-text search*). Cukup tahu bahwa solusinya ada.

### 4.4 Tipe data yang tidak cocok

Ada dua kemungkinan saat tipe nilai tidak sama dengan tipe kolom.

**Kemungkinan pertama: PostgreSQL menolak.** Kolom `kode` bertipe TEXT dibandingkan dengan angka:

```sql
CREATE TEMP TABLE kode_test (kode TEXT);   -- tabel kecil untuk mencoba
SELECT * FROM kode_test WHERE kode = 123;
-- ERROR:  operator does not exist: text = integer
-- HINT:  No operator matches the given name and argument types.
--        You might need to add explicit type casts.
```

Ini kabar baik: kesalahannya langsung terlihat. Perbaikannya, samakan tipe di sisi nilai: `WHERE kode = '123'`.

**Kemungkinan kedua: PostgreSQL diam-diam mengubah tipe kolom.** Ini yang berbahaya.

```sql
EXPLAIN SELECT * FROM transaksi_besar WHERE customer_id = 123.0;
-- Parallel Seq Scan on transaksi_besar
--   Filter: ((customer_id)::numeric = 123.0)
```

`123.0` bertipe NUMERIC, sedangkan `customer_id` bertipe INT. Supaya bisa dibandingkan, PostgreSQL mengubah **kolomnya** menjadi numeric di setiap baris. Hasilnya sama dengan memakai fungsi pada kolom: index tidak terpakai, tanpa pesan error apa pun. Hal yang sama terjadi pada `customer_id::text = '123'`.

Bandingkan dengan `WHERE customer_id = '123'`. Teks tanpa tipe itu diubah oleh PostgreSQL menjadi INT **sebelum** pencarian, jadi index tetap dipakai. Yang menentukan adalah sisi mana yang diubah: nilai (aman) atau kolom (index mati).

Di aplikasi, masalah ini muncul ketika parameter dikirim dengan tipe berbeda dari kolomnya. Simpan data dengan tipe yang benar sejak awal ([Section 6](/learn/sql/case-functions)), dan kirim parameter dengan tipe yang sama.

### 4.5 OR pada kolom berbeda

```sql
WHERE customer_id = 123 OR email = 'User456@Mail.com'
```

Satu index tidak bisa melayani dua kolom yang dihubungkan OR. Tapi bila **keduanya** punya index, PostgreSQL bisa menggabungkannya:

```
Bitmap Heap Scan on transaksi_besar  (cost=8.88..83.27 rows=20 width=50)
  Recheck Cond: ((customer_id = 123) OR (email = 'User456@Mail.com'::text))
  ->  BitmapOr
        ->  Bitmap Index Scan on idx_trx_customer
        ->  Bitmap Index Scan on idx_trx_email
```

`BitmapOr` menggabungkan alamat baris dari dua index. Begitu salah satu sisi OR tidak bisa memakai index (kami mencobanya dengan `OR amount * 2 = 10000`), seluruh query kembali menjadi Parallel Seq Scan. Satu sisi yang tidak sargable merusak semuanya.

### 4.6 Syarat negatif

`WHERE status <> 'selesai'`, `NOT IN (...)`, dan `NOT LIKE` jarang memakai index dengan baik. "Semua kecuali X" biasanya mencakup sebagian besar tabel. Kami mencobanya:

| Query | Rencana |
| --- | --- |
| `WHERE status <> 'selesai'` | Seq Scan |
| `WHERE status IN ('proses', 'batal')` | Bitmap Index Scan on `idx_trx_status` |

Keduanya mengembalikan baris yang sama. Bila yang kamu cari sebenarnya sekumpulan kecil nilai, tulis secara positif.

### 4.7 Statistik usang dan tabel kecil

- **Statistik usang.** Setelah impor besar, optimizer masih memakai gambaran lama tentang tabelmu (Bab 2.6). Jalankan `ANALYZE`.
- **Tabel kecil.** Tabel `departments` hanya berisi empat baris dan muat dalam **satu halaman**. Seq Scan di sana adalah cara termurah. Melihat Seq Scan di tabel kecil **bukan masalah**. Ini juga alasan contoh di [Section 1](/learn/sql/select) sampai 8 tidak pernah butuh index.

> 📌 **Wajib ingat (Bab 4)**
> - **Jangan bungkus kolom yang difilter dengan fungsi atau perhitungan.** Pindahkan ke sisi nilai, atau buat **expression index** yang ekspresinya persis sama.
> - Tanggal: `created_at >= awal AND created_at < akhir`, **bukan** `::date` atau `EXTRACT(...)`.
> - Sargable hanya membuka kemungkinan. **Selektivitas** tetap menentukan.
> - `LIKE 'abc%'` butuh collation `C` atau `text_pattern_ops`. `LIKE '%abc'` tidak bisa memakai B-tree.
> - Tipe tidak cocok: kalau yang diubah **kolom**, index mati tanpa error.
> - OR antar kolom butuh index di **semua** sisinya. Tulis syarat secara positif.
> - Statistik usang → `ANALYZE`. Seq Scan di tabel kecil itu **normal**.

## Bab 5: Index multikolom

### 5.1 Konsep dan urutan kolom

Index bisa dibuat dari beberapa kolom sekaligus. Isinya diurutkan berdasarkan kolom **pertama**, lalu kolom **kedua** di dalam nilai kolom pertama yang sama, dan seterusnya.

```sql
CREATE INDEX idx_trx_cust_tgl ON transaksi_besar (customer_id, created_at);
```

Bayangkan buku telepon. Isinya diurutkan berdasarkan **nama belakang**, lalu **nama depan**. Mencari "Santoso, Budi" sangat cepat. Mencari semua orang bermarga "Santoso" juga cepat. Tapi mencari semua orang bernama depan "Budi" tanpa tahu marganya mengharuskanmu membaca seluruh buku, karena nama depan hanya terurut **di dalam** setiap marga.

| Query | Memakai `(customer_id, created_at)` dengan baik? |
| --- | --- |
| `WHERE customer_id = 123` | **Ya**: kolom pertama |
| `WHERE customer_id = 123 AND created_at >= '2025-01-01'` | **Ya**: kedua kolom |
| `WHERE customer_id = 123 ORDER BY created_at DESC` | **Ya**: hasil sudah terurut di index, tanpa Sort |
| `WHERE created_at >= '2025-12-01' AND created_at < '2025-12-02'` | **Tidak**: kolom pertama tidak difilter. Index ini tidak terpakai. PostgreSQL memakai `idx_trx_created` dari Bab 4 bila ada; tanpa itu, Parallel Seq Scan |

Aturan ini disebut *leftmost prefix* (awalan paling kiri). Dokumentasi MySQL menyatakan index multikolom hanya bisa dipakai bila syaratnya membentuk awalan paling kiri. PostgreSQL secara teknis masih bisa memakainya tanpa kolom pertama, tapi jauh kurang efisien. Untuk keperluan kerja sehari-hari, anggap aturannya sama: **query harus memfilter kolom paling kiri**.

### 5.2 Memilih urutan kolom

Ada dua pedoman yang paling sering dipakai:

1. **Kolom yang dibandingkan dengan `=` di depan, kolom rentang (`>`, `<`, BETWEEN) di belakang.**
2. **Kolom yang paling sering difilter sendirian di depan.** Kalau aplikasi sering mencari berdasarkan `customer_id` saja, letakkan `customer_id` di depan supaya satu index melayani dua jenis query.

Tutorial Neon tentang index multikolom PostgreSQL juga menyarankan kolom yang paling sering dipakai di WHERE diletakkan di kiri.

🔍 **Di balik layar: urutan terbalik membaca 30 kali lebih banyak**
Kami membandingkan dua index untuk query yang sama:

```sql
SELECT * FROM transaksi_besar
WHERE customer_id = 123 AND created_at >= '2025-06-01';
-- 4 baris
```

| Index | Halaman disentuh | Waktu |
| --- | --- | --- |
| `(created_at, customer_id)`: rentang di depan | 230 | 2,16 ms |
| `(customer_id, created_at)`: `=` di depan | 7 | 0,07 ms |

Keduanya "memakai index". Tapi dengan `created_at` di depan, PostgreSQL harus menyusuri **semua** transaksi sejak Juni 2025 dari semua pelanggan, lalu memilah pelanggan 123. Dengan `customer_id` di depan, ia langsung menuju bagian pelanggan 123, lalu membaca rentang tanggal yang sudah terurut. Ini contoh kedua bahwa "memakai index" belum tentu berarti hemat.

**Index terpisah untuk kolom pertama biasanya berlebihan.** Setelah `(customer_id, created_at)` ada, hapus `idx_trx_customer`:

```sql
DROP INDEX idx_trx_customer;
```

Query `WHERE customer_id = 123` langsung beralih ke `idx_trx_cust_tgl`, tanpa kehilangan kecepatan. Index berlebihan hanya menambah biaya tulis (Bab 7). Contoh-contoh berikutnya di halaman ini berjalan tanpa `idx_trx_customer`.

### 5.3 Index untuk ORDER BY ... LIMIT

Pola "N data terbaru" sangat umum di aplikasi: riwayat transaksi, notifikasi, feed.

```sql
SELECT id, amount, created_at
FROM transaksi_besar
WHERE customer_id = 123
ORDER BY created_at DESC
LIMIT 5;
```

Dengan index `(customer_id)` saja, rencananya:

```
Limit  (actual time=0.151..0.152 rows=5 loops=1)
  ->  Sort  (actual time=0.150..0.150 rows=5 loops=1)
        Sort Key: created_at DESC
        ->  Bitmap Heap Scan on transaksi_besar  (actual ... rows=10 loops=1)
```

Dengan index `(customer_id, created_at)`:

```
Limit  (actual time=0.024..0.034 rows=5 loops=1)
  ->  Index Scan Backward using idx_trx_cust_tgl on transaksi_besar  (actual ... rows=5 loops=1)
        Index Cond: (customer_id = 123)
```

Langkah **Sort** hilang. PostgreSQL langsung menuju data pelanggan 123 yang sudah terurut, membaca lima entri dari ujung (*Backward*), lalu berhenti. B-tree bisa dibaca dari dua arah, jadi satu index melayani ORDER BY ASC maupun DESC.

Untuk pelanggan dengan 10 transaksi, selisihnya kecil. Untuk pelanggan dengan puluhan ribu transaksi, Sort harus mengurutkan semuanya dulu, sedangkan Index Scan tetap hanya membaca lima entri.

### 5.4 Covering index dan Index Only Scan

Biasanya index dipakai untuk menemukan alamat baris, lalu PostgreSQL tetap membuka halaman tabel untuk mengambil kolom lain. Bila **semua kolom yang dibutuhkan query sudah ada di index**, PostgreSQL bisa menjawab langsung dari index tanpa membuka tabel: **Index Only Scan**.

```sql
SELECT customer_id, created_at
FROM transaksi_besar
WHERE customer_id = 123;
```

```
Index Only Scan using idx_trx_cust_tgl on transaksi_besar  (actual ... rows=10 loops=1)
  Index Cond: (customer_id = 123)
  Heap Fetches: 0
  Buffers: shared hit=4
```

Tambahkan satu kolom saja yang tidak ada di index, misalnya `amount`, dan rencananya kembali menjadi Bitmap Heap Scan dengan 13 halaman. PostgreSQL 11 ke atas punya klausa `INCLUDE` untuk menitipkan kolom di index **tanpa** ikut menjadi kunci pengurutan:

```sql
CREATE INDEX idx_trx_cust_tgl_incl
ON transaksi_besar (customer_id, created_at) INCLUDE (amount);
-- SELECT customer_id, created_at, amount ... sekarang Index Only Scan, Heap Fetches: 0
```

🔍 **Di balik layar: kenapa perlu VACUUM**
Perhatikan `Heap Fetches: 0`. Index tidak menyimpan informasi apakah sebuah baris masih berlaku. Ingat dari [Section 8](/learn/sql/modifying-data): UPDATE dan DELETE meninggalkan versi lama baris. Untuk tahu bahwa sebuah halaman bersih dari versi lama, PostgreSQL memakai peta visibilitas (*visibility map*) yang diperbarui oleh `VACUUM`. Kami menjalankan `VACUUM transaksi_besar;` sebelum percobaan ini. Pada tabel yang sangat sering berubah, peta itu sering belum diperbarui, sehingga PostgreSQL tetap harus memeriksa tabel (`Heap Fetches` lebih dari 0).

Ini juga satu alasan lagi untuk **menghindari `SELECT *`**: query yang hanya meminta kolom yang dibutuhkan punya peluang dijawab langsung dari index.

> 📌 **Wajib ingat (Bab 5)**
> ```sql
> CREATE INDEX idx_t_a_b ON t (a, b);
> CREATE INDEX idx_t_a_b_incl ON t (a, b) INCLUDE (c);     -- PostgreSQL 11+
> ```
> - Index multikolom terurut **kolom pertama, lalu kedua di dalamnya**, seperti buku telepon.
> - **Leftmost prefix**: query harus memfilter kolom paling kiri.
> - Urutan: **`=` di depan, rentang di belakang**. Kolom yang sering difilter sendirian di depan.
> - `(a, b)` sudah melayani `WHERE a = ...`. Index `(a)` terpisah biasanya **berlebihan**.
> - `WHERE a = ? ORDER BY b LIMIT n` dengan index `(a, b)`: **tanpa Sort**.
> - Semua kolom ada di index → **Index Only Scan**.

## Bab 6: Jenis index lainnya

### 6.1 Unique index

Unique index sekaligus menjadi aturan: nilainya tidak boleh kembar. PRIMARY KEY dan constraint UNIQUE membuatnya otomatis. Kamu juga bisa membuatnya langsung, termasuk dari ekspresi, seperti saat membersihkan email duplikat di [Section 8](/learn/sql/modifying-data):

```sql
CREATE UNIQUE INDEX idx_kontak_email_unik ON kontak_impor (LOWER(TRIM(email)));
```

Index ini hanya bisa dibuat **setelah** duplikatnya dibersihkan. Kami mencobanya pada data `kontak_impor` yang masih kotor:

```
ERROR:  could not create unique index "idx_kontak_email_unik"
DETAIL:  Key (lower(TRIM(BOTH FROM email)))=(andi@mail.com) is duplicated.
```

Setelah duplikatnya dihapus, index-nya terbentuk, dan email `Budi@mail.com` yang dicoba masuk berikutnya langsung ditolak karena sama dengan `budi@mail.com` yang sudah ada.

### 6.2 Partial index: index untuk sebagian baris

*Partial index* hanya berisi baris yang memenuhi syarat `WHERE` tertentu. Ukurannya jauh lebih kecil dan lebih murah dipelihara.

**Contoh.** Dasbor tim operasional sering menampilkan transaksi **batal** terbaru. Transaksi selesai (90% data) jarang dicari lewat status.

```sql
CREATE INDEX idx_trx_batal_tgl
ON transaksi_besar (created_at)
WHERE status = 'batal';
```

```sql
SELECT id, customer_id, created_at
FROM transaksi_besar
WHERE status = 'batal'
ORDER BY created_at DESC
LIMIT 20;
-- Limit -> Index Scan Backward using idx_trx_batal_tgl, 0,06 ms
```

| Index | Isi | Ukuran |
| --- | --- | --- |
| `idx_trx_status` | 200.000 entri | 1.368 kB |
| `idx_trx_batal_tgl` | 2.000 entri | 64 kB |

Syarat WHERE di query harus **mencakup** syarat partial index. Query `WHERE status = 'proses'` tidak bisa memakai index ini. Kami mencobanya: rencananya kembali ke `idx_trx_status` ditambah Sort.

Kegunaan lain yang sangat umum: index hanya untuk baris yang belum dihapus secara *soft delete* ([Section 8](/learn/sql/modifying-data)):

```sql
CREATE INDEX idx_users_email_aktif ON users (email) WHERE deleted_at IS NULL;
```

### 6.3 Expression index

Sudah kita bahas di Bab 4.1: index dari hasil fungsi, misalnya `(LOWER(email))`. Pakai bila query memang harus memfilter dengan fungsi itu.

### 6.4 Jenis struktur index di PostgreSQL

| Jenis | Cocok untuk | Contoh |
| --- | --- | --- |
| **B-tree** (bawaan) | `=`, rentang, ORDER BY, awalan teks | hampir semua kasus |
| **Hash** | hanya `=` | jarang lebih baik dari B-tree |
| **GIN** | nilai yang berisi banyak elemen: JSONB, array, teks penuh, `LIKE '%kata%'` dengan `pg_trgm` | `WHERE data @> '{"kota": "Jakarta"}'` |
| **GiST** | data geometri, rentang, pencarian kedekatan | lokasi terdekat (PostGIS) |
| **BRIN** | tabel sangat besar yang datanya **berurutan secara alami**, misalnya log yang hanya ditambah | `created_at` di tabel log miliaran baris |

```sql
CREATE INDEX idx_profiles_data ON profiles USING GIN (data);          -- JSONB
CREATE INDEX idx_log_waktu ON log_besar USING BRIN (created_at);      -- data waktu
```

Untuk pekerjaan sehari-hari, kuasai B-tree, dan **kenali** bahwa GIN dipakai untuk JSONB dan pencarian teks, BRIN untuk data waktu yang sangat besar. Kalau kamu memakai Supabase, kamu kemungkinan akan bertemu kolom JSONB. Ingat: B-tree biasa tidak membantu pencarian di **dalam** JSONB.

> 📌 **Wajib ingat (Bab 6)**
> ```sql
> CREATE UNIQUE INDEX ... ON t (kolom);
> CREATE INDEX ... ON t (kolom) WHERE syarat;          -- partial
> CREATE INDEX ... ON t (LOWER(kolom));                -- expression
> CREATE INDEX ... ON t USING GIN (kolom_jsonb);       -- JSONB, teks
> ```
> - **Partial index** = sebagian baris; kecil dan murah. Query harus memuat syaratnya.
> - B-tree untuk hampir semua kasus. **GIN** untuk JSONB, array, teks. **BRIN** untuk data waktu sangat besar.

## Bab 7: Index juga punya harga

### 7.1 Biaya index

Index bukan gratis. Setiap index adalah salinan terurut dari sebagian data, dan salinan itu harus selalu diperbarui.

| Biaya | Penjelasan |
| --- | --- |
| **Menulis lebih lambat** | setiap INSERT menambah entri di **setiap** index tabel itu; UPDATE pada kolom ber-index dan DELETE juga memperbarui index |
| **Ruang disk** | kumpulan index bisa lebih besar dari tabelnya sendiri |
| **Memori cache** | index bersaing dengan data tabel untuk tempat di cache |
| **Perawatan** | index perlu dipelihara (VACUUM, kadang REINDEX) |

Makalah Codd tahun 1970 sudah menyebut hal yang sama: index mempercepat sebagian query, tapi memperlambat penambahan dan penghapusan.

🔍 **Di balik layar: enam index, enam kali lebih lambat**
Kami memasukkan 200.000 baris yang sama ke dua tabel kosong. Tabel pertama tanpa index. Tabel kedua dengan enam index: `customer_id`, `status`, `email`, `LOWER(email)`, `(customer_id, created_at)`, dan `amount`.

| Tabel | Waktu INSERT 200.000 baris |
| --- | --- |
| Tanpa index | 0,64 detik |
| Dengan enam index | 3,84 detik |

Dan ukurannya: tabelnya 16 MB, keenam index-nya **22 MB**. Index-nya lebih besar dari datanya.

Akibatnya, jangan membuat index "untuk berjaga-jaga" di setiap kolom. Tabel yang sangat sering ditulis (log, event, transaksi) dengan terlalu banyak index akan melambat saat menulis. Buat index berdasarkan **query yang benar-benar sering dijalankan**.

### 7.2 Menemukan index yang tidak dipakai

PostgreSQL mencatat berapa kali setiap index dipakai:

```sql
SELECT relname      AS tabel,
       indexrelname AS index,
       idx_scan     AS dipakai
FROM pg_stat_user_indexes
ORDER BY idx_scan ASC;
```

Index dengan `idx_scan = 0` setelah aplikasi berjalan cukup lama adalah kandidat untuk dihapus, **kecuali** index itu menjaga aturan (PRIMARY KEY, UNIQUE), atau dipakai laporan yang jarang tapi penting, misalnya laporan akhir bulan.

⚠️ **Jebakan: angkanya tidak langsung bertambah.** Saat kami mencoba, `idx_trx_cust_tgl` tercatat 0 kali dipakai, padahal baru saja dipakai beberapa kali. Beberapa saat kemudian angkanya menjadi 5. PostgreSQL mengirim catatan pemakaian secara berkala, tidak seketika. Jangan memutuskan menghapus index dari satu pengamatan sesaat.

### 7.3 Membuat index di tabel yang sedang dipakai

`CREATE INDEX` biasa **mengunci tabel dari penulisan** selama index dibuat. Di tabel besar yang sedang dipakai aplikasi, semua INSERT dan UPDATE bisa menunggu beberapa menit.

```sql
CREATE INDEX CONCURRENTLY idx_trx_amount ON transaksi_besar (amount);
```

`CONCURRENTLY` membangun index tanpa memblokir penulisan. Gantinya, prosesnya lebih lama dan **tidak bisa dijalankan di dalam transaksi** ([Section 8](/learn/sql/modifying-data)). Kalau gagal di tengah jalan, ia meninggalkan index yang tidak valid, yang harus dihapus lalu dibuat ulang. Di production, ini cara yang hampir selalu dipakai.

> 📌 **Wajib ingat (Bab 7)**
> - Index **mempercepat baca, memperlambat tulis**, dan memakan ruang.
> - Buat index berdasarkan **query yang sering dijalankan**, bukan untuk semua kolom.
> - Cari index yang tak terpakai: `pg_stat_user_indexes` (`idx_scan = 0`), amati cukup lama.
> - Production: **`CREATE INDEX CONCURRENTLY`**, di luar transaksi.

## Bab 8: Menulis query yang efisien

Index hanya separuh cerita. Cara menulis query sama pentingnya. Bab ini merangkum kebiasaan yang mencegah query lambat sejak awal.

### 8.1 Ambil hanya yang dibutuhkan

```sql
-- Kurang baik
SELECT * FROM transaksi_besar WHERE customer_id = 123;

-- Lebih baik
SELECT id, amount, created_at FROM transaksi_besar WHERE customer_id = 123;
```

Lebih sedikit kolom berarti lebih sedikit data yang dibaca dan dikirim lewat jaringan, dan membuka peluang Index Only Scan (Bab 5.4).

### 8.2 Filter yang sargable

Ringkasan Bab 4 dalam satu tabel:

| Tidak bisa memakai index | Bisa memakai index |
| --- | --- |
| `WHERE LOWER(email) = 'x'` tanpa expression index | `WHERE email = 'X'`, atau buat index `(LOWER(email))` |
| `WHERE created_at::date = '2025-03-01'` | `WHERE created_at >= '2025-03-01' AND created_at < '2025-03-02'` |
| `WHERE amount * 2 > 29000` | `WHERE amount > 14500` |
| `WHERE email LIKE '%@Mail.com'` | `WHERE email LIKE 'User1%'` dengan `text_pattern_ops` |
| `WHERE customer_id = 123.0` | `WHERE customer_id = 123` |

### 8.3 Pagination: OFFSET besar itu lambat

```sql
-- Halaman ke-5001, 20 baris per halaman
SELECT id, amount, created_at
FROM transaksi_besar
ORDER BY created_at DESC, id DESC
LIMIT 20 OFFSET 100000;
```

OFFSET tidak "melompat". PostgreSQL tetap **membaca lalu membuang** 100.000 baris pertama sebelum mengambil 20. Makin jauh halamannya, makin lambat. Di [Section 1](/learn/sql/select), kami mengajarkan OFFSET karena paling mudah dipahami. Untuk data besar ada cara yang jauh lebih cepat.

**Keyset pagination.** Alih-alih "lewati 100.000 baris", katakan "**lanjutkan dari baris terakhir yang sudah ditampilkan**". Aplikasi menyimpan `created_at` dan `id` dari baris terakhir halaman sebelumnya:

```sql
-- Halaman berikutnya: lanjut setelah baris terakhir halaman sebelumnya
SELECT id, amount, created_at
FROM transaksi_besar
WHERE (created_at, id) < (:tgl_terakhir, :id_terakhir)
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

🔍 **Di balik layar: 100.020 baris dibaca vs 20 baris dibaca**
Dengan index `(created_at, id)` (`CREATE INDEX idx_trx_tgl_id ON transaksi_besar (created_at, id);`), kami menjalankan keduanya untuk halaman yang sama:

| Cara | Baris dibaca dari index | Halaman disentuh | Waktu |
| --- | --- | --- | --- |
| `LIMIT 20 OFFSET 100000` | 100.020 | 100.788 | 38,4 ms |
| Keyset `WHERE (created_at, id) < (...)` | 20 | 23 | 0,18 ms |

Kami juga memeriksa bahwa kedua cara mengembalikan **20 baris yang persis sama**. Kecepatan keyset sama untuk halaman 1 maupun halaman 5.000, karena PostgreSQL langsung menuju posisi itu di index, lalu membaca 20 entri.

Perbandingan `(created_at, id) < (..., ...)` disebut *row comparison*. `id` disertakan sebagai penentu urutan saat `created_at` sama (prinsip dari [Section 1](/learn/sql/select)), supaya tidak ada baris yang terlewat atau terulang di perbatasan halaman.

Kekurangannya: kamu tidak bisa langsung melompat ke "halaman 4.999". Keyset cocok untuk tombol "berikutnya" dan *infinite scroll*, yang memang paling umum di aplikasi sekarang. *Use The Index, Luke* membahas teknik ini secara mendalam.

### 8.4 Masalah N+1

Ini masalah performa paling umum di aplikasi backend yang memakai ORM.

**Masalahnya.** Aplikasi mengambil daftar 100 pelanggan (1 query), lalu untuk **setiap** pelanggan mengambil transaksinya (100 query). Totalnya **101 query**:

```
SELECT * FROM customers WHERE id <= 100;                 -- 1 query
SELECT * FROM transaksi_besar WHERE customer_id = 1;     -- lalu 100 query ini,
SELECT * FROM transaksi_besar WHERE customer_id = 2;     -- satu per pelanggan
...
SELECT * FROM transaksi_besar WHERE customer_id = 100;
```

Setiap query mungkin cepat, beberapa milidetik saja. Tapi 100 kali bolak-balik antara aplikasi dan database menjumlahkan waktu tunggu jaringan dan membebani server.

**Perbaikannya:** ambil semuanya dalam satu atau dua query.

```sql
-- Dua query: ambil pelanggan, lalu semua transaksinya sekaligus
SELECT * FROM transaksi_besar WHERE customer_id IN (1, 2, 3, ..., 100);

-- Atau satu query dengan JOIN dan agregasi, bila yang dibutuhkan ringkasan
SELECT c.id, c.nama, COUNT(t.id) AS jumlah
FROM customers c
JOIN transaksi_besar t ON t.customer_id = c.id
WHERE c.id <= 100
GROUP BY c.id, c.nama;
```

🔍 **Di balik layar: database juga melakukan "loop", tapi di dalam**
Rencana query JOIN di atas:

```
GroupAggregate  (actual time=0.047..0.835 rows=100 loops=1)
  ->  Nested Loop  (actual time=0.016..0.721 rows=1000 loops=1)
        ->  Index Scan using customers_pkey on customers c  (actual ... rows=100 loops=1)
        ->  Index Scan using idx_trx_cust_tgl on transaksi_besar t  (actual ... rows=10 loops=100)
              Index Cond: (customer_id = c.id)
```

Perhatikan `loops=100`. PostgreSQL juga mencari transaksi untuk setiap pelanggan, seratus kali. Bedanya, semuanya terjadi **di dalam** database, memakai index, tanpa bolak-balik lewat jaringan. Seluruh query selesai dalam 0,9 ms. Itulah kenapa satu JOIN hampir selalu lebih cepat daripada seratus query kecil, walaupun pekerjaannya mirip.

Di Prisma, N+1 biasanya muncul saat query dipanggil di dalam loop (`for ... await prisma.transaksi.findMany(...)`). Memakai `include`, atau satu `findMany` dengan `where: { customerId: { in: [...] } }`, membuat ORM mengambil data relasi sekaligus. Menyalakan log query di ORM adalah cara tercepat melihat apakah aplikasimu mengirim ratusan query untuk satu halaman.

### 8.5 Kebiasaan lain

| Kebiasaan | Alasan | Section terkait |
| --- | --- | --- |
| Pakai **EXISTS** untuk "punya / tidak punya" | berhenti di kecocokan pertama, tidak menggandakan baris | 5 |
| **Agregasi dulu, baru JOIN** ke sisi "banyak" | mengurangi baris yang di-JOIN dan mencegah angka berlipat | 4, 5 |
| **UNION ALL** bila duplikat tidak masalah | UNION harus mengurutkan atau meng-hash untuk membuang duplikat | 5 |
| **Index setiap kolom penghubung** | JOIN dan DELETE induk jauh lebih cepat | 9 (Bab 3.5) |
| **LIMIT** saat menjelajah data | tidak membaca jutaan baris hanya untuk melihat contoh | 1 |
| Jangan menambal angka berlipat dengan **DISTINCT** | DISTINCT menyembunyikan JOIN yang salah sambil menambah kerja | 4 |
| UPDATE dan DELETE besar **dicicil** | transaksi pendek, kunci tidak lama | 8 |
| `COUNT(*)` di tabel sangat besar itu mahal | PostgreSQL harus memeriksa baris untuk menghitung dengan tepat; untuk angka perkiraan, pakai `reltuples` di `pg_class` | |

> 📌 **Wajib ingat (Bab 8)**
> - **SELECT kolom yang dibutuhkan**, bukan `SELECT *`.
> - Filter **sargable**: kolom tanpa fungsi, tipe yang sama.
> - **OFFSET besar lambat.** Pakai **keyset pagination**: `WHERE (tgl, id) < (:tgl, :id) ORDER BY tgl DESC, id DESC LIMIT n`.
> - **N+1** = 1 query + N query di dalam loop. Ganti dengan `IN (...)` atau JOIN.
> - EXISTS, agregasi sebelum JOIN, UNION ALL, index pada kolom penghubung.

## Bab 9: Alur diagnosis query lambat

Suatu hari ada laporan: "Halaman riwayat transaksi lambat." Ikuti langkah ini.

| Langkah | Yang dilakukan | Alat |
| --- | --- | --- |
| 1. **Temukan** query yang lambat | cari query yang paling lama atau paling sering dijalankan | log query lambat, ekstensi `pg_stat_statements`, laporan performa query di dasbor Supabase |
| 2. **Ukur** | jalankan query yang sama dengan nilai parameter nyata | `EXPLAIN (ANALYZE, BUFFERS)`, DML dibungkus BEGIN dan ROLLBACK |
| 3. **Baca rencananya** | cari langkah termahal: Seq Scan di tabel besar, Rows Removed besar, Sort besar, perkiraan rows yang meleset jauh | Bab 2 |
| 4. **Cari penyebab** | index tidak ada? index ada tapi tidak dipakai (fungsi, tipe, LIKE)? urutan kolom salah? statistik usang? query memang mengambil terlalu banyak? N+1? | Bab 3-8 |
| 5. **Perbaiki satu hal** | tambah atau ubah index, tulis ulang WHERE, ANALYZE, ganti pagination, ubah pola akses di aplikasi | |
| 6. **Ukur ulang** | bandingkan sebelum dan sesudah dengan alat yang sama | `EXPLAIN (ANALYZE, BUFFERS)` |
| 7. **Periksa dampak lain** | apakah index baru memperlambat INSERT? berapa ukurannya? | `pg_stat_user_indexes`, `pg_relation_size` |

Prinsip terpenting: **ukur dulu, baru perbaiki**. Menebak lalu menambah index sembarangan sering tidak membantu, dan selalu menambah biaya tulis. Perbaiki **satu hal** setiap kali, supaya kamu tahu perubahan mana yang benar-benar membantu.

## Bab 10: Ringkasan satu halaman

### Perintah inti

```sql
-- Melihat rencana
EXPLAIN SELECT ...;
EXPLAIN (ANALYZE, BUFFERS) SELECT ...;
BEGIN; EXPLAIN ANALYZE DELETE ...; ROLLBACK;

-- Statistik
ANALYZE tabel;

-- Index
CREATE INDEX idx_t_a ON t (a);
CREATE INDEX idx_t_a_b ON t (a, b);                  -- multikolom: = dulu, rentang kemudian
CREATE INDEX idx_t_a_b ON t (a, b) INCLUDE (c);      -- covering
CREATE INDEX idx_t_lower ON t (LOWER(email));        -- expression
CREATE INDEX idx_t_pola ON t (email text_pattern_ops);         -- LIKE 'awalan%'
CREATE INDEX idx_t_partial ON t (b) WHERE status = 'batal';    -- partial
CREATE UNIQUE INDEX idx_t_u ON t (a);
CREATE INDEX CONCURRENTLY idx_t_a ON t (a);          -- production
DROP INDEX idx_t_a;

-- Keyset pagination
SELECT ... WHERE (tgl, id) < (:tgl, :id) ORDER BY tgl DESC, id DESC LIMIT 20;
```

### Dua belas aturan emas Section 9

1. Biaya utama = **jumlah halaman yang dibaca**. Seq Scan membaca semua; index langsung ke baris.
2. **Optimizer memilih rencana termurah** berdasarkan **statistik**. Index tidak memaksa.
3. **Ukur dulu** dengan `EXPLAIN ANALYZE`, baru perbaiki. Cost = angka relatif, bukan waktu.
4. Tanda masalah: **Seq Scan besar + Rows Removed besar**, **Sort sebelum Limit**, **perkiraan rows ≠ actual**.
5. `EXPLAIN ANALYZE` **menjalankan query**. DML dibungkus BEGIN dan ROLLBACK.
6. Index berguna untuk syarat **selektif**. "Memakai index" belum tentu hemat: lihat halamannya.
7. **Jangan bungkus kolom yang difilter dengan fungsi.** Tanggal pakai **rentang**.
8. Tipe harus cocok. Kalau yang diubah **kolom**, index mati tanpa error.
9. Multikolom: **leftmost prefix**; `=` di depan, rentang di belakang.
10. **Kolom penghubung tidak otomatis punya index** di PostgreSQL.
11. Index **memperlambat tulis**: buat berdasarkan query nyata. Production pakai **CONCURRENTLY**.
12. Hindari **SELECT \***, **OFFSET besar** (pakai keyset), dan **N+1**.

### Kamus gejala ke penyebab

| Gejala di rencana | Kemungkinan penyebab | Perbaikan |
| --- | --- | --- |
| `Seq Scan` + `Rows Removed by Filter` besar, hasil sedikit | tidak ada index yang cocok | buat index pada kolom filter |
| Index ada, tapi tetap `Seq Scan` | fungsi pada kolom, tipe tidak cocok, `LIKE '%..'`, syarat tidak selektif, statistik usang | tulis ulang, expression index, `ANALYZE` |
| `Filter: ((kolom)::numeric = ...)` | tipe parameter berbeda dari tipe kolom | samakan tipe nilai |
| Index dipakai, tapi `Heap Blocks` hampir seluruh tabel | baris yang cocok tersebar di semua halaman | partial index, atau terima Seq Scan |
| Index multikolom dipakai, tapi `Buffers` besar | urutan kolom terbalik (rentang di depan) | `=` di depan, rentang di belakang |
| `Sort` mahal sebelum `Limit` | tidak ada index yang sesuai urutan | index `(kolom_filter, kolom_urutan)` |
| `rows` perkiraan jauh dari actual | statistik usang atau data timpang | `ANALYZE` |
| `Nested Loop` dengan `loops` besar dan Seq Scan di dalamnya | JOIN ke tabel besar tanpa index di kolom JOIN | index pada kolom penghubung |
| Banyak query kecil yang mirip dalam satu permintaan | N+1 | `IN (...)` atau JOIN |
| Halaman jauh sangat lambat | OFFSET besar | keyset pagination |

### Kamus kata permintaan ke tindakan

| Kata di permintaan | Tindakan |
| --- | --- |
| "query ini lambat" | EXPLAIN (ANALYZE, BUFFERS), cari Seq Scan, Rows Removed, halaman |
| "tambahkan index biar cepat" | tanya query mana; ukur dulu; cek index yang sudah ada |
| "index sudah ada tapi tetap lambat" | fungsi pada kolom, tipe, LIKE, selektivitas, urutan kolom, statistik |
| "pagination untuk jutaan baris" | keyset pagination |
| "aplikasi mengirim terlalu banyak query" | N+1 |
| "tambahkan index di production" | `CREATE INDEX CONCURRENTLY`, di luar transaksi |

### Perbandingan antar database

| Kebutuhan | PostgreSQL | MySQL | SQL Server |
| --- | --- | --- | --- |
| Lihat rencana | `EXPLAIN` | `EXPLAIN` | `SET SHOWPLAN_TEXT ON` / rencana grafis |
| Jalankan dan ukur | `EXPLAIN ANALYZE` | `EXPLAIN ANALYZE` (8.0.18+) | `SET STATISTICS TIME, IO ON` / actual plan |
| Perbarui statistik | `ANALYZE t` | `ANALYZE TABLE t` | `UPDATE STATISTICS t` |
| Index FK otomatis | tidak | ya (InnoDB) | tidak |
| Partial index | `WHERE ...` | tidak ada | filtered index `WHERE ...` |
| Expression index | ya | functional index (8.0.13+) | lewat computed column |
| Covering index | `INCLUDE` (11+) | tidak ada INCLUDE (pakai index multikolom) | `INCLUDE` |
| Buat index tanpa mengunci tulis | `CONCURRENTLY` | online DDL (`ALGORITHM=INPLACE`) | `ONLINE = ON` (edisi tertentu) |
| Multikolom tanpa kolom pertama | bisa, kurang efisien | tidak (leftmost prefix) | sebagian (index scan penuh) |

## Bab 11: Latihan ketelitian

Di section-section sebelumnya, keanehan yang terlewat menghasilkan laporan yang salah. Di section ini, keanehan yang terlewat menghasilkan **perbaikan yang salah**: index yang tidak membantu, index yang memperlambat penulisan, atau query cepat yang mengembalikan data keliru.

Untuk setiap tugas, lakukan tiga hal:

1. Tulis query atau perintahnya, lalu **ukur** dengan `EXPLAIN (ANALYZE, BUFFERS)` di tabel `transaksi_besar`.
2. Periksa hasilnya dengan lima pertanyaan ketelitian, lalu catat keanehan yang kamu temukan.
3. Tulis satu pertanyaan balik untuk peminta.

**Lima pertanyaan ketelitian:** ada NULL? ada nilai kembar? permintaannya bisa dibaca dua cara? ada yang seharusnya muncul tapi tidak muncul? jumlah barisnya masuk akal?

Untuk Section 9, tambahkan tiga pertanyaan:

- **Sudahkah aku mengukur, atau baru menebak?**
- **Berapa halaman yang benar-benar dibaca?** "Memakai index" belum tentu hemat.
- **Apa harga perbaikan ini?** Setiap index memperlambat penulisan dan memakan ruang.

Sebelum mulai, jalankan script data latihan di awal halaman ini. Hapus index sisa percobaanmu dengan `DROP INDEX` supaya setiap tugas dimulai dari tabel yang hanya punya primary key.

### 11.1 Permintaan kerja

**Tugas 1. Pesan dari Pak Dodi (Keuangan)**
> "Laporan transaksi per pelanggan lambat sekali. Tolong tambahkan index di semua kolom tabel `transaksi_besar`, biar semuanya cepat."

**Tugas 2. Pesan dari Mbak Sinta (Customer Service)**
> "Ada pelanggan komplain. Tolong cari semua transaksinya, emailnya user123@mail.com."

**Tugas 3. Pesan dari Bu Rina (Analis)**
> "Tolong hitung transaksi bulan Maret 2025. Pakai saja `WHERE created_at::date BETWEEN '2025-03-01' AND '2025-03-31'`, lebih gampang dibaca."

**Tugas 4. Pesan dari Pak Dodi**
> "Dasbor transaksi berstatus proses masih lambat. Padahal kemarin sudah ada yang membuat index di kolom status. Kenapa ya?"

**Tugas 5. Pesan dari Mas Yoga (tim aplikasi)**
> "Halaman riwayat transaksi lambat kalau pengguna menggulir jauh. Query-nya `ORDER BY created_at DESC LIMIT 20 OFFSET ...`. Bisa dipercepat?"

**Tugas 6. Pesan dari Andra (tim data)**
> "Semalam kami mengimpor 50.000 transaksi refund. Pagi ini laporan refund terasa aneh. Rencananya bilang cuma 1 baris, padahal jelas ada puluhan ribu."

**Tugas 7. Pesan dari Mas Yoga**
> "Tolong tambahkan index `customer_id` di tabel transaksi production sekarang juga. Tabelnya dipakai 24 jam, jangan sampai aplikasi berhenti."

**Tugas 8. Pesan dari Mbak Sinta**
> "Tolong ambilkan daftar semua pelanggan yang email-nya memakai domain @Mail.com. Query-ku pakai `LIKE '%@Mail.com'` dan lama sekali."

### 11.2 Periksa rencana rekanmu

**Tugas 9.** Rekanmu cemas melihat rencana ini dan ingin menambah index di tabel `departments`:

```
Seq Scan on departments  (cost=0.00..22.70 rows=1270 width=36)
```

**Tugas 10.** Rekanmu membuat index `(created_at, customer_id)`, menjalankan query di bawah, lalu berkata, "Sudah memakai index, beres."

```sql
SELECT * FROM transaksi_besar
WHERE customer_id = 123 AND created_at >= '2025-06-01';
```

```
Index Scan using idx_trx_tgl_cust on transaksi_besar  (actual time=0.255..2.120 rows=4 loops=1)
  Index Cond: ((created_at >= '2025-06-01 00:00:00+00'::timestamp with time zone) AND (customer_id = 123))
  Buffers: shared hit=4 read=226
```

**Tugas 11.** Aplikasi rekanmu mengirim parameter `customer_id` sebagai angka desimal. Index `customer_id` sudah ada, tapi rencananya seperti ini:

```
Gather  (cost=1000.00..4926.71 rows=1000 width=50)
  ->  Parallel Seq Scan on transaksi_besar
        Filter: ((customer_id)::numeric = 123.0)
```

**Tugas 12.** Rekanmu ingin "cuma melihat rencananya" dan menjalankan perintah ini di database production:

```sql
EXPLAIN ANALYZE DELETE FROM transaksi_besar WHERE status = 'batal';
```

### 11.3 Pembahasan

**Tugas 1**

Ukur dulu query yang dikeluhkan. Kemungkinan besar laporannya memfilter per pelanggan:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, amount, created_at FROM transaksi_besar WHERE customer_id = 123;
-- Seq Scan, Rows Removed by Filter: 199990, Buffers: shared hit=2062
```

Perbaikannya satu index yang tepat:

```sql
CREATE INDEX idx_trx_customer ON transaksi_besar (customer_id);
-- Bitmap Index Scan, 12 halaman, 0,08 ms
```

🔎 "Index di semua kolom" terdengar aman, padahal tidak. Di Bab 7.1 kita melihat enam index membuat INSERT enam kali lebih lambat (0,64 detik menjadi 3,84 detik), dan ukuran index-nya (22 MB) melampaui tabelnya (16 MB). Index pada `status` pun tidak membantu status `selesai` yang mencakup 90% baris. Dan permintaannya tidak menyebut laporan mana yang lambat.

💬 "Pak, laporan yang lambat itu laporan yang mana? Saya ukur dulu query-nya. Biasanya cukup satu atau dua index yang tepat. Index di semua kolom justru memperlambat pencatatan transaksi baru."

**Tugas 2**

```sql
SELECT * FROM transaksi_besar WHERE email = 'user123@mail.com';
-- 0 baris
```

🔎 Hasilnya **kosong**, padahal pelanggan ini punya transaksi. Email tersimpan sebagai `User123@Mail.com`, dengan huruf besar. Perbandingan `=` membedakan huruf besar dan kecil. Query yang lambat bisa kamu ukur, tapi query cepat yang mengembalikan nol baris paling mudah lolos tanpa disadari. Versi yang benar:

```sql
SELECT * FROM transaksi_besar WHERE LOWER(email) = 'user123@mail.com';
-- 10 baris, tapi Parallel Seq Scan, 45,7 ms
```

Kalau pencarian seperti ini sering dilakukan, buat expression index `(LOWER(email))`. Hasilnya 0,08 ms.

💬 "Mbak, email di sistem tersimpan dengan huruf besar, jadi pencarian biasa tidak menemukannya. Sudah saya cari tanpa membedakan huruf besar, ketemu 10 transaksi. Apakah form pendaftaran perlu menyimpan email dalam huruf kecil saja, supaya ke depannya tidak terulang?"

**Tugas 3**

```sql
-- Versi yang diminta: tidak bisa memakai index pada created_at
SELECT COUNT(*) FROM transaksi_besar
WHERE created_at::date BETWEEN '2025-03-01' AND '2025-03-31';

-- Versi sargable
SELECT COUNT(*) FROM transaksi_besar
WHERE created_at >= '2025-03-01' AND created_at < '2025-04-01';
```

Keduanya menghasilkan 8.494 transaksi.

🔎 Ada dua keanehan. Pertama, `::date` mematikan index (Bab 4.2). Kedua, dan lebih penting: **"Maret" menurut siapa?** Database kami memakai zona waktu UTC, begitu juga Supabase secara bawaan. `created_at::date` memotong tanggal menurut UTC. Kalau bisnisnya di Indonesia (WIB, UTC+7), batas bulan seharusnya pukul 00.00 WIB:

```sql
SELECT COUNT(*) FROM transaksi_besar
WHERE created_at >= '2025-03-01 00:00+07' AND created_at < '2025-04-01 00:00+07';
-- 8.494
```

Jumlahnya kebetulan sama, karena data latihan kita tersebar merata. Tapi isinya **berbeda**: 103 transaksi masuk hitungan UTC dan tidak masuk hitungan WIB, dan 103 transaksi lain sebaliknya. Di data sungguhan, jumlahnya hampir pasti berbeda juga.

💬 "Bu, laporannya memakai jam Jakarta atau jam UTC? Di sistem, 103 transaksi berpindah bulan tergantung pilihan itu."

**Tugas 4**

```sql
EXPLAIN ANALYZE SELECT * FROM transaksi_besar WHERE status = 'proses';
-- Bitmap Heap Scan ... Heap Blocks: exact=2062
```

🔎 Index status **dipakai**, tapi `Heap Blocks: exact=2062`, artinya seluruh tabel tetap dibaca. Transaksi `proses` tersebar di setiap halaman (Bab 3.4). Index status hampir tidak menolong di sini. Pertanyaannya: dasbor itu menampilkan apa? Kalau dasbor hanya menampilkan 20 transaksi proses **terbaru**, partial index jauh lebih cocok:

```sql
CREATE INDEX idx_trx_proses_tgl ON transaksi_besar (created_at)
WHERE status = 'proses';

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, customer_id, created_at
FROM transaksi_besar
WHERE status = 'proses'
ORDER BY created_at DESC
LIMIT 20;
-- Index Scan Backward using idx_trx_proses_tgl, 22 halaman, 0,06 ms
```

Index-nya hanya 416 kB.

💬 "Pak, dasbornya menampilkan semua 18.000 transaksi proses, atau hanya yang terbaru? Kalau hanya yang terbaru, saya bisa buat index khusus yang kecil dan jauh lebih cepat."

**Tugas 5**

Buat index yang sesuai urutan, lalu ganti OFFSET dengan keyset:

```sql
CREATE INDEX idx_trx_tgl_id ON transaksi_besar (created_at, id);

SELECT id, amount, created_at
FROM transaksi_besar
WHERE (created_at, id) < (:tgl_terakhir, :id_terakhir)
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

Di Bab 8.3, halaman yang sama turun dari 38,4 ms (100.020 baris dibaca) menjadi 0,18 ms (20 baris dibaca).

🔎 Query aslinya hanya `ORDER BY created_at DESC`, **tanpa `id`**. Di data latihan kita, tidak ada dua transaksi dengan waktu yang persis sama. Kami sudah memeriksanya. Tapi di aplikasi sungguhan, dua transaksi bisa tercatat di detik yang sama. Tanpa `id` sebagai penentu urutan, urutan transaksi kembar tidak dijamin, dan sebuah transaksi bisa muncul di dua halaman atau hilang di perbatasan halaman. Itu risiko yang belum terjadi, dan keyset pagination tanpa `id` akan memperparahnya.

💬 "Mas, bisa dipercepat dengan pagination berbasis baris terakhir. Konsekuensinya, pengguna tidak bisa melompat langsung ke halaman tertentu, hanya 'berikutnya'. Apakah itu bisa diterima? Sekalian saya tambahkan `id` di urutannya, supaya transaksi yang waktunya sama tidak muncul dua kali."

**Tugas 6**

```sql
ANALYZE transaksi_besar;
```

Sebelum `ANALYZE`, rencananya memperkirakan `rows=1` untuk 50.000 baris. Sesudahnya, perkiraannya `rows=50458` dan rencananya berganti ke Bitmap Heap Scan (Bab 2.6).

🔎 Statistik tabel belum pernah melihat status `refund`. Perawatan otomatis (*autovacuum*) seharusnya menjalankan `ANALYZE` sendiri setelah perubahan sebesar itu. Kalau perkiraannya tetap meleset keesokan harinya, ada yang tidak beres dengan perawatan otomatis di tabel itu, misalnya dimatikan. Satu hal lagi: status `refund` tidak pernah ada sebelumnya. Laporan yang selama ini menghitung "semua yang bukan selesai" sebagai transaksi bermasalah tiba-tiba memasukkan 50.000 refund ke hitungannya.

💬 "Statistik tabelnya sudah saya perbarui, sekarang rencananya wajar. Apakah impor seperti ini akan rutin? Kalau ya, sebaiknya ANALYZE dijalankan di akhir impor. Satu lagi: status refund ini baru. Laporan mana saja yang perlu tahu?"

**Tugas 7**

```sql
CREATE INDEX CONCURRENTLY idx_trx_customer ON transaksi_besar (customer_id);
```

`CONCURRENTLY` tidak mengunci penulisan, tidak bisa dijalankan di dalam `BEGIN`, dan kalau gagal meninggalkan index tidak valid yang harus dihapus (Bab 7.3).

🔎 Periksa dulu index yang **sudah ada**:

```sql
SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'transaksi_besar';
```

Kalau sudah ada index `(customer_id, created_at)`, index baru ini **berlebihan**. Index multikolom itu sudah melayani `WHERE customer_id = ...` (Bab 5.2). Membuatnya hanya menambah beban di setiap transaksi baru, untuk manfaat nol.

💬 "Mas, ternyata sudah ada index `(customer_id, created_at)` yang mencakup kebutuhan ini. Query mana yang masih lambat? Saya ukur dulu sebelum menambah apa pun."

**Tugas 8**

```sql
SELECT COUNT(*) AS transaksi, COUNT(DISTINCT customer_id) AS pelanggan
FROM transaksi_besar
WHERE email LIKE '%@Mail.com';
-- transaksi 200000, pelanggan 20000
```

🔎 Masalahnya bukan index. **Semua** transaksi memakai domain itu. Query ini mengembalikan seluruh tabel, dan tidak ada index yang bisa membuat "ambil semuanya" menjadi cepat. Ada juga keanehan kedua: Mbak Sinta meminta daftar **pelanggan**, sedangkan query-nya mengembalikan **transaksi**: 200.000 baris untuk 20.000 pelanggan. Kalau yang dibutuhkan daftar pelanggan, pakai `SELECT DISTINCT customer_id, email`.

💬 "Mbak, semua pelanggan di sistem memakai domain @Mail.com, jadi hasilnya 20.000 pelanggan. Daftar ini mau dipakai untuk apa? Mungkin ada syarat lain yang bisa mempersempitnya."

**Tugas 9**

Tidak perlu index. Tabel `departments` hanya empat baris dan muat dalam satu halaman. Seq Scan adalah cara termurah.

Satu hal menarik: perkiraannya `rows=1270`, padahal isinya empat baris. Tabel ini belum pernah dianalisis, jadi PostgreSQL memakai tebakan bawaan. Untuk tabel sekecil ini, tebakan itu tidak merugikan. Tapi kalau tabel kecil ini di-JOIN dengan tabel besar, perkiraan yang meleset bisa ikut memengaruhi pilihan rencana. Setelah `ANALYZE departments;`, rencananya menjadi `Seq Scan on departments (cost=0.00..1.04 rows=4 width=9)`.

**Tugas 10**

"Memakai index" tidak sama dengan "hemat". `Buffers: shared hit=4 read=226`: query ini menyentuh 230 halaman untuk 4 baris. Urutan kolomnya terbalik. Rentang (`created_at`) ada di depan, jadi PostgreSQL menyusuri semua transaksi sejak Juni 2025 dari semua pelanggan. Dengan index `(customer_id, created_at)`, query yang sama menyentuh 7 halaman (Bab 5.2).

**Tugas 11**

`(customer_id)::numeric = 123.0`: PostgreSQL mengubah **kolom** menjadi numeric di setiap baris, jadi index tidak terpakai, tanpa pesan error (Bab 4.4). Perbaikannya di aplikasi: kirim parameter sebagai bilangan bulat, sesuai tipe kolomnya. Dengan `customer_id = 123`, rencananya kembali memakai index.

**Tugas 12**

`EXPLAIN ANALYZE` **menjalankan** perintahnya. Di production, 2.000 transaksi batal benar-benar terhapus. Kalau berjalan dalam mode *autocommit*, perubahan itu langsung permanen. Versi yang aman:

```sql
BEGIN;
EXPLAIN ANALYZE DELETE FROM transaksi_besar WHERE status = 'batal';
ROLLBACK;
```

Kalau hanya ingin melihat rencana tanpa angka sebenarnya, cukup `EXPLAIN` tanpa `ANALYZE`.

### 11.4 Menilai dirimu sendiri

| Yang dihitung | Cara menghitung |
| --- | --- |
| **Query atau perintah benar** | Berapa tugas yang perbaikannya tepat dan sudah kamu ukur sebelum dan sesudah (dari 12) |
| **Keanehan ditemukan sendiri** | Berapa keanehan di Tugas 1-8 yang kamu catat **sebelum** membaca pembahasan |

Perhatian khusus untuk Tugas 2, 3, 7, dan 8. Di keempat tugas itu, masalah terbesarnya bukan kecepatan. Query yang cepat bisa mengembalikan nol baris, membagi bulan dengan jam yang salah, menambah index yang tidak dibutuhkan, atau menjawab pertanyaan yang berbeda dari yang diminta.

| Hasil | Langkah berikutnya |
| --- | --- |
| Perintah hampir semua benar, keanehan banyak ditemukan | Siap lanjut ke [Section 10](/learn/sql/ready-for-work) |
| Perintah benar, keanehan sedikit ditemukan | Ulangi latihan besok. Sebelum setiap perbaikan, tanyakan "apakah hasilnya masih benar, bukan hanya lebih cepat?" |
| Perintah banyak yang salah | Baca ulang Bab 2, 4, dan 5, lalu coba lagi |

## Bab 12: Jelaskan dengan kata-katamu

Bayangkan rekan baru di timmu bertanya hal-hal berikut. Jawab dengan suara, satu sampai tiga kalimat, tanpa melihat catatan. Setelah itu, bandingkan dengan contoh jawaban.

| Pertanyaan rekan baru | Contoh jawaban |
| --- | --- |
| "Index itu apa sih?" | Struktur terpisah, biasanya B-tree, yang menyimpan nilai kolom secara terurut beserta alamat barisnya. Database bisa langsung menuju baris yang dicari tanpa membaca seluruh tabel, seperti indeks di belakang buku. |
| "Kenapa nggak index semua kolom aja?" | Setiap index memperlambat INSERT, UPDATE, dan DELETE karena ikut diperbarui, dan memakan ruang. Di percobaan kami, enam index membuat INSERT enam kali lebih lambat, dan ukurannya melampaui tabelnya. |
| "Index-nya udah ada, kok nggak dipakai?" | Bisa karena optimizer menilai Seq Scan lebih murah (syaratnya mencakup banyak baris, atau tabelnya kecil), atau karena query-nya tidak bisa memakai index: fungsi pada kolom, tipe yang tidak cocok, LIKE dengan wildcard di depan, atau statistik usang. |
| "EXPLAIN sama EXPLAIN ANALYZE bedanya apa?" | EXPLAIN menampilkan rencana dan perkiraan biayanya tanpa menjalankan query. EXPLAIN ANALYZE benar-benar menjalankannya dan menampilkan waktu serta jumlah baris sebenarnya, jadi untuk UPDATE dan DELETE harus dibungkus BEGIN dan ROLLBACK. |
| "Cost 4562 itu artinya 4,5 detik?" | Bukan. Cost adalah angka relatif yang dihitung dari jumlah halaman dan baris yang akan disentuh. Gunanya untuk membandingkan rencana, bukan menebak waktu. |
| "Seq Scan itu selalu jelek?" | Tidak. Untuk tabel kecil, atau saat mengambil sebagian besar baris, Seq Scan justru cara termurah. Yang mencurigakan adalah Seq Scan di tabel besar yang hanya mengembalikan sedikit baris. |
| "Kalau rencananya udah pakai index, berarti aman kan?" | Belum tentu. Lihat jumlah halaman yang disentuh. Index bisa dipakai tapi tetap membaca hampir seluruh tabel, misalnya karena barisnya tersebar di semua halaman, atau karena urutan kolom index-nya terbalik. |
| "Urutan kolom di index multikolom pengaruh?" | Pengaruh besar. Index terurut berdasarkan kolom pertama dulu, jadi query harus memfilter kolom paling kiri. Kolom dengan `=` di depan, kolom rentang di belakang. |
| "Covering index itu apa?" | Index yang memuat semua kolom yang dibutuhkan query, sehingga database menjawab langsung dari index (Index Only Scan) tanpa membuka tabel. Di PostgreSQL bisa memakai INCLUDE. |
| "Partial index buat apa?" | Index yang hanya berisi baris dengan syarat tertentu, misalnya hanya transaksi batal. Ukurannya kecil dan cepat untuk query yang memang memakai syarat itu. |
| "Sargable itu apa?" | Syarat yang bisa memakai index, biasanya dengan membiarkan kolom tanpa fungsi atau perhitungan, misalnya memakai rentang tanggal alih-alih `created_at::date`. |
| "Kenapa halaman jauh di pagination lambat?" | OFFSET membuat database membaca lalu membuang semua baris sebelumnya. Keyset pagination melanjutkan dari nilai baris terakhir, jadi kecepatannya sama di halaman mana pun. |
| "N+1 itu apa?" | Aplikasi menjalankan satu query untuk daftar, lalu satu query tambahan untuk setiap item. Diperbaiki dengan mengambil data relasi sekaligus memakai IN atau JOIN. |
| "Foreign key otomatis punya index?" | Di PostgreSQL tidak, jadi sebaiknya dibuat sendiri, karena kolom itu sering dipakai untuk JOIN dan untuk pemeriksaan saat baris induk dihapus. Di MySQL InnoDB, ya. |
| "Gimana nambah index di tabel production yang lagi dipakai?" | Pakai `CREATE INDEX CONCURRENTLY`, di luar transaksi, supaya penulisan tidak terblokir. Pantau prosesnya, dan hapus index tidak valid kalau gagal. |
| "Statistik itu buat apa?" | Optimizer memperkirakan jumlah baris dan biaya setiap rencana dari statistik. Statistik yang usang membuat perkiraannya meleset, misalnya mengira 1 baris padahal 50.000. Diperbarui dengan ANALYZE. |

## Penutup

Dengan Section 9, kamu tidak lagi hanya bisa menulis query yang benar. Kamu bisa membuktikan **kenapa** sebuah query lambat, dengan angka, dan memperbaikinya tanpa menebak. Rekan kerja yang bisa berkata "query ini membaca 2.062 halaman untuk 10 baris, ini index yang dibutuhkan, dan ini harganya untuk penulisan" adalah rekan yang dipercaya memegang database production.

Refleks yang sesungguhnya tetap datang dari pengalaman: dari menghadapi query lambat sungguhan di data sungguhan. Section ini memberimu peta supaya pengalaman itu tidak tersesat. Kalau kamu memegang project Supabase, buka laporan performa query di dasbornya, ambil satu query yang paling lama, lalu ikuti alur di Bab 9.

**Checklist sebelum lanjut.** Pastikan kamu bisa melakukan semua ini **tanpa melihat catatan**:

- [ ] Menjelaskan Seq Scan dan index dengan analogi buku.
- [ ] Menjelaskan peran optimizer dan statistik.
- [ ] Membaca rencana: jenis langkah, cost, rows, Filter vs Index Cond, Rows Removed, Buffers.
- [ ] Menjalankan EXPLAIN ANALYZE dengan aman untuk DML.
- [ ] Menjelaskan selektivitas, dan kenapa "memakai index" belum tentu hemat.
- [ ] Menulis ulang query agar sargable: fungsi, tanggal, perhitungan, tipe.
- [ ] Menyusun index multikolom dengan urutan yang benar.
- [ ] Menjelaskan partial, expression, dan covering index.
- [ ] Menjelaskan biaya index dan CREATE INDEX CONCURRENTLY.
- [ ] Menjelaskan keyset pagination dan masalah N+1.
- [ ] Memeriksa bahwa perbaikan performa tidak mengubah hasil query.

**Rutinitas harian (15 menit):** tulis ulang dua belas aturan emas di Bab 10 dari ingatan, lalu kerjakan ulang Tugas 2, 3, 4, dan 10 tanpa melihat pembahasan.

**Berikutnya: [Section 10](/learn/sql/ready-for-work), persiapan kerja.** Section terakhir menyatukan semuanya dalam simulasi tugas nyata: permintaan campuran dari semua section, dengan batas waktu dan keanehan yang tidak disebutkan, cara menceritakan pengalamanmu memegang data, dan rencana belajar setelah seri ini selesai.

### Catatan sumber

Konsep optimizer yang memilih rencana berbiaya terendah tanpa pengguna menyebut jalur akses merujuk pada Selinger dkk. (1979) (S7). Penjelasan EXPLAIN (rencana berbentuk pohon, *scan node*, perkiraan cost, rows, dan width, rumus biaya sequential scan dari jumlah halaman dikali `seq_page_cost` ditambah jumlah baris dikali `cpu_tuple_cost`, pilihan index scan atau bitmap heap scan untuk syarat yang selektif, statistik dari sampel acak yang diperbarui ANALYZE, EXPLAIN ANALYZE yang benar-benar menjalankan query, dan contoh BEGIN/ROLLBACK) merujuk pada dokumentasi PostgreSQL bab Using EXPLAIN dan EXPLAIN (S13). Pentingnya WHERE dan fungsi pada kolom yang menghalangi index, serta teknik pagination, merujuk pada *Use The Index, Luke* (S16). Aturan *leftmost prefix* di MySQL merujuk pada salinan manual MySQL (S17), saran urutan kolom merujuk pada tutorial Neon (S18), dan biaya index terhadap penambahan dan penghapusan merujuk pada Codd (1970) (S1). Seluruhnya tercantum di daftar sumber halaman [Cheat Sheet](/learn/sql/cheatsheet).

**Diverifikasi langsung di PostgreSQL 16.15**, lalu diuji ulang dari database kosong mengikuti urutan halaman (collation `C.UTF-8`, zona waktu UTC, pengaturan biaya bawaan), pada data latihan yang dibuat dengan script di halaman ini: semua rencana dan angka di blok hasil, ukuran tabel dan halaman, rumus cost 4.562, tinggi B-tree lewat `pageinspect`, perilaku status `batal`/`proses`/`selesai`, LIKE awalan yang butuh `text_pattern_ops`, galat `text = integer` dan pengubahan `customer_id` menjadi numeric, BitmapOr, perbandingan urutan kolom index multikolom (230 vs 7 halaman), Index Only Scan dan INCLUDE setelah VACUUM, ukuran partial index, keterlambatan `pg_stat_user_indexes`, perkiraan 1 vs 50.000 baris sebelum ANALYZE, waktu INSERT dengan dan tanpa enam index, perbandingan OFFSET dan keyset (termasuk hasil yang sama persis), Nested Loop pada JOIN, unique index ekspresi pada `kontak_impor`, perkiraan `departments` sebelum dan sesudah ANALYZE, serta angka-angka di pembahasan latihan. Angka waktu berasal dari satu mesin dan akan berbeda di mesinmu; jenis langkah, jumlah baris, dan jumlah halaman lebih stabil.

**Belum diverifikasi ulang** dan berasal dari pengetahuan umum: ketersediaan `pageinspect` di Supabase, perilaku collation `en_US.UTF-8` di Supabase (kami mengujinya pada `C.UTF-8`, dengan hasil yang sama: LIKE awalan butuh `text_pattern_ops`), Hash, GiST, BRIN, GIN dan `pg_trgm`, `pg_stat_statements`, `CREATE INDEX CONCURRENTLY`, fitur laporan performa di dasbor Supabase, perilaku `include` di Prisma, serta seluruh padanan MySQL dan SQL Server di tabel perbandingan Bab 10. Cek manual database yang kamu pakai bila ragu. Gaya penulisan mengikuti *Pedoman Gaya Penulisan Kursus SQL*.
