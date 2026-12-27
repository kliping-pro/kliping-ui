// Berkas ini dihasilkan oleh scripts/flashcards/generate.mjs; jangan disunting tangan.
// `answer` (tebak hasil) dan `result` (tulis dari nol) adalah keluaran PostgreSQL
// yang sebenarnya, dijalankan di salinan database baru berisi data seri Learn SQL.

import type { PredictQuestion, WriteTask } from './drill-logic'

export const DRILL_PREDICT: PredictQuestion[] = [
  {
    "id": "count-column",
    "sql": "SELECT COUNT(salary) FROM employees;",
    "options": [
      "8",
      "7",
      "6",
      "NULL"
    ],
    "answer": "7",
    "why": "COUNT(kolom) melewati NULL. Gaji Fajar kosong, jadi yang dihitung 7, bukan 8.",
    "link": {
      "href": "/learn/sql/group-by#_2-2-count-tiga-bentuk-yang-wajib-dibedakan",
      "label": "2.2 COUNT: tiga bentuk yang wajib dibedakan"
    }
  },
  {
    "id": "avg-null",
    "sql": "SELECT ROUND(AVG(salary), 2) FROM employees;",
    "options": [
      "6000.00",
      "6857.14",
      "7500.00",
      "NULL"
    ],
    "answer": "6857.14",
    "why": "AVG membagi 48.000 dengan 7 gaji yang terisi, bukan dengan 8 karyawan.",
    "link": {
      "href": "/learn/sql/group-by#_2-4-avg-dan-null-kenapa-dibagi-7-bukan-8",
      "label": "2.4 AVG dan NULL: kenapa dibagi 7, bukan 8"
    }
  },
  {
    "id": "integer-division",
    "sql": "SELECT 7 / 2;",
    "options": [
      "3",
      "3.5",
      "4",
      "ERROR"
    ],
    "answer": "3",
    "why": "Bilangan bulat dibagi bilangan bulat membuang pecahan.",
    "link": {
      "href": "/learn/sql/select#_7-3-menghitung-di-dalam-select",
      "label": "7.3 Menghitung di dalam SELECT"
    }
  },
  {
    "id": "equals-null",
    "sql": "SELECT COUNT(*) FROM employees WHERE salary = NULL;",
    "options": [
      "0",
      "1",
      "8",
      "ERROR"
    ],
    "answer": "0",
    "why": "salary = NULL tidak pernah TRUE, juga untuk Fajar. Tidak ada error, hanya nol baris.",
    "link": {
      "href": "/learn/sql/where#_7-2-kenapa-null-tidak-pernah-bekerja",
      "label": "7.2 Kenapa = NULL tidak pernah bekerja"
    }
  },
  {
    "id": "not-in-null",
    "sql": "SELECT COUNT(*) FROM departments\nWHERE id NOT IN (SELECT dept_id FROM employees);",
    "options": [
      "0",
      "1",
      "4",
      "ERROR"
    ],
    "answer": "0",
    "why": "Daftar dari subquery berisi NULL milik Eko, jadi NOT IN tidak pernah TRUE. Finance pun tidak lolos.",
    "link": {
      "href": "/learn/sql/where#_7-5-jebakan-besar-not-in-dengan-null-di-dalam-daftar",
      "label": "7.5 Jebakan besar: NOT IN dengan NULL di dalam daftar"
    }
  },
  {
    "id": "desc-null-first",
    "sql": "SELECT name FROM employees\nORDER BY salary DESC\nLIMIT 1;",
    "options": [
      "Budi",
      "Fajar",
      "Agus",
      "Eko"
    ],
    "answer": "Fajar",
    "why": "Di PostgreSQL, DESC menaruh NULL paling atas. Fajar yang gajinya kosong menjadi \"tertinggi\".",
    "link": {
      "href": "/learn/sql/select#_7-6-order-by-mengurutkan-hasil",
      "label": "7.6 ORDER BY: mengurutkan hasil"
    }
  },
  {
    "id": "left-join-where",
    "sql": "SELECT COUNT(*)\nFROM employees e\nLEFT JOIN orders o ON o.employee_id = e.id\nWHERE o.amount > 300;",
    "options": [
      "3",
      "8",
      "6",
      "10"
    ],
    "answer": "3",
    "why": "Syarat tabel kanan di WHERE membuang baris tanpa pesanan. LEFT JOIN menjadi INNER JOIN.",
    "link": {
      "href": "/learn/sql/join#_3-6-jebakan-besar-where-yang-membunuh-left-join",
      "label": "3.6 Jebakan besar: WHERE yang membunuh LEFT JOIN"
    }
  },
  {
    "id": "count-star-left-join",
    "sql": "SELECT COUNT(*)\nFROM departments d\nLEFT JOIN employees e ON e.dept_id = d.id\nWHERE d.dept_name = 'Finance';",
    "options": [
      "0",
      "1",
      "NULL",
      "4"
    ],
    "answer": "1",
    "why": "LEFT JOIN tetap memberi Finance satu baris berisi NULL, dan COUNT(*) menghitungnya. Pakai COUNT(e.id).",
    "link": {
      "href": "/learn/sql/join#_3-5-pola-paling-penting-menghitung-termasuk-yang-nol",
      "label": "3.5 Pola paling penting: menghitung termasuk yang nol"
    }
  },
  {
    "id": "fan-out-sum",
    "sql": "SELECT SUM(e.salary)::int\nFROM employees e\nJOIN orders o ON o.employee_id = e.id;",
    "options": [
      "22000",
      "34000",
      "48000",
      "2200"
    ],
    "answer": "34000",
    "why": "Andi punya tiga pesanan, jadi gajinya ikut terjumlah tiga kali: 6000 × 3 + 7500 + 8500.",
    "link": {
      "href": "/learn/sql/join#_8-1-masalahnya-fan-out",
      "label": "8.1 Masalahnya (fan-out)"
    }
  },
  {
    "id": "case-else-null",
    "sql": "SELECT CASE WHEN salary >= 6000 THEN 'Sedang'\n            ELSE 'Rendah' END\nFROM employees WHERE name = 'Fajar';",
    "options": [
      "Sedang",
      "Rendah",
      "NULL",
      "ERROR"
    ],
    "answer": "Rendah",
    "why": "Gaji NULL tidak memenuhi WHEN mana pun, sehingga jatuh ke ELSE.",
    "link": {
      "href": "/learn/sql/case-functions#_1-4-jebakan-2-null-jatuh-ke-else",
      "label": "1.4 Jebakan 2: NULL jatuh ke ELSE"
    }
  },
  {
    "id": "window-after-where",
    "sql": "SELECT RANK() OVER (ORDER BY salary DESC NULLS LAST)\nFROM employees\nWHERE name = 'Andi';",
    "options": [
      "1",
      "5",
      "4",
      "3"
    ],
    "answer": "1",
    "why": "WHERE dijalankan sebelum window function. Yang tersisa hanya Andi, jadi ia peringkat 1.",
    "link": {
      "href": "/learn/sql/window-functions#_1-5-posisi-window-function-dalam-urutan-eksekusi",
      "label": "1.5 Posisi window function dalam urutan eksekusi"
    }
  },
  {
    "id": "dense-rank-andi",
    "sql": "SELECT r FROM (\n  SELECT name, DENSE_RANK() OVER (ORDER BY salary DESC NULLS LAST) AS r\n  FROM employees) x\nWHERE name = 'Andi';",
    "options": [
      "4",
      "5",
      "3",
      "1"
    ],
    "answer": "4",
    "why": "Budi 1, Agus 2, Ayu dan Dewi sama-sama 3, lalu Andi 4. DENSE_RANK tidak meloncat.",
    "link": {
      "href": "/learn/sql/window-functions#_2-1-tiga-fungsi-peringkat-utama",
      "label": "2.1 Tiga fungsi peringkat utama"
    }
  },
  {
    "id": "rank-andi",
    "sql": "SELECT r FROM (\n  SELECT name, RANK() OVER (ORDER BY salary DESC NULLS LAST) AS r\n  FROM employees) x\nWHERE name = 'Andi';",
    "options": [
      "4",
      "5",
      "3",
      "6"
    ],
    "answer": "5",
    "why": "Ayu dan Dewi berbagi peringkat 3, lalu RANK meloncat: Andi 5.",
    "link": {
      "href": "/learn/sql/window-functions#_2-1-tiga-fungsi-peringkat-utama",
      "label": "2.1 Tiga fungsi peringkat utama"
    }
  },
  {
    "id": "union-dedup",
    "sql": "SELECT COUNT(*) FROM (\n  SELECT city FROM employees\n  UNION\n  SELECT city FROM employees) t;",
    "options": [
      "16",
      "8",
      "4",
      "1"
    ],
    "answer": "4",
    "why": "UNION membuang semua baris kembar; tinggal empat kota.",
    "link": {
      "href": "/learn/sql/cheatsheet#_6-4-union-intersect-except",
      "label": "6.4 UNION, INTERSECT, EXCEPT"
    }
  },
  {
    "id": "between-timestamp",
    "sql": "SELECT TIMESTAMP '2026-01-31 10:00'\n       BETWEEN '2026-01-01' AND '2026-01-31';",
    "options": [
      "t",
      "f",
      "NULL",
      "ERROR"
    ],
    "answer": "f",
    "why": "Batas atas dibaca 31 Januari pukul 00.00, jadi pukul 10.00 di hari itu tidak masuk.",
    "link": {
      "href": "/learn/sql/where#_5-3-between-untuk-tanggal-dan-jebakannya",
      "label": "5.3 BETWEEN untuk tanggal dan jebakannya"
    }
  },
  {
    "id": "coalesce-first",
    "sql": "SELECT COALESCE(NULL, 0, 5);",
    "options": [
      "0",
      "5",
      "NULL",
      "ERROR"
    ],
    "answer": "0",
    "why": "COALESCE mengambil nilai pertama yang tidak NULL. Nol adalah nilai, bukan NULL.",
    "link": {
      "href": "/learn/sql/case-functions#_2-1-coalesce-nilai-pertama-yang-bukan-null",
      "label": "2.1 COALESCE: nilai pertama yang bukan NULL"
    }
  },
  {
    "id": "nullif-equal",
    "sql": "SELECT NULLIF(5, 5);",
    "options": [
      "5",
      "0",
      "NULL",
      "ERROR"
    ],
    "answer": "NULL",
    "why": "NULLIF menghasilkan NULL bila kedua nilainya sama.",
    "link": {
      "href": "/learn/sql/case-functions#_2-2-nullif-mengubah-nilai-tertentu-menjadi-null",
      "label": "2.2 NULLIF: mengubah nilai tertentu menjadi NULL"
    }
  },
  {
    "id": "pipe-null",
    "sql": "SELECT 'Andi' || NULL;",
    "options": [
      "Andi",
      "NULL",
      "AndiNULL",
      "ERROR"
    ],
    "answer": "NULL",
    "why": "Menggabungkan teks dengan NULL lewat || menghasilkan NULL.",
    "link": {
      "href": "/learn/sql/select#_7-3-menghitung-di-dalam-select",
      "label": "7.3 Menghitung di dalam SELECT"
    }
  },
  {
    "id": "concat-null",
    "sql": "SELECT CONCAT('Andi', NULL);",
    "options": [
      "Andi",
      "NULL",
      "AndiNULL",
      "ERROR"
    ],
    "answer": "Andi",
    "why": "CONCAT mengabaikan NULL, berbeda dengan ||.",
    "link": {
      "href": "/learn/sql/case-functions#_3-5-menggabungkan-teks-dan-kode-berformat",
      "label": "3.5 Menggabungkan teks dan kode berformat"
    }
  },
  {
    "id": "count-distinct",
    "sql": "SELECT COUNT(DISTINCT city) FROM employees;",
    "options": [
      "4",
      "8",
      "5",
      "3"
    ],
    "answer": "4",
    "why": "Jakarta, Bandung, Surabaya, Medan.",
    "link": {
      "href": "/learn/sql/group-by#_2-2-count-tiga-bentuk-yang-wajib-dibedakan",
      "label": "2.2 COUNT: tiga bentuk yang wajib dibedakan"
    }
  },
  {
    "id": "group-null",
    "sql": "SELECT COUNT(*) FROM (\n  SELECT dept_id FROM employees GROUP BY dept_id) t;",
    "options": [
      "3",
      "4",
      "5",
      "8"
    ],
    "answer": "4",
    "why": "Tiga departemen ditambah satu kelompok NULL milik Eko. GROUP BY mengumpulkan NULL menjadi satu kelompok.",
    "link": {
      "href": "/learn/sql/group-by#_3-4-group-by-dan-null-null-membentuk-satu-kelompok",
      "label": "3.4 GROUP BY dan NULL: NULL membentuk satu kelompok"
    }
  },
  {
    "id": "sum-empty",
    "sql": "SELECT SUM(salary) FROM employees WHERE city = 'Bali';",
    "options": [
      "0",
      "NULL",
      "ERROR",
      "(0 baris)"
    ],
    "answer": "NULL",
    "why": "Agregat tanpa GROUP BY selalu mengembalikan satu baris. SUM dari nol baris adalah NULL, bukan 0.",
    "link": {
      "href": "/learn/sql/group-by#_2-5-agregat-pada-tabel-atau-hasil-filter-yang-kosong",
      "label": "2.5 Agregat pada tabel atau hasil filter yang kosong"
    }
  },
  {
    "id": "count-empty",
    "sql": "SELECT COUNT(*) FROM employees WHERE city = 'Bali';",
    "options": [
      "0",
      "NULL",
      "ERROR",
      "(0 baris)"
    ],
    "answer": "0",
    "why": "Berbeda dengan SUM, COUNT dari nol baris adalah 0.",
    "link": {
      "href": "/learn/sql/group-by#_2-5-agregat-pada-tabel-atau-hasil-filter-yang-kosong",
      "label": "2.5 Agregat pada tabel atau hasil filter yang kosong"
    }
  },
  {
    "id": "like-case",
    "sql": "SELECT COUNT(*) FROM employees WHERE name LIKE 'a%';",
    "options": [
      "0",
      "3",
      "4",
      "8"
    ],
    "answer": "0",
    "why": "LIKE membedakan huruf besar dan kecil di PostgreSQL; semua nama diawali huruf besar. Pakai ILIKE.",
    "link": {
      "href": "/learn/sql/where#_6-2-huruf-besar-kecil-saat-like",
      "label": "6.2 Huruf besar/kecil saat LIKE"
    }
  },
  {
    "id": "month-end",
    "sql": "SELECT DATE '2025-01-31' + INTERVAL '1 month';",
    "options": [
      "2025-02-28 00:00:00",
      "2025-03-03 00:00:00",
      "2025-03-01 00:00:00",
      "ERROR"
    ],
    "answer": "2025-02-28 00:00:00",
    "why": "Menambah satu bulan ke tanggal 31 berhenti di hari terakhir bulan berikutnya.",
    "link": {
      "href": "/learn/sql/case-functions#_6-6-aritmetika-tanggal",
      "label": "6.6 Aritmetika tanggal"
    }
  },
  {
    "id": "dow-sunday",
    "sql": "SELECT EXTRACT(DOW FROM DATE '2025-01-05');",
    "options": [
      "0",
      "1",
      "6",
      "7"
    ],
    "answer": "0",
    "why": "5 Januari 2025 hari Minggu. DOW menomori Minggu = 0; ISODOW menomorinya 7.",
    "link": {
      "href": "/learn/sql/case-functions#_6-3-extract-mengambil-bagian-tanggal",
      "label": "6.3 EXTRACT: mengambil bagian tanggal"
    }
  },
  {
    "id": "inner-join-count",
    "sql": "SELECT COUNT(*)\nFROM employees e\nJOIN departments d ON d.id = e.dept_id;",
    "options": [
      "7",
      "8",
      "4",
      "32"
    ],
    "answer": "7",
    "why": "Eko tidak punya departemen, jadi INNER JOIN membuangnya.",
    "link": {
      "href": "/learn/sql/join#_2-1-konsep",
      "label": "2.1 Konsep"
    }
  },
  {
    "id": "comma-join",
    "sql": "SELECT COUNT(*) FROM employees, departments;",
    "options": [
      "32",
      "8",
      "7",
      "4"
    ],
    "answer": "32",
    "why": "Koma tanpa syarat = CROSS JOIN: 8 × 4.",
    "link": {
      "href": "/learn/sql/join#bab-6-cross-join",
      "label": "Bab 6: CROSS JOIN"
    }
  },
  {
    "id": "second-highest",
    "sql": "SELECT MAX(salary)::int FROM employees\nWHERE salary < (SELECT MAX(salary) FROM employees);",
    "options": [
      "8500",
      "9000",
      "7500",
      "NULL"
    ],
    "answer": "8500",
    "why": "Gaji tertinggi kedua: nilai terbesar yang lebih kecil dari 9000.",
    "link": {
      "href": "/learn/sql/subquery-cte#_2-2-mencari-orangnya-bukan-hanya-nilainya",
      "label": "2.2 Mencari orangnya, bukan hanya nilainya"
    }
  },
  {
    "id": "running-total-ties",
    "sql": "SELECT berjalan::int FROM (\n  SELECT name, SUM(salary) OVER (ORDER BY salary) AS berjalan\n  FROM employees WHERE dept_id = 1) x\nWHERE name = 'Ayu';",
    "options": [
      "13500",
      "21000",
      "7500",
      "6000"
    ],
    "answer": "21000",
    "why": "Bingkai bawaan RANGE menghitung Ayu dan Dewi (sama-sama 7500) bersamaan: 6000 + 7500 + 7500.",
    "link": {
      "href": "/learn/sql/window-functions#_6-3-frame-bawaan-dan-jebakan-nilai-kembar",
      "label": "6.3 Frame bawaan dan jebakan nilai kembar"
    }
  }
]

