---
title: Learn SQL
description: Belajar SQL dari nol untuk bekerja dengan data sungguhan, fokus PostgreSQL/Supabase.
---

Seri ini mengajakmu belajar SQL dari nol untuk bekerja dengan data sungguhan. Kamu
tidak perlu latar belakang pemrograman: lulusan matematika, ekonomi, sastra, atau
Sistem Informasi bisa mengikutinya dari awal. Contohnya ditulis untuk **PostgreSQL**
(database di balik Supabase), dengan catatan perbedaan di MySQL dan SQL Server bila ada.

Bacalah berurutan, karena tiap section memakai tabel dan istilah dari section
sebelumnya. Setiap konsep mengikuti alur yang sama: kenapa penting, konsep, bentuk
penulisan, contoh beserta hasilnya, 🔍 di balik layar, ⚠️ jebakan, dan 📌 wajib ingat.
Di akhir tiap section ada latihan berupa **permintaan kerja** dari rekan atau atasan.
Tiap permintaan menyimpan keanehan yang tidak disebutkan: NULL, nilai kembar,
permintaan yang ambigu, atau data yang seharusnya ada tapi tidak muncul.

## Section

| Section | Topik | Isi utama |
| --- | --- | --- |
| 1 | [Basics & SELECT](/learn/sql/select) | Apa itu database, tabel, aturan menulis SQL, SELECT, alias, DISTINCT, ORDER BY, LIMIT |
| 2 | [Filtering with WHERE](/learn/sql/where) | Operator perbandingan, AND/OR/NOT, IN, BETWEEN, LIKE, NULL |
| 3 | [Aggregation & GROUP BY](/learn/sql/group-by) | COUNT, SUM, AVG, MIN, MAX, GROUP BY, HAVING, agregasi bersyarat |
| 4 | [JOIN](/learn/sql/join) | INNER, LEFT, RIGHT, FULL, CROSS, SELF JOIN, anti-join, angka yang berlipat |
| 5 | [Subqueries & CTE](/learn/sql/subquery-cte) | Scalar subquery, IN, EXISTS, correlated subquery, WITH, CTE rekursif |
| 6 | [CASE & Functions](/learn/sql/case-functions) | CASE WHEN, fungsi NULL, teks, angka, tanggal, konversi tipe |
| 7 | [Window Functions](/learn/sql/window-functions) | ROW_NUMBER, RANK, top N per kelompok, running total, frame, LAG/LEAD |
| 8 | [Modifying Data & Transactions](/learn/sql/modifying-data) | INSERT, UPDATE, DELETE, transaksi, CREATE/ALTER TABLE, upsert |
| 9 | [Indexes & EXPLAIN](/learn/sql/indexes-explain) | Cara database mencari data, EXPLAIN, index, diagnosis query lambat |
| 10 | [Ready for Work](/learn/sql/ready-for-work) | Alur menangani permintaan, rekonsiliasi, pesan hasil, simulasi satu hari kerja |
| — | [Cheat Sheet](/learn/sql/cheatsheet) | Seluruh seri dalam satu halaman, 19 jebakan, latihan dari ingatan, daftar sumber |
| — | [Flashcards](/learn/sql/flashcards) | 146 kartu syntax dan 19 kartu jebakan untuk menghafal; contoh dan hasilnya dijalankan di PostgreSQL |
| — | [SQL Drill](/learn/sql/drill) | Tujuh mode latihan dengan ulang berjarak: kartu, ketik ulang, isi yang kosong, pilih senjata, tebak hasil, cari kesalahan, tulis dari nol |

## Tabel contoh

Hampir semua contoh memakai dua tabel kecil: `employees` dan `departments`. Isinya
sengaja memuat kasus yang sering muncul di data sungguhan — karyawan tanpa departemen, gaji
NULL, dan dua gaji yang sama. Script untuk membuatnya di SQL Editor Supabase ada di
[Section 1, Bab 5](/learn/sql/select#bab-5-data-latihan-kita).
Section berikutnya menambah tabel sendiri (`orders`, `contacts`, dan seterusnya)
dengan script di awal halamannya. Jalankan di project latihan, bukan project yang
dipakai aplikasi sungguhan.

## Penanda

| Penanda | Arti |
| --- | --- |
| ✅ [S#] | Terbaca langsung dari sumber nomor tersebut (daftar sumber di bagian 12 Cheat Sheet) |
| 🔬 | Dijalankan langsung di PostgreSQL 16 pada data latihan seri ini |
| 🧠 | Pengetahuan umum penyusun yang belum dicek ulang ke sumber. Periksa dulu bila kritis |
| 🔍 | Di balik layar: apa yang dikerjakan database saat query dijalankan |
| ⚠️ | Jebakan yang sering membuat hasil salah |
| 📌 | Wajib ingat: ringkasan yang harus bisa kamu tulis dari kepala |
| 🔎 | Keanehan di data atau permintaan yang seharusnya kamu temukan sendiri |
| 💬 | Pertanyaan balik yang layak diajukan ke peminta |
