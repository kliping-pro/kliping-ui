---
title: "Flashcards"
description: "146 kartu syntax SQL dan 19 kartu jebakan. Depan: syntax. Belakang: apa, kapan dipakai, jebakan, contoh, dan hasil nyatanya di PostgreSQL."
---

<script setup>
import SqlFlashcards from '../../.vitepress/theme/learn-sql/SqlFlashcards.vue'
</script>

Section 1 sampai 10 membuatmu **paham**. Halaman ini untuk langkah berikutnya: membuat syntax keluar **tanpa berpikir**, seperti shortcut keyboard yang sudah hafal di tangan. Syntax jumlahnya terbatas, 146 item. Permintaan kerja jumlahnya tak terbatas. Yang terbatas kita hafalkan dulu, supaya setiap permintaan baru tinggal dicocokkan dengan senjata yang sudah kamu kenal.

## Cara memakai kartu

1. **Baca depannya**, yaitu syntax-nya, lalu jawab dalam kepala atau tulis di kertas: apa gunanya, kapan dipakai, dan apa jebakannya.
2. **Buka kartunya** (klik, atau Enter) dan bandingkan dengan jawabanmu.
3. Lihat **contoh dan hasilnya**. Hasil itu bukan ketikan kami: setiap contoh dijalankan di PostgreSQL 16 pada data latihan seri ini, dan keluarannya ditulis apa adanya.
4. Kartu yang jawabanmu meleset, ulangi besok. Yang sudah lancar, ulangi beberapa hari lagi.

Lima belas menit sehari lebih melekat daripada tiga jam seminggu sekali. Mulailah dari satu kelompok, misalnya **Clauses**, lalu tambah kelompok berikutnya setelah lancar. Kelompok **Traps** berisi 19 jebakan yang lolos tanpa error; setiap kartunya memperlihatkan hasil yang salah dan hasil setelah diperbaiki.

<SqlFlashcards />

## Isi kartu

| Kelompok | Jumlah | Isi |
| --- | --- | --- |
| Clauses | 24 | SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT, OFFSET, FETCH, DISTINCT, DISTINCT ON, AS, WITH, WITH RECURSIVE, MATERIALIZED, CYCLE, WINDOW, FILTER, ROLLUP, UNION, UNION ALL, INTERSECT, EXCEPT, LATERAL |
| JOIN | 8 | INNER, LEFT, RIGHT, FULL, CROSS, self join, ON, USING |
| Operators | 17 | perbandingan, aritmetika, AND, OR, NOT, IN, NOT IN, BETWEEN, LIKE, ILIKE, IS NULL, IS NOT NULL, IS DISTINCT FROM, IS NOT DISTINCT FROM, EXISTS, NOT EXISTS, CAST |
| Functions | 48 | agregat 8, window 8, NULL dan kondisional 5, teks 15, angka 4, tanggal 8 |
| Window frame | 6 | OVER, PARTITION BY, ORDER BY di OVER, ROWS BETWEEN, PRECEDING/FOLLOWING, CURRENT ROW |
| Modifying data | 15 | INSERT, UPDATE, DELETE dan variasinya, RETURNING, upsert, TRUNCATE, transaksi |
| Table structure | 13 | CREATE/ALTER/DROP TABLE, constraint, IDENTITY, view, trigger, RLS |
| Indexes | 15 | jenis index, CONCURRENTLY, EXPLAIN, EXPLAIN ANALYZE, BUFFERS, ANALYZE |
| Traps | 19 | jebakan di [Cheat Sheet](/learn/sql/cheatsheet#_12-1-jebakan-yang-paling-sering-membuat-hasil-salah), bagian 12.1 |

Setiap kartu menautkan ke bab yang menjelaskannya. Kalau penjelasan di belakang kartu terasa kurang, buka bab itu.

## Catatan sumber

Contoh di setiap kartu dijalankan di PostgreSQL 16.15 (collation `C.UTF-8`, zona waktu UTC), masing-masing di salinan database baru yang berisi data latihan dari [Section 1](/learn/sql/select), [4](/learn/sql/join), [5](/learn/sql/subquery-cte), dan [6](/learn/sql/case-functions), ditambah tabel latihan [Section 8](/learn/sql/modifying-data) dan [9](/learn/sql/indexes-explain). Karena setiap contoh berjalan di salinannya sendiri, contoh yang mengubah data tidak memengaruhi kartu lain. Angka waktu di rencana `EXPLAIN ANALYZE` diganti "…" karena berbeda di setiap mesin. Penjelasan di belakang kartu diringkas dari section yang ditautkan, beserta sumber yang tercantum di [Cheat Sheet](/learn/sql/cheatsheet).