export const DRILL_WRITE: WriteTask[] = [
  {
    "id": "top3-salary",
    "ask": "Tampilkan nama dan gaji tiga karyawan bergaji tertinggi. Gaji yang kosong jangan muncul di atas.",
    "must": [
      "ORDER BY",
      "DESC",
      "NULLS LAST",
      "LIMIT"
    ],
    "key": "SELECT name, salary\nFROM employees\nORDER BY salary DESC NULLS LAST, name\nLIMIT 3;",
    "result": "name | salary\n-----+--------\nBudi | 9000.00\nAgus | 8500.00\nAyu  | 7500.00",
    "note": "Ayu dan Dewi sama-sama 7500 di posisi ketiga; name sebagai penentu membuat hasilnya selalu sama. Tanyakan ke peminta apakah yang seri ikut semua.",
    "link": {
      "href": "/learn/sql/select#_7-7-limit-dan-offset-membatasi-jumlah-baris",
      "label": "7.7 LIMIT dan OFFSET: membatasi jumlah baris"
    }
  },
  {
    "id": "count-per-city",
    "ask": "Berapa karyawan di setiap kota? Urutkan dari yang terbanyak.",
    "must": [
      "COUNT",
      "GROUP BY",
      "ORDER BY"
    ],
    "key": "SELECT city, COUNT(*) AS jumlah\nFROM employees\nGROUP BY city\nORDER BY jumlah DESC, city;",
    "result": "city     | jumlah\n---------+-------\nJakarta  | 4\nBandung  | 2\nMedan    | 1\nSurabaya | 1",
    "note": "Medan dan Surabaya sama-sama 1; city sebagai penentu urutan.",
    "link": {
      "href": "/learn/sql/group-by#_3-7-mengurutkan-hasil-group-by",
      "label": "3.7 Mengurutkan hasil GROUP BY"
    }
  },
  {
    "id": "city-min-two",
    "ask": "Kota mana saja yang punya minimal dua karyawan?",
    "must": [
      "GROUP BY",
      "HAVING",
      "COUNT"
    ],
    "key": "SELECT city, COUNT(*) AS jumlah\nFROM employees\nGROUP BY city\nHAVING COUNT(*) >= 2\nORDER BY city;",
    "result": "city    | jumlah\n--------+-------\nBandung | 2\nJakarta | 4",
    "note": "Syarat atas hasil COUNT ditulis di HAVING, bukan di WHERE.",
    "link": {
      "href": "/learn/sql/group-by#_4-1-kenapa-butuh-having",
      "label": "4.1 Kenapa butuh HAVING?"
    }
  },
  {
    "id": "dept-headcount",
    "ask": "Semua departemen beserta jumlah karyawannya, termasuk departemen yang belum punya karyawan.",
    "must": [
      "LEFT JOIN",
      "COUNT(E.ID)",
      "GROUP BY"
    ],
    "key": "SELECT d.dept_name, COUNT(e.id) AS jumlah\nFROM departments d\nLEFT JOIN employees e ON e.dept_id = d.id\nGROUP BY d.id, d.dept_name\nORDER BY d.id;",
    "result": "dept_name | jumlah\n----------+-------\nSales     | 3\nIT        | 3\nHR        | 1\nFinance   | 0",
    "note": "COUNT(e.id), bukan COUNT(*): dengan COUNT(*), Finance tercatat 1. Kata kunci \"COUNT(e.id)\" mengandaikan alias e untuk employees.",
    "link": {
      "href": "/learn/sql/join#_3-5-pola-paling-penting-menghitung-termasuk-yang-nol",
      "label": "3.5 Pola paling penting: menghitung termasuk yang nol"
    }
  },
  {
    "id": "dept-without-staff",
    "ask": "Departemen mana yang belum punya karyawan?",
    "must": [
      "NOT EXISTS"
    ],
    "key": "SELECT d.dept_name\nFROM departments d\nWHERE NOT EXISTS (\n  SELECT 1 FROM employees e WHERE e.dept_id = d.id\n);",
    "result": "dept_name\n---------\nFinance",
    "note": "NOT IN akan memberi hasil kosong karena dept_id Eko NULL. LEFT JOIN … WHERE e.id IS NULL juga benar.",
    "link": {
      "href": "/learn/sql/subquery-cte#_4-3-not-exists-yang-tidak-punya-pasangan-anti-join",
      "label": "4.3 NOT EXISTS: yang tidak punya pasangan (anti-join)"
    }
  },
  {
    "id": "above-average",
    "ask": "Siapa saja yang gajinya di atas rata-rata perusahaan?",
    "must": [
      "AVG",
      "SELECT"
    ],
    "key": "SELECT name, salary\nFROM employees\nWHERE salary > (SELECT AVG(salary) FROM employees)\nORDER BY salary DESC, name;",
    "result": "name | salary\n-----+--------\nBudi | 9000.00\nAgus | 8500.00\nAyu  | 7500.00\nDewi | 7500.00",
    "note": "Rata-rata 6.857,14 dihitung dari 7 gaji; Fajar tidak bisa dibandingkan.",
    "link": {
      "href": "/learn/sql/subquery-cte#_2-1-di-where-membandingkan-dengan-hasil-perhitungan",
      "label": "2.1 Di WHERE: membandingkan dengan hasil perhitungan"
    }
  },
  {
    "id": "top-per-dept",
    "ask": "Siapa bergaji tertinggi di setiap departemen? Kalau ada yang seri, tampilkan semuanya.",
    "must": [
      "RANK",
      "PARTITION BY",
      "WITH"
    ],
    "key": "WITH r AS (\n  SELECT name, dept_id, salary,\n         RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC NULLS LAST) AS rk\n  FROM employees\n)\nSELECT name, dept_id, salary\nFROM r\nWHERE rk = 1\nORDER BY dept_id NULLS LAST, name;",
    "result": "name  | dept_id | salary\n------+---------+--------\nAyu   | 1       | 7500.00\nDewi  | 1       | 7500.00\nBudi  | 2       | 9000.00\nCitra | 3       | 5000.00\nEko   | NULL    | 4500.00",
    "note": "RANK (atau DENSE_RANK) menampilkan Ayu dan Dewi bersama. ROW_NUMBER memilih salah satu secara sembarang. Eko muncul sebagai kelompok NULL.",
    "link": {
      "href": "/learn/sql/window-functions#_3-1-pola-dasar",
      "label": "3.1 Pola dasar"
    }
  },
  {
    "id": "monthly-growth",
    "ask": "Total penjualan per bulan dan selisihnya dengan bulan sebelumnya.",
    "must": [
      "DATE_TRUNC",
      "SUM",
      "LAG"
    ],
    "key": "WITH b AS (\n  SELECT DATE_TRUNC('month', order_date)::date AS bulan, SUM(amount) AS total\n  FROM orders\n  GROUP BY 1\n)\nSELECT bulan, total, total - LAG(total) OVER (ORDER BY bulan) AS selisih\nFROM b\nORDER BY bulan;",
    "result": "bulan      | total   | selisih\n-----------+---------+--------\n2025-01-01 | 800.00  | NULL\n2025-02-01 | 1100.00 | 300.00\n2025-03-01 | 300.00  | -800.00",
    "note": "Data Maret baru sampai tanggal 5; sebutkan itu sebelum orang menyimpulkan penjualan anjlok.",
    "link": {
      "href": "/learn/sql/window-functions#_7-4-pertumbuhan-dari-bulan-ke-bulan",
      "label": "7.4 Pertumbuhan dari bulan ke bulan"
    }
  },
  {
    "id": "running-total",
    "ask": "Total berjalan nilai pesanan, diurutkan menurut tanggal.",
    "must": [
      "SUM",
      "OVER",
      "ORDER BY"
    ],
    "key": "SELECT id, order_date, amount,\n       SUM(amount) OVER (ORDER BY order_date, id) AS berjalan\nFROM orders\nORDER BY order_date, id;",
    "result": "id  | order_date | amount | berjalan\n----+------------+--------+---------\n101 | 2025-01-05 | 500.00 | 500.00\n102 | 2025-01-20 | 300.00 | 800.00\n103 | 2025-02-02 | 700.00 | 1500.00\n104 | 2025-02-10 | 400.00 | 1900.00\n105 | 2025-03-01 | 200.00 | 2100.00\n106 | 2025-03-05 | 100.00 | 2200.00",
    "note": "id sebagai penentu supaya pesanan di tanggal yang sama tidak mendapat total yang sama.",
    "link": {
      "href": "/learn/sql/window-functions#_5-1-order-by-di-dalam-over-mengubah-segalanya",
      "label": "5.1 ORDER BY di dalam OVER mengubah segalanya"
    }
  },
  {
    "id": "salary-category",
    "ask": "Beri kategori gaji: Tinggi (8000 ke atas), Sedang (6000 ke atas), sisanya Rendah. Gaji kosong ditulis 'Belum tercatat'.",
    "must": [
      "CASE",
      "IS NULL",
      "WHEN",
      "ELSE"
    ],
    "key": "SELECT name,\n  CASE WHEN salary IS NULL THEN 'Belum tercatat'\n       WHEN salary >= 8000 THEN 'Tinggi'\n       WHEN salary >= 6000 THEN 'Sedang'\n       ELSE 'Rendah' END AS kategori\nFROM employees\nORDER BY id;",
    "result": "name  | kategori\n------+---------------\nAndi  | Sedang\nBudi  | Tinggi\nAyu   | Sedang\nCitra | Rendah\nAgus  | Tinggi\nDewi  | Sedang\nEko   | Rendah\nFajar | Belum tercatat",
    "note": "IS NULL harus di baris pertama; kalau tidak, Fajar jatuh ke ELSE.",
    "link": {
      "href": "/learn/sql/case-functions#_1-4-jebakan-2-null-jatuh-ke-else",
      "label": "1.4 Jebakan 2: NULL jatuh ke ELSE"
    }
  },
  {
    "id": "clean-emails",
    "ask": "Daftar email kontak yang sudah dirapikan: huruf kecil, tanpa spasi di awal dan akhir. Kontak tanpa email dilewati.",
    "must": [
      "LOWER",
      "TRIM",
      "IS NOT NULL"
    ],
    "key": "SELECT LOWER(TRIM(email)) AS email\nFROM contacts\nWHERE email IS NOT NULL\nORDER BY 1;",
    "result": "email\n-------------------------\nandi@mail.com\nbudi@mail.com\ndewi.lestari@kantor.co.id",
    "note": "Ini hanya tampilan; data aslinya baru berubah dengan UPDATE.",
    "link": {
      "href": "/learn/sql/case-functions#_3-3-membersihkan-dan-memecah-email",
      "label": "3.3 Membersihkan dan memecah email"
    }
  },
  {
    "id": "all-reports",
    "ask": "Siapa saja bawahan Tono, langsung maupun tidak langsung?",
    "must": [
      "WITH RECURSIVE",
      "UNION ALL"
    ],
    "key": "WITH RECURSIVE b AS (\n  SELECT id, name FROM org WHERE manager_id = (SELECT id FROM org WHERE name = 'Tono')\n  UNION ALL\n  SELECT o.id, o.name FROM org o JOIN b ON o.manager_id = b.id\n)\nSELECT name FROM b;",
    "result": "name\n-----\nWawan\nYudi",
    "note": "Bagian awal: bawahan langsung. Bagian rekursif: bawahan dari yang sudah ditemukan.",
    "link": {
      "href": "/learn/sql/subquery-cte#_8-3-hierarki-ke-bawah-semua-bawahan",
      "label": "8.3 Hierarki ke bawah: semua bawahan"
    }
  },
  {
    "id": "safe-raise",
    "ask": "Naikkan gaji departemen IT 10% di tabel emp_latihan. Lihat dulu hasilnya sebelum disimpan.",
    "must": [
      "BEGIN",
      "UPDATE",
      "WHERE",
      "RETURNING"
    ],
    "key": "BEGIN;\nUPDATE emp_latihan\nSET salary = salary * 1.10\nWHERE dept_id = 2\nRETURNING name, salary;\nROLLBACK;  -- ganti COMMIT bila hasilnya benar",
    "result": "name  | salary\n------+--------\nBudi  | 9900.00\nAgus  | 9350.00\nFajar | NULL",
    "note": "UPDATE 3, tapi gaji Fajar tetap NULL. RETURNING memperlihatkannya sebelum kamu memutuskan COMMIT.",
    "link": {
      "href": "/learn/sql/modifying-data#_3-7-returning-pada-update",
      "label": "3.7 RETURNING pada UPDATE"
    }
  },
  {
    "id": "orphan-orders",
    "ask": "Pesanan mana yang tercatat atas karyawan yang tidak ada di tabel employees?",
    "must": [
      "NOT EXISTS"
    ],
    "key": "SELECT o.*\nFROM orders o\nWHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.id = o.employee_id);",
    "result": "id  | employee_id | amount | order_date\n----+-------------+--------+-----------\n106 | 9           | 100.00 | 2025-03-05",
    "note": "LEFT JOIN employees … WHERE e.id IS NULL juga benar.",
    "link": {
      "href": "/learn/sql/join#_9-1-anti-join-mencari-yang-tidak-punya-pasangan",
      "label": "9.1 Anti-join: mencari yang tidak punya pasangan"
    }
  },
  {
    "id": "city-percent",
    "ask": "Berapa persen karyawan di setiap kota terhadap seluruh karyawan?",
    "must": [
      "COUNT",
      "GROUP BY",
      "100.0"
    ],
    "key": "SELECT city, COUNT(*) AS jumlah,\n       ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 1) AS persen\nFROM employees\nGROUP BY city\nORDER BY jumlah DESC, city;",
    "result": "city     | jumlah | persen\n---------+--------+-------\nJakarta  | 4      | 50.0\nBandung  | 2      | 25.0\nMedan    | 1      | 12.5\nSurabaya | 1      | 12.5",
    "note": "Tanpa 100.0 (desimal), pembagian bilangan bulat membuat persennya 0. Subquery (SELECT COUNT(*) FROM employees) sebagai pembagi juga benar.",
    "link": {
      "href": "/learn/sql/window-functions#_4-3-persentase-terhadap-total",
      "label": "4.3 Persentase terhadap total"
    }
  },
  {
    "id": "tenure-years",
    "ask": "Masa kerja setiap karyawan dalam tahun penuh, per 1 Januari 2026.",
    "must": [
      "AGE",
      "EXTRACT"
    ],
    "key": "SELECT name,\n       EXTRACT(YEAR FROM AGE(DATE '2026-01-01', hired_at)) AS tahun_penuh\nFROM employees\nORDER BY hired_at;",
    "result": "name  | tahun_penuh\n------+------------\nCitra | 5\nBudi  | 4\nAndi  | 3\nAgus  | 3\nAyu   | 2\nDewi  | 1\nEko   | 0\nFajar | 0",
    "note": "Tahun penuh membuang sisa bulan: Ayu 2 tahun, padahal hampir 3.",
    "link": {
      "href": "/learn/sql/case-functions#_6-7-age-menghitung-masa-kerja-dan-umur",
      "label": "6.7 AGE: menghitung masa kerja dan umur"
    }
  }
]
