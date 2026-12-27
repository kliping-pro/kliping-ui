---
title: "SQL Drill"
description: "Tujuh mode latihan untuk membuat syntax SQL keluar tanpa berpikir: kartu, ketik ulang, isi yang kosong, pilih senjata, tebak hasil, cari kesalahan, dan tulis dari nol, dengan ulang berjarak."
---

<script setup>
import SqlDrill from '../../.vitepress/theme/learn-sql/SqlDrill.vue'
</script>

[Flashcards](/learn/sql/flashcards) membuatmu mengenali syntax. Halaman ini melatihnya dari tujuh arah, dari yang paling ringan sampai yang paling lepas. Tujuannya sama dengan shortcut keyboard yang sudah hafal di tangan: saat permintaan datang, kamu tidak lagi sibuk mengingat cara menulis, dan pikiranmu bebas memeriksa logika dan jebakannya.

## Tujuh mode

| No | Mode | Yang dilatih |
| --- | --- | --- |
| 1 | Flip cards | mengenali: syntax → apa, kapan, jebakannya |
| 2 | Retype | memori tangan: baca query, sembunyikan, ketik ulang |
| 3 | Fill the blank | urutan dan kata kunci di query sungguhan |
| 4 | Pick the tool | membedakan syntax yang mirip dari kebutuhannya |
| 5 | Predict the result | perilaku NULL, nilai kembar, JOIN, dan pembagian |
| 6 | Spot the mistake | insting: query jalan tanpa error, tapi hasilnya salah |
| 7 | Write from scratch | menulis query utuh dari permintaan kerja |

Urutan itu disengaja. Mulailah dari mode 1 sampai lancar, lalu naik satu mode. Mode 5 dan 6 melatih insting yang dipakai setiap hari di pekerjaan: merasa ada yang janggal sebelum angka salah sampai ke laporan.

## Ulang berjarak

Setiap soal punya kotak 1 sampai 5. Jawaban salah membuatnya kembali besok, dan sekali lagi di akhir putaran yang sama. Jawaban benar menaikkannya satu kotak, dan jaraknya memanjang: 1, 3, 7, 14, lalu 30 hari. Setiap putaran berisi 10 soal: yang sudah jatuh tempo lebih dulu, lalu soal baru. Lima belas menit sehari sudah cukup.

Progres hanya disimpan di peramban ini. Membuka halaman ini di perangkat lain atau di mode privat berarti mulai dari awal.

<SqlDrill />

## Cara penilaian

- **Mode 1** dan **mode 7** kamu nilai sendiri. Halaman ini tidak menjalankan query, jadi tidak bisa memutuskan apakah query yang berbeda dari kunci tetap benar. Di mode 7, kata kunci yang wajib ada diperiksa sebagai petunjuk, lalu kunci dan hasil aslinya ditampilkan untuk kamu bandingkan.
- **Mode 2** dibandingkan karakter demi karakter setelah spasi beruntun disatukan dan huruf besar-kecil di luar tanda kutip diabaikan. Teks di dalam `'…'` harus persis.
- **Mode 3** menerima kata kunci dalam huruf besar atau kecil.
- **Mode 4, 5, dan 6** pilihan ganda dengan satu jawaban benar.

## Catatan sumber

Soal mode 1 sampai 4 dan mode 6 diambil dari [Flashcards](/learn/sql/flashcards). Jawaban mode 5 dan hasil kunci mode 7 adalah keluaran PostgreSQL 16.15 yang sebenarnya: setiap query dijalankan di salinan database baru berisi data latihan seri ini, dan soal mode 5 hanya diterbitkan bila keluarannya cocok dengan tepat satu pilihan. Setiap soal menautkan ke bab yang menjelaskannya. Metode latihannya, yaitu mengingat aktif dan ulang berjarak dengan kotak Leitner, adalah praktik belajar yang umum; jarak 1, 3, 7, 14, dan 30 hari adalah pilihan kami, bukan angka dari penelitian tertentu.
