// Berkas ini dihasilkan oleh scripts/flashcards/generate.mjs; jangan disunting tangan.
// Setiap `result` dan `fixResult` adalah keluaran PostgreSQL yang sebenarnya:
// contoh dijalankan di salinan database baru per kartu, berisi data seri Learn SQL
// (Section 1, 4, 5, 6) ditambah tabel latihan Section 8 dan 9.
// Waktu di rencana EXPLAIN ANALYZE diganti "…" karena berbeda di setiap mesin.

import type { Flashcard } from './flashcards-logic'

export const FLASHCARDS: Flashcard[] = [
  {
    "id": "select",
    "group": "clauses",
    "front": "SELECT kolom, ekspresi",
    "what": "Memilih kolom atau hasil hitungan yang ditampilkan.",
    "when": "Setiap query yang membaca data.",
    "trap": "Tanpa ORDER BY, urutan baris tidak dijamin.",
    "example": "SELECT name, salary * 12 AS gaji_tahunan\nFROM employees\nWHERE id = 1;",
    "result": "name | gaji_tahunan\n-----+-------------\nAndi | 72000.00",
    "link": {
      "href": "/learn/sql/select#_7-1-select-from-mengambil-kolom-dari-tabel",
      "label": "7.1 SELECT ... FROM: mengambil kolom dari tabel"
    }
  },
  {
    "id": "from",
    "group": "clauses",
    "front": "FROM tabel",
    "what": "Menyebut tabel sumber data. Dikerjakan paling awal, sebelum WHERE dan SELECT.",
    "when": "Hampir selalu bersama SELECT.",
    "example": "SELECT COUNT(*) FROM departments;",
    "result": "count\n-----\n4",
    "link": {
      "href": "/learn/sql/select#bab-8-urutan-menulis-berbeda-dengan-urutan-kerja",
      "label": "Bab 8: Urutan menulis berbeda dengan urutan kerja"
    }
  },
  {
    "id": "where",
    "group": "clauses",
    "front": "WHERE syarat",
    "what": "Menyaring baris sebelum dikelompokkan dan ditampilkan.",
    "when": "Hanya baris tertentu yang dibutuhkan.",
    "trap": "Alias dari SELECT belum dikenal di WHERE, karena WHERE dikerjakan lebih dulu.",
    "example": "SELECT name FROM employees\nWHERE city = 'Bandung';",
    "result": "name\n----\nBudi\nAgus",
    "link": {
      "href": "/learn/sql/where#_1-1-apa-itu-where",
      "label": "1.1 Apa itu WHERE?"
    }
  },
  {
    "id": "group-by",
    "group": "clauses",
    "front": "GROUP BY kolom",
    "what": "Mengumpulkan baris bernilai sama menjadi satu kelompok, satu baris hasil per kelompok.",
    "when": "\"Per kota\", \"per departemen\", \"per bulan\".",
    "trap": "Kolom di SELECT harus ada di GROUP BY atau dibungkus fungsi agregat. NULL membentuk satu kelompok sendiri.",
    "example": "SELECT city, COUNT(*)\nFROM employees\nGROUP BY city\nORDER BY city;",
    "result": "city     | count\n---------+------\nBandung  | 2\nJakarta  | 4\nMedan    | 1\nSurabaya | 1",
    "link": {
      "href": "/learn/sql/group-by#_3-1-apa-itu-group-by",
      "label": "3.1 Apa itu GROUP BY?"
    }
  },
  {
    "id": "having",
    "group": "clauses",
    "front": "HAVING syarat_agregat",
    "what": "Menyaring kelompok setelah GROUP BY.",
    "when": "Syarat pada hasil agregat: \"kota dengan minimal 2 karyawan\".",
    "trap": "Syarat untuk baris biasa tetap di WHERE. Fungsi agregat tidak boleh di WHERE.",
    "example": "SELECT city, COUNT(*)\nFROM employees\nGROUP BY city\nHAVING COUNT(*) >= 2\nORDER BY city;",
    "result": "city    | count\n--------+------\nBandung | 2\nJakarta | 4",
    "link": {
      "href": "/learn/sql/group-by#_4-1-kenapa-butuh-having",
      "label": "4.1 Kenapa butuh HAVING?"
    }
  },
  {
    "id": "order-by",
    "group": "clauses",
    "front": "ORDER BY kolom [ASC | DESC] [NULLS FIRST | LAST]",
    "what": "Mengurutkan hasil.",
    "when": "Setiap kali urutan penting.",
    "trap": "Di PostgreSQL, DESC menaruh NULL paling atas. Nilai kembar butuh kolom penentu terakhir.",
    "example": "SELECT name, salary\nFROM employees\nORDER BY salary DESC NULLS LAST, name\nLIMIT 3;",
    "result": "name | salary\n-----+--------\nBudi | 9000.00\nAgus | 8500.00\nAyu  | 7500.00",
    "link": {
      "href": "/learn/sql/select#_7-6-order-by-mengurutkan-hasil",
      "label": "7.6 ORDER BY: mengurutkan hasil"
    }
  },
  {
    "id": "limit",
    "group": "clauses",
    "front": "LIMIT n",
    "what": "Membatasi jumlah baris hasil.",
    "when": "Top N, melihat contoh data.",
    "trap": "LIMIT memotong kaku: nilai kembar di batas bisa terpotong sembarang.",
    "example": "SELECT name, hired_at\nFROM employees\nORDER BY hired_at DESC\nLIMIT 2;",
    "result": "name  | hired_at\n------+-----------\nFajar | 2025-08-01\nEko   | 2025-05-12",
    "link": {
      "href": "/learn/sql/select#_7-7-limit-dan-offset-membatasi-jumlah-baris",
      "label": "7.7 LIMIT dan OFFSET: membatasi jumlah baris"
    }
  },
  {
    "id": "offset",
    "group": "clauses",
    "front": "OFFSET n",
    "what": "Melewati n baris pertama.",
    "when": "Halaman kedua, ketiga, dan seterusnya untuk data kecil.",
    "trap": "OFFSET tetap membaca semua baris yang dilewati. Untuk data besar, pakai keyset pagination.",
    "example": "SELECT id, name\nFROM employees\nORDER BY id\nLIMIT 3 OFFSET 3;",
    "result": "id | name\n---+------\n4  | Citra\n5  | Agus\n6  | Dewi",
    "link": {
      "href": "/learn/sql/select#_7-7-limit-dan-offset-membatasi-jumlah-baris",
      "label": "7.7 LIMIT dan OFFSET: membatasi jumlah baris"
    }
  },
  {
    "id": "fetch-first",
    "group": "clauses",
    "front": "FETCH FIRST n ROWS ONLY",
    "what": "Bentuk standar SQL untuk LIMIT.",
    "when": "Query yang juga harus berjalan di database lain, misalnya SQL Server atau Oracle.",
    "example": "SELECT name, salary\nFROM employees\nORDER BY salary DESC NULLS LAST\nFETCH FIRST 2 ROWS ONLY;",
    "result": "name | salary\n-----+--------\nBudi | 9000.00\nAgus | 8500.00",
    "link": {
      "href": "/learn/sql/select#_7-7-limit-dan-offset-membatasi-jumlah-baris",
      "label": "7.7 LIMIT dan OFFSET: membatasi jumlah baris"
    }
  },
  {
    "id": "distinct",
    "group": "clauses",
    "front": "SELECT DISTINCT kolom",
    "what": "Membuang baris kembar dari hasil.",
    "when": "Daftar nilai unik: \"kota mana saja?\".",
    "trap": "Berlaku untuk kombinasi semua kolom yang dipilih, bukan satu kolom saja.",
    "example": "SELECT DISTINCT city\nFROM employees\nORDER BY city;",
    "result": "city\n--------\nBandung\nJakarta\nMedan\nSurabaya",
    "link": {
      "href": "/learn/sql/select#_7-5-distinct-membuang-baris-kembar",
      "label": "7.5 DISTINCT: membuang baris kembar"
    }
  },
  {
    "id": "distinct-on",
    "group": "clauses",
    "front": "SELECT DISTINCT ON (kolom) …",
    "what": "Mengambil satu baris pertama dari setiap kelompok (khusus PostgreSQL).",
    "when": "Gaji tertinggi per kota, pesanan terakhir per pelanggan.",
    "trap": "ORDER BY menentukan baris mana yang diambil, dan kolom DISTINCT ON harus paling depan di ORDER BY.",
    "example": "SELECT DISTINCT ON (city) city, name, salary\nFROM employees\nORDER BY city, salary DESC NULLS LAST, name;",
    "result": "city     | name  | salary\n---------+-------+--------\nBandung  | Budi  | 9000.00\nJakarta  | Ayu   | 7500.00\nMedan    | Eko   | 4500.00\nSurabaya | Citra | 5000.00",
    "link": {
      "href": "/learn/sql/select#_7-5-distinct-membuang-baris-kembar",
      "label": "7.5 DISTINCT: membuang baris kembar"
    }
  },
  {
    "id": "alias",
    "group": "clauses",
    "front": "ekspresi AS alias",
    "what": "Memberi nama sementara untuk kolom atau tabel.",
    "when": "Nama kolom hasil hitungan, nama pendek tabel di JOIN.",
    "trap": "Alias kolom boleh dipakai di ORDER BY, tidak boleh di WHERE.",
    "example": "SELECT name AS nama, salary * 12 AS gaji_tahunan\nFROM employees\nORDER BY gaji_tahunan DESC NULLS LAST\nLIMIT 2;",
    "result": "nama | gaji_tahunan\n-----+-------------\nBudi | 108000.00\nAgus | 102000.00",
    "link": {
      "href": "/learn/sql/select#_7-4-alias-memberi-nama-baru",
      "label": "7.4 Alias: memberi nama baru"
    }
  },
  {
    "id": "with",
    "group": "clauses",
    "front": "WITH nama AS (SELECT …)",
    "what": "CTE: memberi nama pada hasil query sementara, lalu dipakai seperti tabel.",
    "when": "Query bertingkat yang ingin dibaca langkah demi langkah.",
    "example": "WITH rata AS (SELECT AVG(salary) AS r FROM employees)\nSELECT name\nFROM employees, rata\nWHERE salary > r\nORDER BY name;",
    "result": "name\n----\nAgus\nAyu\nBudi\nDewi",
    "link": {
      "href": "/learn/sql/subquery-cte#_7-1-konsep",
      "label": "7.1 Konsep"
    }
  },
  {
    "id": "with-recursive",
    "group": "clauses",
    "front": "WITH RECURSIVE nama AS (awal UNION ALL langkah)",
    "what": "CTE yang memanggil dirinya sendiri, putaran demi putaran, sampai tidak ada baris baru.",
    "when": "Hierarki atasan-bawahan, kategori bertingkat, deret angka.",
    "trap": "Harus ada syarat berhenti. Data yang bersiklus bisa membuatnya berputar tanpa henti.",
    "example": "WITH RECURSIVE b AS (\n  SELECT id, name FROM org WHERE id = 3\n  UNION ALL\n  SELECT o.id, o.name FROM org o JOIN b ON o.manager_id = b.id\n)\nSELECT name FROM b;",
    "result": "name\n-----\nTono\nWawan\nYudi",
    "link": {
      "href": "/learn/sql/subquery-cte#_8-1-konsep",
      "label": "8.1 Konsep"
    }
  },
  {
    "id": "materialized",
    "group": "clauses",
    "front": "WITH nama AS MATERIALIZED (…)",
    "what": "Memaksa CTE dihitung sekali dan disimpan, bukan dilebur ke query utama.",
    "when": "CTE mahal yang dipakai berkali-kali, atau saat ingin mengendalikan rencana eksekusi.",
    "trap": "Tanpa kata ini, PostgreSQL 12+ biasanya melebur CTE ke query utama.",
    "example": "EXPLAIN (COSTS OFF)\nWITH x AS MATERIALIZED (SELECT * FROM employees)\nSELECT * FROM x WHERE id = 1;",
    "result": "CTE Scan on x\n  Filter: (id = 1)\n  CTE x\n    ->  Seq Scan on employees",
    "link": {
      "href": "/learn/sql/cheatsheet#_6-2-cte-with",
      "label": "6.2 CTE (WITH)"
    }
  },
  {
    "id": "cycle",
    "group": "clauses",
    "front": "CYCLE kolom SET penanda USING jalur",
    "what": "Menandai dan menghentikan jalur yang berputar di CTE rekursif.",
    "when": "Hierarki yang datanya mungkin bersiklus (A atasan B, B atasan A).",
    "example": "WITH RECURSIVE r(n) AS (\n  SELECT 1 UNION ALL SELECT n % 3 + 1 FROM r\n) CYCLE n SET ada_siklus USING jalur\nSELECT n, ada_siklus FROM r;",
    "result": "n | ada_siklus\n--+-----------\n1 | f\n2 | f\n3 | f\n1 | t",
    "link": {
      "href": "/learn/sql/subquery-cte#_8-6-bahaya-siklus",
      "label": "8.6 Bahaya siklus"
    }
  },
  {
    "id": "window-clause",
    "group": "clauses",
    "front": "WINDOW nama AS (…)",
    "what": "Memberi nama pada definisi OVER supaya bisa dipakai ulang.",
    "when": "Beberapa window function dengan OVER yang sama.",
    "example": "SELECT name, RANK() OVER w AS rnk\nFROM employees\nWHERE dept_id = 1\nWINDOW w AS (ORDER BY salary DESC)\nORDER BY rnk, name;",
    "result": "name | rnk\n-----+----\nAyu  | 1\nDewi | 1\nAndi | 3",
    "link": {
      "href": "/learn/sql/window-functions#_8-1-named-window-window",
      "label": "8.1 Named window (WINDOW)"
    }
  },
  {
    "id": "filter",
    "group": "clauses",
    "front": "agregat(…) FILTER (WHERE syarat)",
    "what": "Membatasi baris yang masuk ke satu fungsi agregat.",
    "when": "Beberapa hitungan bersyarat dalam satu query.",
    "trap": "Khusus PostgreSQL. Di database lain pakai SUM(CASE WHEN … THEN 1 ELSE 0 END).",
    "example": "SELECT COUNT(*) FILTER (WHERE city = 'Jakarta') AS jakarta,\n       COUNT(*) FILTER (WHERE city = 'Bandung') AS bandung\nFROM employees;",
    "result": "jakarta | bandung\n--------+--------\n4       | 2",
    "link": {
      "href": "/learn/sql/group-by#_6-2-cara-1-filter-postgresql",
      "label": "6.2 Cara 1: FILTER (PostgreSQL)"
    }
  },
  {
    "id": "rollup",
    "group": "clauses",
    "front": "GROUP BY ROLLUP (kolom)",
    "what": "Menambah baris total keseluruhan (dan subtotal) pada GROUP BY.",
    "when": "Laporan dengan baris total di bawah.",
    "trap": "Baris total ditandai NULL di kolom kelompok, mudah tertukar dengan NULL asli.",
    "example": "SELECT city, COUNT(*)\nFROM employees\nGROUP BY ROLLUP (city)\nORDER BY city;",
    "result": "city     | count\n---------+------\nBandung  | 2\nJakarta  | 4\nMedan    | 1\nSurabaya | 1\nNULL     | 8",
    "link": {
      "href": "/learn/sql/group-by#_7-5-bonus-total-keseluruhan-dengan-rollup",
      "label": "7.5 Bonus: total keseluruhan dengan ROLLUP"
    }
  },
  {
    "id": "union",
    "group": "clauses",
    "front": "query1 UNION query2",
    "what": "Menumpuk hasil dua query dan membuang baris kembar.",
    "when": "Menggabungkan daftar sejenis dari dua sumber, tanpa duplikat.",
    "trap": "Duplikat yang sah ikut terbuang. Nama kolom hasil diambil dari query pertama.",
    "example": "SELECT city FROM employees WHERE dept_id = 1\nUNION\nSELECT city FROM employees WHERE dept_id = 2\nORDER BY city;",
    "result": "city\n-------\nBandung\nJakarta",
    "link": {
      "href": "/learn/sql/cheatsheet#_6-4-union-intersect-except",
      "label": "6.4 UNION, INTERSECT, EXCEPT"
    }
  },
  {
    "id": "union-all",
    "group": "clauses",
    "front": "query1 UNION ALL query2",
    "what": "Menumpuk hasil dua query tanpa membuang yang kembar.",
    "when": "Hampir selalu pilihan yang benar saat menggabungkan data. Juga lebih cepat.",
    "example": "SELECT COUNT(*) FROM (\n  SELECT city FROM employees WHERE dept_id = 1\n  UNION ALL\n  SELECT city FROM employees WHERE dept_id = 2\n) t;",
    "result": "count\n-----\n6",
    "link": {
      "href": "/learn/sql/cheatsheet#_6-4-union-intersect-except",
      "label": "6.4 UNION, INTERSECT, EXCEPT"
    }
  },
  {
    "id": "intersect",
    "group": "clauses",
    "front": "query1 INTERSECT query2",
    "what": "Baris yang ada di kedua hasil.",
    "when": "Irisan dua daftar: \"kota yang punya karyawan Sales dan IT\".",
    "example": "SELECT city FROM employees WHERE dept_id = 1\nINTERSECT\nSELECT city FROM employees WHERE dept_id = 2;",
    "result": "city\n-------\nJakarta",
    "link": {
      "href": "/learn/sql/cheatsheet#_6-4-union-intersect-except",
      "label": "6.4 UNION, INTERSECT, EXCEPT"
    }
  },
  {
    "id": "except",
    "group": "clauses",
    "front": "query1 EXCEPT query2",
    "what": "Baris di hasil pertama yang tidak ada di hasil kedua.",
    "when": "Selisih dua daftar.",
    "trap": "Aman terhadap NULL, berbeda dengan NOT IN.",
    "example": "SELECT id FROM departments\nEXCEPT\nSELECT dept_id FROM employees;",
    "result": "id\n--\n4",
    "link": {
      "href": "/learn/sql/cheatsheet#_6-4-union-intersect-except",
      "label": "6.4 UNION, INTERSECT, EXCEPT"
    }
  },
  {
    "id": "lateral",
    "group": "clauses",
    "front": "JOIN LATERAL (subquery) …",
    "what": "Subquery di FROM yang boleh merujuk tabel di sebelah kirinya, dijalankan per baris.",
    "when": "N data terbaru untuk setiap baris induk.",
    "example": "SELECT e.name, o.id, o.amount\nFROM employees e\nCROSS JOIN LATERAL (\n  SELECT id, amount FROM orders\n  WHERE employee_id = e.id\n  ORDER BY order_date DESC LIMIT 1\n) o\nORDER BY e.name;",
    "result": "name | id  | amount\n-----+-----+-------\nAgus | 104 | 400.00\nAndi | 105 | 200.00\nAyu  | 103 | 700.00",
    "link": {
      "href": "/learn/sql/cheatsheet#_5-join",
      "label": "5. JOIN"
    }
  },
  {
    "id": "inner-join",
    "group": "joins",
    "front": "A [INNER] JOIN B ON …",
    "what": "Hanya baris yang punya pasangan di kedua tabel.",
    "when": "Data yang pasti berpasangan.",
    "trap": "Baris tanpa pasangan hilang tanpa pesan: Eko (tanpa departemen) tidak muncul.",
    "example": "SELECT COUNT(*)\nFROM employees e\nJOIN departments d ON d.id = e.dept_id;",
    "result": "count\n-----\n7",
    "link": {
      "href": "/learn/sql/join#_2-1-konsep",
      "label": "2.1 Konsep"
    }
  },
  {
    "id": "left-join",
    "group": "joins",
    "front": "A LEFT JOIN B ON …",
    "what": "Semua baris tabel kiri; kolom tabel kanan NULL bila tidak berpasangan.",
    "when": "\"Semua karyawan, termasuk yang belum punya departemen\", hitungan yang memuat nol.",
    "trap": "Syarat kolom tabel kanan di WHERE mengubahnya menjadi INNER JOIN.",
    "example": "SELECT e.name, d.dept_name\nFROM employees e\nLEFT JOIN departments d ON d.id = e.dept_id\nWHERE e.id IN (6, 7);",
    "result": "name | dept_name\n-----+----------\nDewi | Sales\nEko  | NULL",
    "link": {
      "href": "/learn/sql/join#_3-1-konsep",
      "label": "3.1 Konsep"
    }
  },
  {
    "id": "right-join",
    "group": "joins",
    "front": "A RIGHT JOIN B ON …",
    "what": "Semua baris tabel kanan.",
    "when": "Jarang. Biasanya ditulis ulang menjadi LEFT JOIN dengan urutan tabel ditukar.",
    "example": "SELECT d.dept_name, e.name\nFROM employees e\nRIGHT JOIN departments d ON d.id = e.dept_id\nWHERE e.id IS NULL;",
    "result": "dept_name | name\n----------+-----\nFinance   | NULL",
    "link": {
      "href": "/learn/sql/join#bab-4-right-join",
      "label": "Bab 4: RIGHT JOIN"
    }
  },
  {
    "id": "full-join",
    "group": "joins",
    "front": "A FULL JOIN B ON …",
    "what": "Semua baris dari kedua sisi, berpasangan atau tidak.",
    "when": "Mencocokkan dua sumber: mana yang tidak berpasangan di kiri maupun di kanan.",
    "trap": "Tidak ada di MySQL.",
    "example": "SELECT e.name, d.dept_name\nFROM employees e\nFULL JOIN departments d ON d.id = e.dept_id\nWHERE e.id IS NULL OR d.id IS NULL;",
    "result": "name | dept_name\n-----+----------\nEko  | NULL\nNULL | Finance",
    "link": {
      "href": "/learn/sql/join#bab-5-full-join",
      "label": "Bab 5: FULL JOIN"
    }
  },
  {
    "id": "cross-join",
    "group": "joins",
    "front": "A CROSS JOIN B",
    "what": "Setiap baris kiri dipasangkan dengan setiap baris kanan.",
    "when": "Membuat semua kombinasi, misalnya kerangka laporan kota × departemen.",
    "trap": "Sintaks koma tanpa syarat (FROM a, b) menghasilkan CROSS JOIN tanpa sengaja.",
    "example": "SELECT COUNT(*)\nFROM employees CROSS JOIN departments;",
    "result": "count\n-----\n32",
    "link": {
      "href": "/learn/sql/join#bab-6-cross-join",
      "label": "Bab 6: CROSS JOIN"
    }
  },
  {
    "id": "self-join",
    "group": "joins",
    "front": "A a JOIN A b ON …",
    "what": "Tabel digabung dengan dirinya sendiri lewat dua alias.",
    "when": "Hierarki (orang dan atasannya), pasangan dalam kelompok yang sama.",
    "trap": "Pakai LEFT JOIN supaya pimpinan tertinggi (tanpa atasan) tetap muncul.",
    "example": "SELECT o.name, m.name AS atasan\nFROM org o\nLEFT JOIN org m ON m.id = o.manager_id\nWHERE o.id IN (1, 7);",
    "result": "name | atasan\n-----+-------\nRina | NULL\nYudi | Wawan",
    "link": {
      "href": "/learn/sql/join#bab-7-self-join",
      "label": "Bab 7: SELF JOIN"
    }
  },
  {
    "id": "on",
    "group": "joins",
    "front": "JOIN … ON syarat [AND syarat]",
    "what": "Syarat yang menentukan baris mana dipasangkan.",
    "when": "Setiap JOIN kecuali CROSS JOIN.",
    "trap": "Pada LEFT JOIN, syarat tabel kanan di ON tetap mempertahankan baris kiri; di WHERE membuangnya.",
    "example": "SELECT COUNT(*)\nFROM employees e\nLEFT JOIN orders o ON o.employee_id = e.id AND o.amount > 300;",
    "result": "count\n-----\n8",
    "link": {
      "href": "/learn/sql/join#_10-4-on-dengan-beberapa-syarat",
      "label": "10.4 ON dengan beberapa syarat"
    }
  },
  {
    "id": "using",
    "group": "joins",
    "front": "JOIN … USING (kolom)",
    "what": "Singkatan ON bila nama kolom penghubung sama di kedua tabel.",
    "when": "Kolom bernama sama di dua tabel.",
    "trap": "Tidak ada di SQL Server.",
    "example": "SELECT d.dept_name, x.jumlah\nFROM departments d\nJOIN (SELECT dept_id AS id, COUNT(*) AS jumlah\n      FROM employees GROUP BY dept_id) x USING (id)\nORDER BY d.id;",
    "result": "dept_name | jumlah\n----------+-------\nSales     | 3\nIT        | 3\nHR        | 1",
    "link": {
      "href": "/learn/sql/join#_10-5-using-natural-join-dan-sintaks-lama",
      "label": "10.5 USING, NATURAL JOIN, dan sintaks lama"
    }
  },
  {
    "id": "comparison",
    "group": "operators",
    "front": "=  <>  <  >  <=  >=",
    "what": "Membandingkan dua nilai.",
    "when": "Syarat dasar di WHERE dan ON.",
    "trap": "Perbandingan dengan NULL tidak pernah TRUE. Teks di PostgreSQL peka huruf besar-kecil.",
    "example": "SELECT name FROM employees\nWHERE salary >= 8500;",
    "result": "name\n----\nBudi\nAgus",
    "link": {
      "href": "/learn/sql/where#_2-1-daftar-operator",
      "label": "2.1 Daftar operator"
    }
  },
  {
    "id": "arithmetic",
    "group": "operators",
    "front": "+  -  *  /  %",
    "what": "Aritmetika: tambah, kurang, kali, bagi, sisa bagi.",
    "when": "Kolom hitungan: gaji tahunan, persentase.",
    "trap": "Bilangan bulat dibagi bilangan bulat membuang pecahan: 7 / 2 = 3.",
    "example": "SELECT 7 / 2 AS bulat, 7.0 / 2 AS desimal, 7 % 2 AS sisa;",
    "result": "bulat | desimal            | sisa\n------+--------------------+-----\n3     | 3.5000000000000000 | 1",
    "link": {
      "href": "/learn/sql/select#_7-3-menghitung-di-dalam-select",
      "label": "7.3 Menghitung di dalam SELECT"
    }
  },
  {
    "id": "and",
    "group": "operators",
    "front": "syarat1 AND syarat2",
    "what": "Semua syarat harus TRUE.",
    "when": "\"Di Jakarta dan gajinya di atas 6000\".",
    "trap": "AND dikerjakan sebelum OR.",
    "example": "SELECT name FROM employees\nWHERE city = 'Jakarta' AND salary > 6000;",
    "result": "name\n----\nAyu\nDewi",
    "link": {
      "href": "/learn/sql/where#_3-1-and-semua-syarat-harus-terpenuhi",
      "label": "3.1 AND: semua syarat harus terpenuhi"
    }
  },
  {
    "id": "or",
    "group": "operators",
    "front": "syarat1 OR syarat2",
    "what": "Cukup satu syarat TRUE.",
    "when": "\"Di Medan atau gajinya di atas 8500\".",
    "trap": "Dicampur dengan AND tanpa kurung, hasilnya bisa lain dari maksudmu.",
    "example": "SELECT name FROM employees\nWHERE city = 'Medan' OR salary > 8500;",
    "result": "name\n----\nBudi\nEko",
    "link": {
      "href": "/learn/sql/where#_3-2-or-cukup-satu-syarat-terpenuhi",
      "label": "3.2 OR: cukup satu syarat terpenuhi"
    }
  },
  {
    "id": "not",
    "group": "operators",
    "front": "NOT syarat",
    "what": "Membalik syarat.",
    "when": "\"Bukan di Jakarta\".",
    "trap": "NOT dari NULL tetap NULL, jadi baris NULL tetap tidak lolos.",
    "example": "SELECT COUNT(*) FROM employees\nWHERE NOT city = 'Jakarta';",
    "result": "count\n-----\n4",
    "link": {
      "href": "/learn/sql/where#_3-3-not-membalik-syarat",
      "label": "3.3 NOT: membalik syarat"
    }
  },
  {
    "id": "in",
    "group": "operators",
    "front": "kolom IN (nilai1, nilai2, …)",
    "what": "Cocok dengan salah satu nilai di daftar.",
    "when": "Pengganti banyak OR pada kolom yang sama.",
    "example": "SELECT name FROM employees\nWHERE dept_id IN (1, 3)\nORDER BY name;",
    "result": "name\n-----\nAndi\nAyu\nCitra\nDewi",
    "link": {
      "href": "/learn/sql/where#_4-1-in-jalan-pintas-untuk-banyak-or",
      "label": "4.1 IN: jalan pintas untuk banyak OR"
    }
  },
  {
    "id": "not-in",
    "group": "operators",
    "front": "kolom NOT IN (…)",
    "what": "Tidak cocok dengan nilai mana pun di daftar.",
    "when": "Daftar tetap yang pasti tanpa NULL.",
    "trap": "Satu NULL di daftar membuat hasil kosong. Untuk subquery, pakai NOT EXISTS.",
    "example": "SELECT COUNT(*) FROM departments\nWHERE id NOT IN (SELECT dept_id FROM employees);",
    "result": "count\n-----\n0",
    "link": {
      "href": "/learn/sql/where#_7-5-jebakan-besar-not-in-dengan-null-di-dalam-daftar",
      "label": "7.5 Jebakan besar: NOT IN dengan NULL di dalam daftar"
    }
  },
  {
    "id": "between",
    "group": "operators",
    "front": "kolom BETWEEN a AND b",
    "what": "Rentang inklusif: kedua batas ikut.",
    "when": "Rentang angka atau tanggal (kolom bertipe DATE).",
    "trap": "Pada timestamp, batas atas berupa tanggal berarti pukul 00.00. Pakai >= awal AND < akhir.",
    "example": "SELECT name, salary FROM employees\nWHERE salary BETWEEN 6000 AND 7500\nORDER BY name;",
    "result": "name | salary\n-----+--------\nAndi | 6000.00\nAyu  | 7500.00\nDewi | 7500.00",
    "link": {
      "href": "/learn/sql/where#_5-1-between-rentang-nilai",
      "label": "5.1 BETWEEN: rentang nilai"
    }
  },
  {
    "id": "like",
    "group": "operators",
    "front": "kolom LIKE 'pola%'",
    "what": "Mencocokkan pola: % berarti karakter apa pun, _ berarti tepat satu karakter.",
    "when": "\"Nama diawali A\", \"email berakhiran @mail.com\".",
    "trap": "Peka huruf besar-kecil di PostgreSQL. Pola yang diawali % tidak bisa memakai index biasa.",
    "example": "SELECT name FROM employees\nWHERE name LIKE 'A%'\nORDER BY name;",
    "result": "name\n----\nAgus\nAndi\nAyu",
    "link": {
      "href": "/learn/sql/where#_6-1-like-dan-wildcard",
      "label": "6.1 LIKE dan wildcard"
    }
  },
  {
    "id": "ilike",
    "group": "operators",
    "front": "kolom ILIKE '%pola%'",
    "what": "LIKE yang tidak membedakan huruf besar dan kecil (khusus PostgreSQL).",
    "when": "Pencarian teks dari input pengguna.",
    "example": "SELECT name FROM employees\nWHERE name ILIKE '%a%'\nORDER BY name;",
    "result": "name\n-----\nAgus\nAndi\nAyu\nCitra\nFajar",
    "link": {
      "href": "/learn/sql/where#_6-2-huruf-besar-kecil-saat-like",
      "label": "6.2 Huruf besar/kecil saat LIKE"
    }
  },
  {
    "id": "is-null",
    "group": "operators",
    "front": "kolom IS NULL",
    "what": "Memeriksa nilai yang kosong (tidak diketahui).",
    "when": "\"Siapa yang gajinya belum tercatat?\"",
    "trap": "= NULL tidak pernah TRUE, tanpa pesan error.",
    "example": "SELECT name FROM employees\nWHERE salary IS NULL;",
    "result": "name\n-----\nFajar",
    "link": {
      "href": "/learn/sql/where#_7-3-is-null-dan-is-not-null",
      "label": "7.3 IS NULL dan IS NOT NULL"
    }
  },
  {
    "id": "is-not-null",
    "group": "operators",
    "front": "kolom IS NOT NULL",
    "what": "Memeriksa nilai yang terisi.",
    "when": "Membuang baris yang datanya belum lengkap.",
    "example": "SELECT COUNT(*) FROM employees\nWHERE salary IS NOT NULL;",
    "result": "count\n-----\n7",
    "link": {
      "href": "/learn/sql/where#_7-3-is-null-dan-is-not-null",
      "label": "7.3 IS NULL dan IS NOT NULL"
    }
  },
  {
    "id": "is-distinct-from",
    "group": "operators",
    "front": "a IS DISTINCT FROM b",
    "what": "\"Tidak sama\", dengan NULL diperlakukan sebagai nilai biasa.",
    "when": "\"Bukan departemen 1\", termasuk yang departemennya kosong.",
    "example": "SELECT name FROM employees\nWHERE dept_id IS DISTINCT FROM 1\nORDER BY name;",
    "result": "name\n-----\nAgus\nBudi\nCitra\nEko\nFajar",
    "link": {
      "href": "/learn/sql/where#_7-8-is-distinct-from-perbandingan-yang-ramah-null",
      "label": "7.8 IS DISTINCT FROM: perbandingan yang ramah NULL"
    }
  },
  {
    "id": "is-not-distinct-from",
    "group": "operators",
    "front": "a IS NOT DISTINCT FROM b",
    "what": "\"Sama\", dengan NULL dan NULL dianggap sama.",
    "when": "Mencocokkan dua kolom yang sama-sama bisa NULL.",
    "example": "SELECT NULL = NULL AS sama_biasa,\n       NULL IS NOT DISTINCT FROM NULL AS sama_aman;",
    "result": "sama_biasa | sama_aman\n-----------+----------\nNULL       | t",
    "link": {
      "href": "/learn/sql/where#_7-8-is-distinct-from-perbandingan-yang-ramah-null",
      "label": "7.8 IS DISTINCT FROM: perbandingan yang ramah NULL"
    }
  },
  {
    "id": "exists",
    "group": "operators",
    "front": "EXISTS (subquery)",
    "what": "TRUE bila subquery menghasilkan minimal satu baris.",
    "when": "\"Yang punya minimal satu pesanan\", tanpa menggandakan baris.",
    "example": "SELECT name FROM employees e\nWHERE EXISTS (SELECT 1 FROM orders o WHERE o.employee_id = e.id)\nORDER BY name;",
    "result": "name\n----\nAgus\nAndi\nAyu",
    "link": {
      "href": "/learn/sql/subquery-cte#_4-2-exists-yang-punya-minimal-satu-pasangan-semi-join",
      "label": "4.2 EXISTS: yang punya minimal satu pasangan (semi-join)"
    }
  },
  {
    "id": "not-exists",
    "group": "operators",
    "front": "NOT EXISTS (subquery)",
    "what": "TRUE bila subquery tidak menghasilkan baris apa pun.",
    "when": "\"Yang belum punya pasangan\". Aman terhadap NULL.",
    "example": "SELECT dept_name FROM departments d\nWHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.id);",
    "result": "dept_name\n---------\nFinance",
    "link": {
      "href": "/learn/sql/subquery-cte#_4-3-not-exists-yang-tidak-punya-pasangan-anti-join",
      "label": "4.3 NOT EXISTS: yang tidak punya pasangan (anti-join)"
    }
  },
  {
    "id": "cast",
    "group": "operators",
    "front": "CAST(x AS tipe)  /  x::tipe",
    "what": "Mengubah tipe data. :: adalah singkatan khusus PostgreSQL.",
    "when": "Teks berisi angka atau tanggal, pembagian yang butuh desimal.",
    "trap": "Satu nilai yang tidak bisa diubah membuat seluruh query error.",
    "example": "SELECT CAST('123' AS INTEGER) + 1 AS angka,\n       '2025-01-05'::date + 30 AS tanggal;",
    "result": "angka | tanggal\n------+-----------\n124   | 2025-02-04",
    "link": {
      "href": "/learn/sql/case-functions#_5-1-cast-dan",
      "label": "5.1 CAST dan ::"
    }
  },
  {
    "id": "count",
    "group": "functions",
    "family": "aggregate",
    "front": "COUNT(*)  /  COUNT(kolom)  /  COUNT(DISTINCT kolom)",
    "what": "Menghitung baris, nilai yang terisi, atau nilai unik.",
    "when": "\"Berapa karyawan?\", \"berapa kota?\".",
    "trap": "COUNT(kolom) melewati NULL. Setelah LEFT JOIN, hitung kolom tabel kanan, bukan COUNT(*).",
    "example": "SELECT COUNT(*) AS semua, COUNT(salary) AS bergaji,\n       COUNT(DISTINCT city) AS kota\nFROM employees;",
    "result": "semua | bergaji | kota\n------+---------+-----\n8     | 7       | 4",
    "link": {
      "href": "/learn/sql/group-by#_2-2-count-tiga-bentuk-yang-wajib-dibedakan",
      "label": "2.2 COUNT: tiga bentuk yang wajib dibedakan"
    }
  },
  {
    "id": "sum",
    "group": "functions",
    "family": "aggregate",
    "front": "SUM(kolom)",
    "what": "Menjumlahkan nilai.",
    "when": "Total gaji, total penjualan.",
    "trap": "NULL diabaikan. SUM dari nol baris menghasilkan NULL, bukan 0.",
    "example": "SELECT SUM(salary) FROM employees;",
    "result": "sum\n--------\n48000.00",
    "link": {
      "href": "/learn/sql/group-by#_2-3-sum-min-max",
      "label": "2.3 SUM, MIN, MAX"
    }
  },
  {
    "id": "avg",
    "group": "functions",
    "family": "aggregate",
    "front": "AVG(kolom)",
    "what": "Rata-rata.",
    "when": "Rata-rata gaji per departemen.",
    "trap": "Dibagi jumlah nilai yang terisi, bukan jumlah baris: 48000 / 7, bukan / 8.",
    "example": "SELECT ROUND(AVG(salary), 2) FROM employees;",
    "result": "round\n-------\n6857.14",
    "link": {
      "href": "/learn/sql/group-by#_2-4-avg-dan-null-kenapa-dibagi-7-bukan-8",
      "label": "2.4 AVG dan NULL: kenapa dibagi 7, bukan 8"
    }
  },
  {
    "id": "min",
    "group": "functions",
    "family": "aggregate",
    "front": "MIN(kolom)",
    "what": "Nilai terkecil. Bekerja untuk angka, tanggal, dan teks.",
    "when": "Gaji terendah, tanggal masuk paling awal.",
    "example": "SELECT MIN(salary), MIN(hired_at), MIN(name)\nFROM employees;",
    "result": "min     | min        | min\n--------+------------+-----\n4500.00 | 2020-11-20 | Agus",
    "link": {
      "href": "/learn/sql/group-by#_2-3-sum-min-max",
      "label": "2.3 SUM, MIN, MAX"
    }
  },
  {
    "id": "max",
    "group": "functions",
    "family": "aggregate",
    "front": "MAX(kolom)",
    "what": "Nilai terbesar.",
    "when": "Gaji tertinggi, transaksi terakhir.",
    "trap": "MAX hanya memberi nilainya. Untuk tahu siapa orangnya, pakai subquery atau window function.",
    "example": "SELECT MAX(salary), MAX(hired_at)\nFROM employees;",
    "result": "max     | max\n--------+-----------\n9000.00 | 2025-08-01",
    "link": {
      "href": "/learn/sql/group-by#_2-3-sum-min-max",
      "label": "2.3 SUM, MIN, MAX"
    }
  },
  {
    "id": "string-agg",
    "group": "functions",
    "family": "aggregate",
    "front": "STRING_AGG(kolom, ', ' ORDER BY …)",
    "what": "Menggabungkan teks dari banyak baris menjadi satu sel.",
    "when": "\"Daftar anggota setiap departemen dalam satu baris\".",
    "trap": "Tanpa ORDER BY di dalamnya, urutan nama tidak dijamin.",
    "example": "SELECT STRING_AGG(name, ', ' ORDER BY name)\nFROM employees\nWHERE dept_id = 2;",
    "result": "string_agg\n-----------------\nAgus, Budi, Fajar",
    "link": {
      "href": "/learn/sql/group-by#_3-3-aturan-emas-group-by-sumber-error-nomor-satu",
      "label": "3.3 Aturan emas GROUP BY (sumber error nomor satu)"
    }
  },
  {
    "id": "array-agg",
    "group": "functions",
    "family": "aggregate",
    "front": "ARRAY_AGG(kolom ORDER BY …)",
    "what": "Mengumpulkan nilai dari banyak baris menjadi satu array (PostgreSQL).",
    "when": "Mengirim daftar id ke aplikasi dalam satu baris.",
    "example": "SELECT ARRAY_AGG(id ORDER BY id)\nFROM employees\nWHERE city = 'Jakarta';",
    "result": "array_agg\n---------\n{1,3,6,8}",
    "link": {
      "href": "/learn/sql/cheatsheet#_4-4-agregasi",
      "label": "4.4 Agregasi"
    }
  },
  {
    "id": "percentile-cont",
    "group": "functions",
    "family": "aggregate",
    "front": "PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY kolom)",
    "what": "Persentil. 0.5 berarti median: nilai tengah.",
    "when": "Rata-rata yang tidak tergoda nilai ekstrem.",
    "trap": "NULL diabaikan, sama seperti AVG.",
    "example": "SELECT PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY salary)\nFROM employees;",
    "result": "percentile_cont\n---------------\n7500",
    "link": {
      "href": "/learn/sql/group-by#_7-6-bonus-median",
      "label": "7.6 Bonus: median"
    }
  },
  {
    "id": "row-number",
    "group": "functions",
    "family": "window",
    "front": "ROW_NUMBER() OVER (…)",
    "what": "Nomor urut unik 1, 2, 3, … tanpa ada yang sama.",
    "when": "Ambil satu baris per kelompok, hapus duplikat, nomor halaman.",
    "trap": "Untuk nilai kembar (Ayu dan Dewi), siapa yang dapat nomor lebih kecil dipilih sembarang. Tambahkan kolom penentu.",
    "example": "SELECT name, salary,\n       ROW_NUMBER() OVER (ORDER BY salary DESC NULLS LAST, name) AS rn\nFROM employees\nORDER BY rn\nLIMIT 4;",
    "result": "name | salary  | rn\n-----+---------+---\nBudi | 9000.00 | 1\nAgus | 8500.00 | 2\nAyu  | 7500.00 | 3\nDewi | 7500.00 | 4",
    "link": {
      "href": "/learn/sql/window-functions#_2-1-tiga-fungsi-peringkat-utama",
      "label": "2.1 Tiga fungsi peringkat utama"
    }
  },
  {
    "id": "rank",
    "group": "functions",
    "family": "window",
    "front": "RANK() OVER (…)",
    "what": "Nilai sama mendapat peringkat sama, lalu peringkat berikutnya meloncat (1, 2, 3, 3, 5).",
    "when": "Peringkat lomba: \"siapa juara 3?\".",
    "example": "SELECT name, salary,\n       RANK() OVER (ORDER BY salary DESC NULLS LAST) AS rnk\nFROM employees\nORDER BY rnk, name\nLIMIT 5;",
    "result": "name | salary  | rnk\n-----+---------+----\nBudi | 9000.00 | 1\nAgus | 8500.00 | 2\nAyu  | 7500.00 | 3\nDewi | 7500.00 | 3\nAndi | 6000.00 | 5",
    "link": {
      "href": "/learn/sql/window-functions#_2-1-tiga-fungsi-peringkat-utama",
      "label": "2.1 Tiga fungsi peringkat utama"
    }
  },
  {
    "id": "dense-rank",
    "group": "functions",
    "family": "window",
    "front": "DENSE_RANK() OVER (…)",
    "what": "Nilai sama mendapat peringkat sama, tanpa loncatan (1, 2, 3, 3, 4).",
    "when": "\"Tiga tingkat gaji tertinggi\", \"gaji tertinggi ke-N\".",
    "example": "SELECT name, salary,\n       DENSE_RANK() OVER (ORDER BY salary DESC NULLS LAST) AS tingkat\nFROM employees\nORDER BY tingkat, name\nLIMIT 5;",
    "result": "name | salary  | tingkat\n-----+---------+--------\nBudi | 9000.00 | 1\nAgus | 8500.00 | 2\nAyu  | 7500.00 | 3\nDewi | 7500.00 | 3\nAndi | 6000.00 | 4",
    "link": {
      "href": "/learn/sql/window-functions#_2-1-tiga-fungsi-peringkat-utama",
      "label": "2.1 Tiga fungsi peringkat utama"
    }
  },
  {
    "id": "ntile",
    "group": "functions",
    "family": "window",
    "front": "NTILE(n) OVER (…)",
    "what": "Membagi baris menjadi n kelompok yang jumlah barisnya hampir sama.",
    "when": "Kuartil, desil, segmen pelanggan.",
    "trap": "Membagi berdasarkan jumlah baris, bukan nilai: dua orang bergaji sama bisa jatuh ke kelompok berbeda.",
    "example": "SELECT name, NTILE(4) OVER (ORDER BY salary DESC NULLS LAST, name) AS kuartil\nFROM employees\nORDER BY kuartil, name;",
    "result": "name  | kuartil\n------+--------\nAgus  | 1\nBudi  | 1\nAyu   | 2\nDewi  | 2\nAndi  | 3\nCitra | 3\nEko   | 4\nFajar | 4",
    "link": {
      "href": "/learn/sql/window-functions#_2-5-fungsi-peringkat-lainnya",
      "label": "2.5 Fungsi peringkat lainnya"
    }
  },
  {
    "id": "lag",
    "group": "functions",
    "family": "window",
    "front": "LAG(kolom) OVER (ORDER BY …)",
    "what": "Nilai dari baris sebelumnya.",
    "when": "Selisih dengan bulan lalu, jarak antar pesanan.",
    "trap": "Baris pertama tidak punya pendahulu, hasilnya NULL. Jangan diganti 0.",
    "example": "SELECT id, amount,\n       LAG(amount) OVER (ORDER BY order_date, id) AS sebelumnya\nFROM orders\nORDER BY order_date, id\nLIMIT 3;",
    "result": "id  | amount | sebelumnya\n----+--------+-----------\n101 | 500.00 | NULL\n102 | 300.00 | 500.00\n103 | 700.00 | 300.00",
    "link": {
      "href": "/learn/sql/window-functions#_7-1-konsep",
      "label": "7.1 Konsep"
    }
  },
  {
    "id": "lead",
    "group": "functions",
    "family": "window",
    "front": "LEAD(kolom) OVER (ORDER BY …)",
    "what": "Nilai dari baris sesudahnya.",
    "when": "Membandingkan dengan kejadian berikutnya.",
    "example": "SELECT id, amount,\n       LEAD(amount) OVER (ORDER BY order_date, id) AS sesudahnya\nFROM orders\nORDER BY order_date, id\nLIMIT 3;",
    "result": "id  | amount | sesudahnya\n----+--------+-----------\n101 | 500.00 | 300.00\n102 | 300.00 | 700.00\n103 | 700.00 | 400.00",
    "link": {
      "href": "/learn/sql/window-functions#_7-1-konsep",
      "label": "7.1 Konsep"
    }
  },
  {
    "id": "first-value",
    "group": "functions",
    "family": "window",
    "front": "FIRST_VALUE(kolom) OVER (…)",
    "what": "Nilai dari baris pertama di jendela.",
    "when": "Menampilkan nama bergaji tertinggi di setiap baris departemennya.",
    "example": "SELECT name, salary,\n       FIRST_VALUE(name) OVER (PARTITION BY dept_id\n                               ORDER BY salary DESC NULLS LAST, name) AS tertinggi\nFROM employees\nWHERE dept_id = 2\nORDER BY salary DESC NULLS LAST;",
    "result": "name  | salary  | tertinggi\n------+---------+----------\nBudi  | 9000.00 | Budi\nAgus  | 8500.00 | Budi\nFajar | NULL    | Budi",
    "link": {
      "href": "/learn/sql/window-functions#_6-4-first-value-dan-last-value-jebakan-frame-paling-terkenal",
      "label": "6.4 FIRST_VALUE dan LAST_VALUE: jebakan frame paling terkenal"
    }
  },
  {
    "id": "last-value",
    "group": "functions",
    "family": "window",
    "front": "LAST_VALUE(kolom) OVER (… ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING)",
    "what": "Nilai dari baris terakhir di jendela.",
    "when": "Nilai terendah atau terakhir di setiap baris kelompoknya.",
    "trap": "Dengan bingkai bawaan, \"baris terakhir\" adalah baris itu sendiri. Perluas bingkai sampai UNBOUNDED FOLLOWING.",
    "example": "SELECT name, salary,\n       LAST_VALUE(name) OVER (ORDER BY salary DESC\n         ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS terendah\nFROM employees\nWHERE dept_id = 1\nORDER BY salary DESC, name;",
    "result": "name | salary  | terendah\n-----+---------+---------\nAyu  | 7500.00 | Andi\nDewi | 7500.00 | Andi\nAndi | 6000.00 | Andi",
    "link": {
      "href": "/learn/sql/window-functions#_6-4-first-value-dan-last-value-jebakan-frame-paling-terkenal",
      "label": "6.4 FIRST_VALUE dan LAST_VALUE: jebakan frame paling terkenal"
    }
  },
  {
    "id": "case",
    "group": "functions",
    "family": "conditional",
    "front": "CASE WHEN syarat THEN … ELSE … END",
    "what": "Logika \"jika … maka …\" di dalam query. Berhenti di syarat pertama yang TRUE.",
    "when": "Kategori, label, hitungan bersyarat, urutan khusus.",
    "trap": "ELSE ikut menangkap NULL: gaji kosong masuk kategori terakhir. Tangani IS NULL di baris pertama.",
    "example": "SELECT name,\n  CASE WHEN salary IS NULL THEN 'Belum tercatat'\n       WHEN salary >= 8000 THEN 'Tinggi'\n       ELSE 'Biasa' END AS kategori\nFROM employees\nWHERE id IN (2, 7, 8);",
    "result": "name  | kategori\n------+---------------\nBudi  | Tinggi\nEko   | Biasa\nFajar | Belum tercatat",
    "link": {
      "href": "/learn/sql/case-functions#_1-1-konsep",
      "label": "1.1 Konsep"
    }
  },
  {
    "id": "coalesce",
    "group": "functions",
    "family": "conditional",
    "front": "COALESCE(a, b, c)",
    "what": "Nilai pertama yang tidak NULL.",
    "when": "Nilai cadangan: label untuk data kosong, 0 untuk total kosong.",
    "trap": "Mengganti NULL dengan 0 bisa mengarang data. Pakai hanya bila maknanya memang nol.",
    "example": "SELECT name, COALESCE(dept_id::text, 'tanpa departemen') AS dept\nFROM employees\nWHERE id IN (6, 7);",
    "result": "name | dept\n-----+-----------------\nDewi | 1\nEko  | tanpa departemen",
    "link": {
      "href": "/learn/sql/case-functions#_2-1-coalesce-nilai-pertama-yang-bukan-null",
      "label": "2.1 COALESCE: nilai pertama yang bukan NULL"
    }
  },
  {
    "id": "nullif",
    "group": "functions",
    "family": "conditional",
    "front": "NULLIF(a, b)",
    "what": "NULL bila a sama dengan b; selain itu a.",
    "when": "Mencegah pembagian dengan nol, mengubah teks kosong menjadi NULL.",
    "example": "SELECT 100 / NULLIF(0, 0) AS aman,\n       NULLIF('', '') AS teks_kosong;",
    "result": "aman | teks_kosong\n-----+------------\nNULL | NULL",
    "link": {
      "href": "/learn/sql/case-functions#_2-2-nullif-mengubah-nilai-tertentu-menjadi-null",
      "label": "2.2 NULLIF: mengubah nilai tertentu menjadi NULL"
    }
  },
  {
    "id": "greatest",
    "group": "functions",
    "family": "conditional",
    "front": "GREATEST(a, b, …)",
    "what": "Nilai terbesar dari beberapa nilai dalam satu baris.",
    "when": "Batas bawah: \"bonus minimal 300\".",
    "trap": "Berbeda dengan MAX, yang mencari nilai terbesar dari banyak baris.",
    "example": "SELECT name, GREATEST(salary * 0.05, 300) AS bonus\nFROM employees\nWHERE id IN (2, 4);",
    "result": "name  | bonus\n------+---------\nBudi  | 450.0000\nCitra | 300",
    "link": {
      "href": "/learn/sql/case-functions#_2-3-greatest-dan-least-terbesar-dan-terkecil-dari-beberapa-kolom",
      "label": "2.3 GREATEST dan LEAST: terbesar dan terkecil dari beberapa kolom"
    }
  },
  {
    "id": "least",
    "group": "functions",
    "family": "conditional",
    "front": "LEAST(a, b, …)",
    "what": "Nilai terkecil dari beberapa nilai dalam satu baris.",
    "when": "Batas atas: \"bonus maksimal 400\".",
    "example": "SELECT name, LEAST(salary * 0.05, 400) AS bonus\nFROM employees\nWHERE id IN (2, 4);",
    "result": "name  | bonus\n------+---------\nBudi  | 400\nCitra | 250.0000",
    "link": {
      "href": "/learn/sql/case-functions#_2-3-greatest-dan-least-terbesar-dan-terkecil-dari-beberapa-kolom",
      "label": "2.3 GREATEST dan LEAST: terbesar dan terkecil dari beberapa kolom"
    }
  },
  {
    "id": "lower",
    "group": "functions",
    "family": "text",
    "front": "LOWER(teks)",
    "what": "Mengubah ke huruf kecil.",
    "when": "Membandingkan teks tanpa peduli besar-kecil, merapikan email.",
    "trap": "LOWER pada kolom di WHERE mematikan index biasa; buat expression index bila sering.",
    "example": "SELECT LOWER('ANDI@Mail.com');",
    "result": "lower\n-------------\nandi@mail.com",
    "link": {
      "href": "/learn/sql/case-functions#_3-1-daftar-fungsi-teks-yang-paling-sering-dipakai",
      "label": "3.1 Daftar fungsi teks yang paling sering dipakai"
    }
  },
  {
    "id": "upper",
    "group": "functions",
    "family": "text",
    "front": "UPPER(teks)",
    "what": "Mengubah ke huruf besar.",
    "when": "Kode, singkatan, label seragam.",
    "example": "SELECT UPPER('sql');",
    "result": "upper\n-----\nSQL",
    "link": {
      "href": "/learn/sql/case-functions#_3-1-daftar-fungsi-teks-yang-paling-sering-dipakai",
      "label": "3.1 Daftar fungsi teks yang paling sering dipakai"
    }
  },
  {
    "id": "initcap",
    "group": "functions",
    "family": "text",
    "front": "INITCAP(teks)",
    "what": "Huruf pertama setiap kata menjadi besar.",
    "when": "Merapikan nama.",
    "trap": "Nama seperti \"MacDonald\" menjadi \"Macdonald\".",
    "example": "SELECT INITCAP('BUDI santoso');",
    "result": "initcap\n------------\nBudi Santoso",
    "link": {
      "href": "/learn/sql/case-functions#_3-2-membersihkan-nama",
      "label": "3.2 Membersihkan nama"
    }
  },
  {
    "id": "trim",
    "group": "functions",
    "family": "text",
    "front": "TRIM(teks)",
    "what": "Membuang spasi di awal dan akhir.",
    "when": "Data hasil ketikan atau impor.",
    "trap": "Spasi ganda di tengah tidak ikut dibuang.",
    "example": "SELECT '[' || TRIM('  andi pratama ') || ']';",
    "result": "?column?\n--------------\n[andi pratama]",
    "link": {
      "href": "/learn/sql/case-functions#_3-2-membersihkan-nama",
      "label": "3.2 Membersihkan nama"
    }
  },
  {
    "id": "length",
    "group": "functions",
    "family": "text",
    "front": "LENGTH(teks)",
    "what": "Jumlah karakter.",
    "when": "Memeriksa spasi tersembunyi, validasi panjang.",
    "example": "SELECT LENGTH('  andi pratama '), LENGTH(TRIM('  andi pratama '));",
    "result": "length | length\n-------+-------\n15     | 12",
    "link": {
      "href": "/learn/sql/case-functions#_3-2-membersihkan-nama",
      "label": "3.2 Membersihkan nama"
    }
  },
  {
    "id": "substring",
    "group": "functions",
    "family": "text",
    "front": "SUBSTRING(teks FROM awal FOR panjang)",
    "what": "Mengambil potongan teks.",
    "when": "Kode wilayah, bagian dari nomor.",
    "example": "SELECT SUBSTRING('6281311112222' FROM 3);",
    "result": "substring\n-----------\n81311112222",
    "link": {
      "href": "/learn/sql/case-functions#_3-4-menyeragamkan-nomor-telepon",
      "label": "3.4 Menyeragamkan nomor telepon"
    }
  },
  {
    "id": "split-part",
    "group": "functions",
    "family": "text",
    "front": "SPLIT_PART(teks, 'pemisah', ke)",
    "what": "Memecah teks dengan pemisah, lalu mengambil bagian ke-n.",
    "when": "Domain email, nama depan.",
    "example": "SELECT SPLIT_PART('dewi.lestari@kantor.co.id', '@', 2);",
    "result": "split_part\n------------\nkantor.co.id",
    "link": {
      "href": "/learn/sql/case-functions#_3-3-membersihkan-dan-memecah-email",
      "label": "3.3 Membersihkan dan memecah email"
    }
  },
  {
    "id": "replace",
    "group": "functions",
    "family": "text",
    "front": "REPLACE(teks, 'cari', 'ganti')",
    "what": "Mengganti semua kemunculan sebuah teks.",
    "when": "Membuang tanda hubung, mengganti pemisah.",
    "trap": "Harus menyebut setiap karakter satu per satu; untuk pola, pakai REGEXP_REPLACE.",
    "example": "SELECT REPLACE('0812-3456-7890', '-', '');",
    "result": "replace\n------------\n081234567890",
    "link": {
      "href": "/learn/sql/case-functions#_3-4-menyeragamkan-nomor-telepon",
      "label": "3.4 Menyeragamkan nomor telepon"
    }
  },
  {
    "id": "regexp-replace",
    "group": "functions",
    "family": "text",
    "front": "REGEXP_REPLACE(teks, 'pola', 'ganti', 'g')",
    "what": "Mengganti teks yang cocok dengan pola (regular expression).",
    "when": "Menyisakan angka saja dari nomor telepon.",
    "trap": "Tanpa 'g', hanya kecocokan pertama yang diganti.",
    "example": "SELECT REGEXP_REPLACE('+62 813-1111-2222', '[^0-9]', '', 'g');",
    "result": "regexp_replace\n--------------\n6281311112222",
    "link": {
      "href": "/learn/sql/case-functions#_3-4-menyeragamkan-nomor-telepon",
      "label": "3.4 Menyeragamkan nomor telepon"
    }
  },
  {
    "id": "position",
    "group": "functions",
    "family": "text",
    "front": "POSITION('cari' IN teks)",
    "what": "Posisi pertama sebuah teks (mulai dari 1; 0 bila tidak ada).",
    "when": "Mencari letak @ di email.",
    "example": "SELECT POSITION('@' IN 'andi@mail.com');",
    "result": "position\n--------\n5",
    "link": {
      "href": "/learn/sql/case-functions#_3-3-membersihkan-dan-memecah-email",
      "label": "3.3 Membersihkan dan memecah email"
    }
  },
  {
    "id": "concat",
    "group": "functions",
    "family": "text",
    "front": "CONCAT(a, b, …)  /  a || b",
    "what": "Menggabungkan teks.",
    "when": "Label, kalimat dari beberapa kolom.",
    "trap": "|| dengan NULL menghasilkan NULL; CONCAT mengabaikan NULL.",
    "example": "SELECT CONCAT(full_name, ' - ', email) AS dengan_concat,\n       full_name || ' - ' || email AS dengan_pipa\nFROM contacts\nWHERE id = 3;",
    "result": "dengan_concat | dengan_pipa\n--------------+------------\nCitra -       | NULL",
    "link": {
      "href": "/learn/sql/case-functions#_3-5-menggabungkan-teks-dan-kode-berformat",
      "label": "3.5 Menggabungkan teks dan kode berformat"
    }
  },
  {
    "id": "concat-ws",
    "group": "functions",
    "family": "text",
    "front": "CONCAT_WS(' | ', a, b, …)",
    "what": "Menggabungkan dengan satu pemisah; NULL dilewati tanpa pemisah ganda.",
    "when": "Alamat atau kontak dari beberapa kolom yang sebagian kosong.",
    "example": "SELECT CONCAT_WS(' | ', full_name, email, phone)\nFROM contacts\nWHERE id = 3;",
    "result": "concat_ws\n--------------------\nCitra | 081299998888",
    "link": {
      "href": "/learn/sql/case-functions#_3-5-menggabungkan-teks-dan-kode-berformat",
      "label": "3.5 Menggabungkan teks dan kode berformat"
    }
  },
  {
    "id": "lpad",
    "group": "functions",
    "family": "text",
    "front": "LPAD(teks, panjang, 'isi')",
    "what": "Menambah karakter di kiri sampai panjang tertentu.",
    "when": "Kode berformat: EMP-001.",
    "example": "SELECT 'EMP-' || LPAD(8::text, 3, '0');",
    "result": "?column?\n--------\nEMP-008",
    "link": {
      "href": "/learn/sql/case-functions#_3-5-menggabungkan-teks-dan-kode-berformat",
      "label": "3.5 Menggabungkan teks dan kode berformat"
    }
  },
  {
    "id": "left",
    "group": "functions",
    "family": "text",
    "front": "LEFT(teks, n)  /  RIGHT(teks, n)",
    "what": "Mengambil n karakter dari kiri atau kanan.",
    "when": "Menyamarkan data: dua huruf pertama email.",
    "example": "SELECT LEFT('andi@mail.com', 2) || '***';",
    "result": "?column?\n--------\nan***",
    "link": {
      "href": "/learn/sql/case-functions#_3-3-membersihkan-dan-memecah-email",
      "label": "3.3 Membersihkan dan memecah email"
    }
  },
  {
    "id": "to-char",
    "group": "functions",
    "family": "text",
    "front": "TO_CHAR(nilai, 'format')",
    "what": "Mengubah angka atau tanggal menjadi teks dengan format tertentu.",
    "when": "Pemisah ribuan, nama bulan, format tanggal laporan.",
    "trap": "Hasilnya teks: jangan diurutkan atau dihitung lagi sebagai angka atau tanggal.",
    "example": "SELECT TO_CHAR(9000, 'FM999,999') AS angka,\n       TO_CHAR(DATE '2025-01-05', 'DD/MM/YYYY') AS tanggal;",
    "result": "angka | tanggal\n------+-----------\n9,000 | 05/01/2025",
    "link": {
      "href": "/learn/sql/case-functions#_6-5-to-char-memformat-tanggal",
      "label": "6.5 TO_CHAR: memformat tanggal"
    }
  },
  {
    "id": "round",
    "group": "functions",
    "family": "number",
    "front": "ROUND(x, desimal)",
    "what": "Membulatkan ke jumlah desimal tertentu.",
    "when": "Rata-rata dan persentase untuk laporan.",
    "trap": "Pada NUMERIC, 2,5 menjadi 3. Pada double precision, 2,5 menjadi 2.",
    "example": "SELECT ROUND(6857.142857, 2),\n       ROUND(2.5::numeric), ROUND(2.5::double precision);",
    "result": "round   | round | round\n--------+-------+------\n6857.14 | 3     | 2",
    "link": {
      "href": "/learn/sql/case-functions#_4-2-round-ceil-floor-trunc-kapan-memakai-yang-mana",
      "label": "4.2 ROUND, CEIL, FLOOR, TRUNC: kapan memakai yang mana"
    }
  },
  {
    "id": "ceil",
    "group": "functions",
    "family": "number",
    "front": "CEIL(x)",
    "what": "Membulatkan ke atas ke bilangan bulat.",
    "when": "\"Butuh berapa halaman?\", \"berapa kardus?\".",
    "example": "SELECT CEIL(8 / 3.0);",
    "result": "ceil\n----\n3",
    "link": {
      "href": "/learn/sql/case-functions#_4-2-round-ceil-floor-trunc-kapan-memakai-yang-mana",
      "label": "4.2 ROUND, CEIL, FLOOR, TRUNC: kapan memakai yang mana"
    }
  },
  {
    "id": "floor",
    "group": "functions",
    "family": "number",
    "front": "FLOOR(x)",
    "what": "Membulatkan ke bawah ke bilangan bulat.",
    "when": "Umur atau masa kerja dalam tahun penuh.",
    "trap": "Untuk angka negatif, ke bawah berarti menjauhi nol: FLOOR(-2.5) = -3.",
    "example": "SELECT FLOOR(2.7), FLOOR(-2.5);",
    "result": "floor | floor\n------+------\n2     | -3",
    "link": {
      "href": "/learn/sql/case-functions#_4-2-round-ceil-floor-trunc-kapan-memakai-yang-mana",
      "label": "4.2 ROUND, CEIL, FLOOR, TRUNC: kapan memakai yang mana"
    }
  },
  {
    "id": "abs",
    "group": "functions",
    "family": "number",
    "front": "ABS(x)",
    "what": "Nilai mutlak, tanpa tanda minus.",
    "when": "Besar selisih, tanpa peduli naik atau turun.",
    "example": "SELECT ABS(300 - 1100);",
    "result": "abs\n---\n800",
    "link": {
      "href": "/learn/sql/case-functions#_4-1-daftar-fungsi",
      "label": "4.1 Daftar fungsi"
    }
  },
  {
    "id": "extract",
    "group": "functions",
    "family": "date",
    "front": "EXTRACT(YEAR | MONTH | DOW … FROM tanggal)",
    "what": "Mengambil satu bagian dari tanggal.",
    "when": "Tahun masuk, kuartal, hari dalam minggu.",
    "trap": "EXTRACT(MONTH) membuang tahunnya: Januari 2025 dan Januari 2026 tergabung. Untuk laporan bulanan pakai DATE_TRUNC.",
    "example": "SELECT EXTRACT(YEAR FROM DATE '2025-01-05') AS tahun,\n       EXTRACT(DOW FROM DATE '2025-01-05') AS hari_minggu;",
    "result": "tahun | hari_minggu\n------+------------\n2025  | 0",
    "link": {
      "href": "/learn/sql/case-functions#_6-3-extract-mengambil-bagian-tanggal",
      "label": "6.3 EXTRACT: mengambil bagian tanggal"
    }
  },
  {
    "id": "date-trunc",
    "group": "functions",
    "family": "date",
    "front": "DATE_TRUNC('month', tanggal)",
    "what": "Memotong tanggal ke awal periode: bulan, minggu, tahun.",
    "when": "Laporan per bulan atau per minggu.",
    "trap": "Hasilnya timestamp. Tambahkan ::date bila hanya butuh tanggalnya.",
    "example": "SELECT DATE_TRUNC('month', DATE '2025-02-10')::date;",
    "result": "date_trunc\n----------\n2025-02-01",
    "link": {
      "href": "/learn/sql/case-functions#_6-4-date-trunc-memotong-ke-awal-periode",
      "label": "6.4 DATE_TRUNC: memotong ke awal periode"
    }
  },
  {
    "id": "age",
    "group": "functions",
    "family": "date",
    "front": "AGE(akhir, awal)",
    "what": "Selisih dua tanggal dalam tahun, bulan, dan hari.",
    "when": "Masa kerja, umur.",
    "trap": "Sisa hari dihitung dengan panjang bulan tanggal awal, jadi bisa beda satu hari dari hitungan kalender.",
    "example": "SELECT AGE(DATE '2026-01-01', DATE '2020-11-20');",
    "result": "age\n---------------------\n5 years 1 mon 11 days",
    "link": {
      "href": "/learn/sql/case-functions#_6-7-age-menghitung-masa-kerja-dan-umur",
      "label": "6.7 AGE: menghitung masa kerja dan umur"
    }
  },
  {
    "id": "now",
    "group": "functions",
    "family": "date",
    "front": "NOW()",
    "what": "Waktu sekarang, lengkap dengan zona waktu.",
    "when": "Mengisi kolom waktu dibuat atau diubah.",
    "trap": "Hasilnya berubah setiap kali dijalankan, jadi laporan tidak bisa diulang persis. Untuk laporan, pakai tanggal acuan tetap.",
    "example": "SELECT pg_typeof(NOW()) AS tipe;",
    "result": "tipe\n------------------------\ntimestamp with time zone",
    "link": {
      "href": "/learn/sql/case-functions#_6-2-waktu-sekarang",
      "label": "6.2 Waktu sekarang"
    }
  },
  {
    "id": "current-date",
    "group": "functions",
    "family": "date",
    "front": "CURRENT_DATE",
    "what": "Tanggal hari ini, tanpa jam.",
    "when": "\"30 hari terakhir\", \"tahun ini\".",
    "trap": "Tanggal \"hari ini\" mengikuti zona waktu sesi; di Supabase bawaannya UTC.",
    "example": "SELECT pg_typeof(CURRENT_DATE) AS tipe,\n       pg_typeof(CURRENT_DATE - 30) AS tipe_dikurangi_30;",
    "result": "tipe | tipe_dikurangi_30\n-----+------------------\ndate | date",
    "link": {
      "href": "/learn/sql/case-functions#_6-2-waktu-sekarang",
      "label": "6.2 Waktu sekarang"
    }
  },
  {
    "id": "to-date",
    "group": "functions",
    "family": "date",
    "front": "TO_DATE(teks, 'format')",
    "what": "Mengubah teks menjadi tanggal dengan format yang kamu sebut.",
    "when": "Data impor berformat 05/01/2025.",
    "trap": "05/01/2025 bisa 5 Januari atau 1 Mei. Selalu sebutkan formatnya.",
    "example": "SELECT TO_DATE('05/01/2025', 'DD/MM/YYYY') AS indonesia,\n       TO_DATE('05/01/2025', 'MM/DD/YYYY') AS amerika;",
    "result": "indonesia  | amerika\n-----------+-----------\n2025-01-05 | 2025-05-01",
    "link": {
      "href": "/learn/sql/case-functions#_5-4-teks-ke-tanggal-dengan-format-khusus",
      "label": "5.4 Teks ke tanggal dengan format khusus"
    }
  },
  {
    "id": "interval",
    "group": "functions",
    "family": "date",
    "front": "tanggal + INTERVAL '1 month'",
    "what": "Menambah atau mengurangi waktu.",
    "when": "Jatuh tempo, rentang \"12 bulan terakhir\", akhir bulan.",
    "example": "SELECT (DATE_TRUNC('month', DATE '2025-02-10')\n        + INTERVAL '1 month - 1 day')::date AS akhir_bulan;",
    "result": "akhir_bulan\n-----------\n2025-02-28",
    "link": {
      "href": "/learn/sql/case-functions#_6-6-aritmetika-tanggal",
      "label": "6.6 Aritmetika tanggal"
    }
  },
  {
    "id": "generate-series",
    "group": "functions",
    "family": "date",
    "front": "GENERATE_SERIES(awal, akhir, langkah)",
    "what": "Membuat deret angka atau tanggal sebagai baris.",
    "when": "Bulan tanpa transaksi tetap tampil (dengan LEFT JOIN), data latihan buatan.",
    "example": "SELECT g::date\nFROM GENERATE_SERIES(DATE '2025-01-01', DATE '2025-04-01', INTERVAL '1 month') AS g;",
    "result": "g\n----------\n2025-01-01\n2025-02-01\n2025-03-01\n2025-04-01",
    "link": {
      "href": "/learn/sql/indexes-explain#tabel-transaksi-besar",
      "label": "Tabel transaksi_besar"
    }
  },
  {
    "id": "over",
    "group": "window",
    "front": "fungsi(…) OVER (…)",
    "what": "Mengubah fungsi menjadi window function: dihitung atas sekelompok baris, tapi setiap baris tetap muncul.",
    "when": "Nilai kelompok di samping setiap baris: rata-rata departemen, peringkat, total berjalan.",
    "trap": "Window function tidak boleh di WHERE. Hitung di CTE, saring di query luar.",
    "example": "SELECT name, salary, ROUND(AVG(salary) OVER (), 2) AS rata_semua\nFROM employees\nORDER BY id\nLIMIT 2;",
    "result": "name | salary  | rata_semua\n-----+---------+-----------\nAndi | 6000.00 | 6857.14\nBudi | 9000.00 | 6857.14",
    "link": {
      "href": "/learn/sql/window-functions#_1-4-anatomi-over",
      "label": "1.4 Anatomi OVER (...)"
    }
  },
  {
    "id": "partition-by",
    "group": "window",
    "front": "OVER (PARTITION BY kolom)",
    "what": "Membagi baris menjadi kelompok; fungsi dihitung terpisah per kelompok.",
    "when": "\"Per departemen\" tanpa meringkas baris.",
    "trap": "NULL membentuk satu partisi sendiri: Eko tampil seolah punya departemen.",
    "example": "SELECT name, dept_id,\n       COUNT(*) OVER (PARTITION BY dept_id) AS satu_dept\nFROM employees\nORDER BY dept_id NULLS LAST, name;",
    "result": "name  | dept_id | satu_dept\n------+---------+----------\nAndi  | 1       | 3\nAyu   | 1       | 3\nDewi  | 1       | 3\nAgus  | 2       | 3\nBudi  | 2       | 3\nFajar | 2       | 3\nCitra | 3       | 1\nEko   | NULL    | 1",
    "link": {
      "href": "/learn/sql/window-functions#_2-4-peringkat-per-kelompok-dengan-partition-by",
      "label": "2.4 Peringkat per kelompok dengan PARTITION BY"
    }
  },
  {
    "id": "over-order-by",
    "group": "window",
    "front": "OVER (ORDER BY kolom)",
    "what": "Urutan di dalam jendela. Pada agregat, mengubahnya menjadi total berjalan.",
    "when": "Peringkat, total berjalan, LAG/LEAD.",
    "trap": "Bingkai bawaannya RANGE: nilai kembar dihitung bersamaan dan mendapat total yang sama.",
    "example": "SELECT id, amount,\n       SUM(amount) OVER (ORDER BY order_date, id) AS berjalan\nFROM orders\nORDER BY order_date, id;",
    "result": "id  | amount | berjalan\n----+--------+---------\n101 | 500.00 | 500.00\n102 | 300.00 | 800.00\n103 | 700.00 | 1500.00\n104 | 400.00 | 1900.00\n105 | 200.00 | 2100.00\n106 | 100.00 | 2200.00",
    "link": {
      "href": "/learn/sql/window-functions#_5-1-order-by-di-dalam-over-mengubah-segalanya",
      "label": "5.1 ORDER BY di dalam OVER mengubah segalanya"
    }
  },
  {
    "id": "rows-between",
    "group": "window",
    "front": "ROWS BETWEEN awal AND akhir",
    "what": "Bingkai: baris mana saja yang ikut dihitung untuk baris saat ini.",
    "when": "Rata-rata bergerak, total per baris yang tepat.",
    "example": "SELECT id, amount,\n       ROUND(AVG(amount) OVER (ORDER BY order_date, id\n             ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS ma3\nFROM orders\nORDER BY order_date, id;",
    "result": "id  | amount | ma3\n----+--------+-------\n101 | 500.00 | 500.00\n102 | 300.00 | 400.00\n103 | 700.00 | 500.00\n104 | 400.00 | 466.67\n105 | 200.00 | 433.33\n106 | 100.00 | 233.33",
    "link": {
      "href": "/learn/sql/window-functions#_6-1-konsep",
      "label": "6.1 Konsep"
    }
  },
  {
    "id": "preceding-following",
    "group": "window",
    "front": "UNBOUNDED PRECEDING  /  n PRECEDING  /  n FOLLOWING  /  UNBOUNDED FOLLOWING",
    "what": "Batas bingkai: dari awal partisi, n baris sebelum, n baris sesudah, sampai akhir partisi.",
    "when": "Rata-rata 3 pesanan terakhir, nilai terakhir di partisi.",
    "trap": "Baris-baris awal punya pendahulu lebih sedikit: \"rata-rata 3\" di baris pertama hanya dari 1 baris.",
    "example": "SELECT id,\n       COUNT(*) OVER (ORDER BY order_date, id\n             ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS dari_berapa\nFROM orders\nORDER BY order_date, id\nLIMIT 3;",
    "result": "id  | dari_berapa\n----+------------\n101 | 1\n102 | 2\n103 | 3",
    "link": {
      "href": "/learn/sql/window-functions#_6-2-moving-average",
      "label": "6.2 Moving average"
    }
  },
  {
    "id": "current-row",
    "group": "window",
    "front": "CURRENT ROW",
    "what": "Baris yang sedang dihitung, sebagai batas bingkai.",
    "when": "Total berjalan per baris: ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW.",
    "trap": "Dengan RANGE (bawaan), CURRENT ROW mencakup semua baris kembar.",
    "example": "SELECT name, salary,\n       SUM(salary) OVER (ORDER BY salary) AS bawaan,\n       SUM(salary) OVER (ORDER BY salary, id\n         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS per_baris\nFROM employees\nWHERE dept_id = 1\nORDER BY salary, id;",
    "result": "name | salary  | bawaan   | per_baris\n-----+---------+----------+----------\nAndi | 6000.00 | 6000.00  | 6000.00\nAyu  | 7500.00 | 21000.00 | 13500.00\nDewi | 7500.00 | 21000.00 | 21000.00",
    "link": {
      "href": "/learn/sql/window-functions#_6-3-frame-bawaan-dan-jebakan-nilai-kembar",
      "label": "6.3 Frame bawaan dan jebakan nilai kembar"
    }
  },
  {
    "id": "insert-values",
    "group": "dml",
    "front": "INSERT INTO t (kolom, …) VALUES (…), (…)",
    "what": "Menambah baris baru.",
    "when": "Data baru, beberapa baris sekaligus dalam satu perintah.",
    "trap": "Selalu tulis daftar kolom. Satu baris yang melanggar constraint membatalkan semua baris di perintah itu.",
    "example": "INSERT INTO emp_latihan (id, name, dept_id, salary, city)\nVALUES (9, 'Gita', 4, 6500, 'Jakarta'),\n       (10, 'Hadi', 3, 5500, 'Surabaya');",
    "result": "INSERT 0 2",
    "link": {
      "href": "/learn/sql/modifying-data#_2-1-syntax-dasar",
      "label": "2.1 Syntax dasar"
    }
  },
  {
    "id": "insert-select",
    "group": "dml",
    "front": "INSERT INTO t SELECT … FROM …",
    "what": "Menambah baris dari hasil query.",
    "when": "Mengarsipkan, menyalin, memindahkan data antar tabel.",
    "trap": "Jalankan SELECT-nya dulu dan hitung barisnya sebelum INSERT.",
    "example": "CREATE TABLE arsip (LIKE emp_latihan);\nINSERT INTO arsip\nSELECT * FROM emp_latihan WHERE hired_at < '2022-01-01';\nSELECT name FROM arsip ORDER BY name;",
    "result": "INSERT 0 2\n\nname\n-----\nBudi\nCitra",
    "link": {
      "href": "/learn/sql/modifying-data#_2-7-insert-dari-hasil-select",
      "label": "2.7 INSERT dari hasil SELECT"
    }
  },
  {
    "id": "update",
    "group": "dml",
    "front": "UPDATE t SET kolom = nilai WHERE …",
    "what": "Mengubah nilai di baris yang ada.",
    "when": "Koreksi data, kenaikan gaji.",
    "trap": "Tanpa WHERE, semua baris berubah. Jalankan SELECT dengan WHERE yang sama lebih dulu.",
    "example": "UPDATE emp_latihan\nSET salary = salary * 1.10\nWHERE dept_id = 2;",
    "result": "UPDATE 3",
    "link": {
      "href": "/learn/sql/modifying-data#_3-1-syntax-dasar",
      "label": "3.1 Syntax dasar"
    }
  },
  {
    "id": "update-from",
    "group": "dml",
    "front": "UPDATE t SET … FROM t2 WHERE t.k = t2.k",
    "what": "UPDATE dengan syarat atau nilai dari tabel lain (PostgreSQL).",
    "when": "\"Naikkan gaji semua orang di departemen Sales\" berdasarkan nama departemen.",
    "trap": "Bila satu baris cocok dengan beberapa baris tabel lain, hanya satu yang dipakai, dan tidak dijamin yang mana.",
    "example": "UPDATE emp_latihan e\nSET salary = e.salary + 500\nFROM departments d\nWHERE e.dept_id = d.id AND d.dept_name = 'Sales'\nRETURNING e.name, e.salary;",
    "result": "name | salary\n-----+--------\nAndi | 6500.00\nAyu  | 8000.00\nDewi | 8000.00",
    "link": {
      "href": "/learn/sql/modifying-data#_3-6-update-dengan-data-dari-tabel-lain-update-from",
      "label": "3.6 UPDATE dengan data dari tabel lain (UPDATE ... FROM)"
    }
  },
  {
    "id": "delete",
    "group": "dml",
    "front": "DELETE FROM t WHERE …",
    "what": "Menghapus baris.",
    "when": "Data yang memang harus hilang.",
    "trap": "Tanpa WHERE, semua baris terhapus. WHERE kolom = NULL tidak menghapus apa pun.",
    "example": "DELETE FROM emp_latihan\nWHERE salary IS NULL;",
    "result": "DELETE 1",
    "link": {
      "href": "/learn/sql/modifying-data#_4-1-delete-menghapus-baris",
      "label": "4.1 DELETE: menghapus baris"
    }
  },
  {
    "id": "delete-using",
    "group": "dml",
    "front": "DELETE FROM t USING t2 WHERE …",
    "what": "DELETE dengan syarat dari tabel lain (PostgreSQL).",
    "when": "Menghapus berdasarkan nama di tabel lain.",
    "example": "DELETE FROM emp_latihan e\nUSING departments d\nWHERE e.dept_id = d.id AND d.dept_name = 'HR'\nRETURNING e.name;",
    "result": "name\n-----\nCitra",
    "link": {
      "href": "/learn/sql/modifying-data#_4-2-delete-dengan-subquery-dan-tabel-lain",
      "label": "4.2 DELETE dengan subquery dan tabel lain"
    }
  },
  {
    "id": "returning",
    "group": "dml",
    "front": "… RETURNING kolom",
    "what": "Menampilkan baris yang baru ditambah, diubah, atau dihapus (nilai sesudahnya).",
    "when": "Memeriksa hasil perubahan tanpa SELECT terpisah; mengirim id baru ke aplikasi.",
    "trap": "Pesan \"UPDATE 3\" menghitung baris yang disentuh, termasuk yang nilainya tetap NULL. RETURNING memperlihatkannya.",
    "example": "UPDATE emp_latihan\nSET salary = salary * 1.10\nWHERE dept_id = 2\nRETURNING name, salary;",
    "result": "name  | salary\n------+--------\nBudi  | 9900.00\nAgus  | 9350.00\nFajar | NULL",
    "link": {
      "href": "/learn/sql/modifying-data#_3-7-returning-pada-update",
      "label": "3.7 RETURNING pada UPDATE"
    }
  },
  {
    "id": "on-conflict-nothing",
    "group": "dml",
    "front": "INSERT … ON CONFLICT (kolom) DO NOTHING",
    "what": "Lewati baris yang bentrok dengan kunci unik, tanpa error.",
    "when": "Impor berulang yang tidak boleh menggandakan data.",
    "example": "INSERT INTO emp_latihan (id, name)\nVALUES (1, 'Andi Lagi')\nON CONFLICT (id) DO NOTHING;",
    "result": "INSERT 0 0",
    "link": {
      "href": "/learn/sql/modifying-data#_7-2-insert-on-conflict-postgresql",
      "label": "7.2 INSERT ... ON CONFLICT (PostgreSQL)"
    }
  },
  {
    "id": "on-conflict-update",
    "group": "dml",
    "front": "INSERT … ON CONFLICT (kolom) DO UPDATE SET k = EXCLUDED.k",
    "what": "Upsert: tambah bila belum ada, ubah bila sudah ada. EXCLUDED berisi nilai yang gagal masuk.",
    "when": "Sinkronisasi data dari sumber luar.",
    "trap": "Butuh constraint unik pada kolom di ON CONFLICT.",
    "example": "INSERT INTO emp_latihan (id, name, salary)\nVALUES (1, 'Andi', 6800)\nON CONFLICT (id) DO UPDATE SET salary = EXCLUDED.salary\nRETURNING id, name, salary;",
    "result": "id | name | salary\n---+------+--------\n1  | Andi | 6800.00",
    "link": {
      "href": "/learn/sql/modifying-data#_7-2-insert-on-conflict-postgresql",
      "label": "7.2 INSERT ... ON CONFLICT (PostgreSQL)"
    }
  },
  {
    "id": "truncate",
    "group": "dml",
    "front": "TRUNCATE t [RESTART IDENTITY]",
    "what": "Mengosongkan seluruh tabel sekaligus. Strukturnya tetap.",
    "when": "Tabel staging atau latihan yang harus diisi ulang.",
    "trap": "Tidak bisa diberi WHERE. Di PostgreSQL masih bisa dibatalkan bila di dalam transaksi.",
    "example": "TRUNCATE kontak_impor;\nSELECT COUNT(*) FROM kontak_impor;",
    "result": "TRUNCATE TABLE\n\ncount\n-----\n0",
    "link": {
      "href": "/learn/sql/modifying-data#_4-4-delete-vs-truncate-vs-drop",
      "label": "4.4 DELETE vs TRUNCATE vs DROP"
    }
  },
  {
    "id": "begin",
    "group": "dml",
    "front": "BEGIN;",
    "what": "Memulai transaksi: semua perintah sesudahnya menjadi satu kesatuan.",
    "when": "Sebelum UPDATE atau DELETE penting; transfer yang harus lengkap atau tidak sama sekali.",
    "trap": "Tanpa BEGIN, setiap perintah langsung permanen (autocommit).",
    "example": "BEGIN;\nUPDATE rekening SET saldo = saldo - 300 WHERE id = 1;\nUPDATE rekening SET saldo = saldo + 300 WHERE id = 2;\nSELECT pemilik, saldo FROM rekening ORDER BY id;\nCOMMIT;",
    "result": "BEGIN\n\nUPDATE 1\n\nUPDATE 1\n\npemilik | saldo\n--------+-------\nAndi    | 700.00\nBudi    | 800.00\n\nCOMMIT",
    "link": {
      "href": "/learn/sql/modifying-data#_5-1-konsep",
      "label": "5.1 Konsep"
    }
  },
  {
    "id": "commit",
    "group": "dml",
    "front": "COMMIT;",
    "what": "Menyimpan permanen semua perubahan sejak BEGIN.",
    "when": "Setelah hasilnya diperiksa dan benar.",
    "trap": "Setelah ada error di transaksi, COMMIT berubah menjadi ROLLBACK.",
    "example": "BEGIN;\nSELECT 1 / 0;\nCOMMIT;",
    "result": "BEGIN\n\nERROR: division by zero\n\nROLLBACK",
    "link": {
      "href": "/learn/sql/modifying-data#_5-4-contoh-transfer-yang-gagal",
      "label": "5.4 Contoh: transfer yang gagal"
    }
  },
  {
    "id": "rollback",
    "group": "dml",
    "front": "ROLLBACK;",
    "what": "Membatalkan semua perubahan sejak BEGIN.",
    "when": "Hasil tidak sesuai harapan, atau setelah error.",
    "example": "BEGIN;\nUPDATE emp_latihan SET salary = 0;\nROLLBACK;\nSELECT COUNT(*) AS gaji_nol FROM emp_latihan WHERE salary = 0;",
    "result": "BEGIN\n\nUPDATE 8\n\nROLLBACK\n\ngaji_nol\n--------\n0",
    "link": {
      "href": "/learn/sql/modifying-data#_5-4-contoh-transfer-yang-gagal",
      "label": "5.4 Contoh: transfer yang gagal"
    }
  },
  {
    "id": "savepoint",
    "group": "dml",
    "front": "SAVEPOINT nama;  …  ROLLBACK TO SAVEPOINT nama;",
    "what": "Titik simpan di tengah transaksi: membatalkan sebagian saja.",
    "when": "Proses panjang yang salah satu langkahnya keliru.",
    "example": "BEGIN;\nUPDATE emp_latihan SET salary = salary + 500 WHERE id = 1;\nSAVEPOINT sebelum_b;\nUPDATE emp_latihan SET salary = 0;\nROLLBACK TO SAVEPOINT sebelum_b;\nCOMMIT;\nSELECT name, salary FROM emp_latihan WHERE id IN (1, 2) ORDER BY id;",
    "result": "BEGIN\n\nUPDATE 1\n\nSAVEPOINT\n\nUPDATE 8\n\nROLLBACK\n\nCOMMIT\n\nname | salary\n-----+--------\nAndi | 6500.00\nBudi | 9000.00",
    "link": {
      "href": "/learn/sql/modifying-data#_5-5-savepoint-titik-simpan-di-tengah-transaksi",
      "label": "5.5 SAVEPOINT: titik simpan di tengah transaksi"
    }
  },
  {
    "id": "set-transaction",
    "group": "dml",
    "front": "SET TRANSACTION ISOLATION LEVEL …",
    "what": "Mengatur tingkat isolasi transaksi. Bawaan PostgreSQL: READ COMMITTED.",
    "when": "Laporan yang butuh data konsisten sepanjang transaksi (REPEATABLE READ).",
    "trap": "Harus ditulis sebelum query pertama di transaksi.",
    "example": "BEGIN;\nSELECT 1;\nSET TRANSACTION ISOLATION LEVEL REPEATABLE READ;\nROLLBACK;",
    "result": "BEGIN\n\n?column?\n--------\n1\n\nERROR: SET TRANSACTION ISOLATION LEVEL must be called before any query\n\nROLLBACK",
    "link": {
      "href": "/learn/sql/cheatsheet#_9-2-isolation-level-di-postgresql-✅-s14",
      "label": "9.2 Isolation level di PostgreSQL ✅ [S14]"
    }
  },
  {
    "id": "create-table",
    "group": "ddl",
    "front": "CREATE TABLE t (kolom tipe constraint, …)",
    "what": "Membuat tabel beserta aturan datanya.",
    "when": "Tabel baru di migrasi.",
    "trap": "CREATE TABLE … AS SELECT hanya menyalin kolom dan isi, tanpa constraint.",
    "example": "CREATE TABLE kategori (\n  id   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  nama TEXT NOT NULL UNIQUE\n);\nSELECT column_name, data_type FROM information_schema.columns\nWHERE table_name = 'kategori' ORDER BY ordinal_position;",
    "result": "column_name | data_type\n------------+----------\nid          | bigint\nnama        | text",
    "link": {
      "href": "/learn/sql/modifying-data#_6-1-create-table-lengkap-dengan-constraint",
      "label": "6.1 CREATE TABLE lengkap dengan constraint"
    }
  },
  {
    "id": "alter-table",
    "group": "ddl",
    "front": "ALTER TABLE t ADD | DROP | RENAME COLUMN …",
    "what": "Mengubah struktur tabel yang sudah ada.",
    "when": "Menambah kolom, mengganti nama, menambah constraint.",
    "trap": "Constraint baru diperiksa terhadap data lama: SET NOT NULL gagal bila masih ada NULL.",
    "example": "ALTER TABLE emp_latihan ADD COLUMN email TEXT;\nALTER TABLE emp_latihan ALTER COLUMN salary SET NOT NULL;",
    "result": "ERROR: column \"salary\" of relation \"emp_latihan\" contains null values",
    "link": {
      "href": "/learn/sql/modifying-data#_6-2-alter-table-mengubah-struktur",
      "label": "6.2 ALTER TABLE: mengubah struktur"
    }
  },
  {
    "id": "drop-table",
    "group": "ddl",
    "front": "DROP TABLE [IF EXISTS] t",
    "what": "Menghapus tabel beserta seluruh isinya.",
    "when": "Tabel yang benar-benar tidak dipakai lagi.",
    "trap": "Ditolak bila masih ada view atau foreign key yang bergantung padanya.",
    "example": "DROP TABLE IF EXISTS tabel_yang_tidak_ada;\nDROP TABLE departments;",
    "result": "ERROR: cannot drop table departments because other objects depend on it",
    "link": {
      "href": "/learn/sql/modifying-data#_4-4-delete-vs-truncate-vs-drop",
      "label": "4.4 DELETE vs TRUNCATE vs DROP"
    }
  },
  {
    "id": "primary-key",
    "group": "ddl",
    "front": "kolom … PRIMARY KEY",
    "what": "Kunci utama: unik, tidak boleh NULL, satu per tabel. Otomatis punya index.",
    "when": "Setiap tabel, biasanya kolom id.",
    "example": "INSERT INTO departments (id, dept_name) VALUES (1, 'Sales lagi');",
    "result": "ERROR: duplicate key value violates unique constraint \"departments_pkey\"",
    "link": {
      "href": "/learn/sql/select#_2-1-primary-key-nomor-ktp-nya-sebuah-baris",
      "label": "2.1 Primary key: nomor KTP-nya sebuah baris"
    }
  },
  {
    "id": "references",
    "group": "ddl",
    "front": "kolom … REFERENCES t(k) [ON DELETE …]",
    "what": "Foreign key: nilai harus ada di tabel lain. ON DELETE mengatur apa yang terjadi saat induknya dihapus.",
    "when": "Kolom penghubung: dept_id, employee_id.",
    "trap": "PostgreSQL tidak otomatis membuat index untuk kolom foreign key.",
    "example": "INSERT INTO emp_latihan (id, name, dept_id)\nVALUES (9, 'Gita', 7);",
    "result": "ERROR: insert or update on table \"emp_latihan\" violates foreign key constraint \"emp_latihan_dept_id_fkey\"",
    "link": {
      "href": "/learn/sql/modifying-data#_4-3-foreign-key-mencegah-data-yatim",
      "label": "4.3 Foreign key mencegah data yatim"
    }
  },
  {
    "id": "unique",
    "group": "ddl",
    "front": "kolom … UNIQUE",
    "what": "Nilai tidak boleh kembar. Boleh lebih dari satu per tabel.",
    "when": "Email, SKU, kode.",
    "trap": "Beberapa NULL tetap boleh, karena NULL tidak dianggap sama dengan NULL.",
    "example": "CREATE TABLE u (id INT PRIMARY KEY, email TEXT UNIQUE);\nINSERT INTO u VALUES (1, NULL), (2, NULL);\nSELECT COUNT(*) AS dua_null_lolos FROM u;",
    "result": "INSERT 0 2\n\ndua_null_lolos\n--------------\n2",
    "link": {
      "href": "/learn/sql/cheatsheet#_2-3-constraint",
      "label": "2.3 Constraint"
    }
  },
  {
    "id": "not-null",
    "group": "ddl",
    "front": "kolom … NOT NULL",
    "what": "Kolom wajib diisi.",
    "when": "Data yang tanpanya baris tidak bermakna: nama, harga.",
    "example": "INSERT INTO emp_latihan (id, name) VALUES (9, NULL);",
    "result": "ERROR: null value in column \"name\" of relation \"emp_latihan\" violates not-null constraint",
    "link": {
      "href": "/learn/sql/modifying-data#_6-1-create-table-lengkap-dengan-constraint",
      "label": "6.1 CREATE TABLE lengkap dengan constraint"
    }
  },
  {
    "id": "check",
    "group": "ddl",
    "front": "kolom … CHECK (syarat)",
    "what": "Aturan bebas; baris yang melanggar ditolak.",
    "when": "Gaji tidak negatif, status dari daftar tertentu.",
    "example": "UPDATE emp_latihan SET salary = -1 WHERE id = 1;",
    "result": "ERROR: new row for relation \"emp_latihan\" violates check constraint \"emp_latihan_salary_check\"",
    "link": {
      "href": "/learn/sql/modifying-data#_2-6-ketika-database-menolak-constraint-beraksi",
      "label": "2.6 Ketika database menolak: constraint beraksi"
    }
  },
  {
    "id": "default",
    "group": "ddl",
    "front": "kolom … DEFAULT nilai",
    "what": "Nilai otomatis bila kolom tidak disebut saat INSERT.",
    "when": "Tanggal dibuat, status awal, stok 0.",
    "trap": "Menulis NULL secara eksplisit tidak memakai DEFAULT.",
    "example": "CREATE TABLE d (id INT, status TEXT DEFAULT 'baru');\nINSERT INTO d (id) VALUES (1);\nINSERT INTO d (id, status) VALUES (2, NULL);\nSELECT * FROM d ORDER BY id;",
    "result": "INSERT 0 1\n\nINSERT 0 1\n\nid | status\n---+-------\n1  | baru\n2  | NULL",
    "link": {
      "href": "/learn/sql/modifying-data#_6-1-create-table-lengkap-dengan-constraint",
      "label": "6.1 CREATE TABLE lengkap dengan constraint"
    }
  },
  {
    "id": "identity",
    "group": "ddl",
    "front": "id BIGINT GENERATED ALWAYS AS IDENTITY",
    "what": "Nomor id dibuat otomatis oleh database. Bentuk modern dari SERIAL.",
    "when": "Primary key tabel baru.",
    "trap": "ALWAYS menolak id yang diisi manual; BY DEFAULT mengizinkannya.",
    "example": "CREATE TABLE p (id BIGINT GENERATED ALWAYS AS IDENTITY, nama TEXT);\nINSERT INTO p (nama) VALUES ('Pena'), ('Buku') RETURNING id, nama;",
    "result": "id | nama\n---+-----\n1  | Pena\n2  | Buku",
    "link": {
      "href": "/learn/sql/modifying-data#_6-1-create-table-lengkap-dengan-constraint",
      "label": "6.1 CREATE TABLE lengkap dengan constraint"
    }
  },
  {
    "id": "create-view",
    "group": "ddl",
    "front": "CREATE VIEW v AS SELECT …",
    "what": "Menyimpan sebuah SELECT dengan nama, lalu dipakai seperti tabel. Datanya tidak disalin.",
    "when": "Query yang sering dipakai banyak orang.",
    "trap": "View dijalankan ulang setiap kali dibaca. Tabel di bawahnya tidak bisa di-DROP selama view ada.",
    "example": "CREATE VIEW v_it AS\nSELECT name, salary FROM emp_latihan WHERE dept_id = 2;\nSELECT * FROM v_it ORDER BY name;",
    "result": "name  | salary\n------+--------\nAgus  | 8500.00\nBudi  | 9000.00\nFajar | NULL",
    "link": {
      "href": "/learn/sql/modifying-data#_6-3-view-query-yang-disimpan",
      "label": "6.3 View: query yang disimpan"
    }
  },
  {
    "id": "trigger",
    "group": "ddl",
    "front": "CREATE TRIGGER … BEFORE UPDATE ON t FOR EACH ROW EXECUTE FUNCTION f()",
    "what": "Menjalankan fungsi otomatis setiap kali baris ditambah, diubah, atau dihapus.",
    "when": "Mengisi updated_at, mencatat riwayat.",
    "trap": "Kolom yang diisi trigger harus ada; kalau tidak, setiap UPDATE gagal.",
    "example": "ALTER TABLE emp_latihan ADD COLUMN updated_at TIMESTAMPTZ;\nCREATE FUNCTION isi_waktu() RETURNS trigger AS $$\nBEGIN NEW.updated_at = NOW(); RETURN NEW; END;\n$$ LANGUAGE plpgsql;\nCREATE TRIGGER trg_waktu BEFORE UPDATE ON emp_latihan\nFOR EACH ROW EXECUTE FUNCTION isi_waktu();\nUPDATE emp_latihan SET city = 'Bogor' WHERE id = 1\nRETURNING name, updated_at IS NOT NULL AS terisi;",
    "result": "name | terisi\n-----+-------\nAndi | t",
    "link": {
      "href": "/learn/sql/modifying-data#_8-2-mengisi-kolom-updated-at-secara-otomatis",
      "label": "8.2 Mengisi kolom updated_at secara otomatis"
    }
  },
  {
    "id": "rls-policy",
    "group": "ddl",
    "front": "ALTER TABLE t ENABLE ROW LEVEL SECURITY;  CREATE POLICY …",
    "what": "Row Level Security: aturan baris mana yang boleh dilihat atau diubah setiap pengguna.",
    "when": "Tabel Supabase yang dibaca langsung dari aplikasi.",
    "trap": "Begitu RLS aktif tanpa policy, pengguna biasa tidak melihat baris apa pun.",
    "example": "ALTER TABLE emp_latihan ENABLE ROW LEVEL SECURITY;\nCREATE POLICY lihat_jakarta ON emp_latihan\nFOR SELECT USING (city = 'Jakarta');\nSELECT policyname, cmd FROM pg_policies WHERE tablename = 'emp_latihan';",
    "result": "policyname    | cmd\n--------------+-------\nlihat_jakarta | SELECT",
    "link": {
      "href": "/learn/sql/cheatsheet#_11-2-supabase",
      "label": "11.2 Supabase"
    }
  },
  {
    "id": "create-index",
    "group": "indexes",
    "front": "CREATE INDEX nama ON t (kolom)",
    "what": "Membuat index B-tree: daftar terurut yang menunjuk ke baris.",
    "when": "Kolom yang sering dipakai di WHERE, JOIN, atau ORDER BY pada tabel besar.",
    "trap": "Index mempercepat baca tapi memperlambat tulis dan memakan ruang.",
    "example": "CREATE INDEX idx_trx_customer ON transaksi_besar (customer_id);\nEXPLAIN (COSTS OFF)\nSELECT * FROM transaksi_besar WHERE customer_id = 123;",
    "result": "Bitmap Heap Scan on transaksi_besar\n  Recheck Cond: (customer_id = 123)\n  ->  Bitmap Index Scan on idx_trx_customer\n        Index Cond: (customer_id = 123)",
    "link": {
      "href": "/learn/sql/indexes-explain#_3-3-membuat-index-dan-membuktikan-hasilnya",
      "label": "3.3 Membuat index dan membuktikan hasilnya"
    }
  },
  {
    "id": "multicolumn-index",
    "group": "indexes",
    "front": "CREATE INDEX nama ON t (a, b)",
    "what": "Index beberapa kolom; urutannya menentukan query mana yang terlayani.",
    "when": "Filter = pada satu kolom ditambah rentang atau urutan pada kolom lain.",
    "trap": "Query harus memfilter kolom paling kiri. Urutan terbalik bisa membaca puluhan kali lebih banyak halaman.",
    "example": "CREATE INDEX idx_trx_cust_tgl ON transaksi_besar (customer_id, created_at);\nEXPLAIN (COSTS OFF)\nSELECT id FROM transaksi_besar\nWHERE customer_id = 123 ORDER BY created_at DESC LIMIT 5;",
    "result": "Limit\n  ->  Index Scan Backward using idx_trx_cust_tgl on transaksi_besar\n        Index Cond: (customer_id = 123)",
    "link": {
      "href": "/learn/sql/indexes-explain#_5-1-konsep-dan-urutan-kolom",
      "label": "5.1 Konsep dan urutan kolom"
    }
  },
  {
    "id": "unique-index",
    "group": "indexes",
    "front": "CREATE UNIQUE INDEX nama ON t (kolom)",
    "what": "Index yang sekaligus menolak nilai kembar.",
    "when": "Keunikan pada ekspresi, misalnya email tanpa peduli huruf besar.",
    "trap": "Gagal dibuat selama datanya masih punya duplikat.",
    "example": "CREATE UNIQUE INDEX idx_email_unik ON kontak_impor (LOWER(TRIM(email)));",
    "result": "ERROR: could not create unique index \"idx_email_unik\"",
    "link": {
      "href": "/learn/sql/indexes-explain#_6-1-unique-index",
      "label": "6.1 Unique index"
    }
  },
  {
    "id": "expression-index",
    "group": "indexes",
    "front": "CREATE INDEX nama ON t (LOWER(kolom))",
    "what": "Index atas hasil ekspresi, bukan kolom mentah.",
    "when": "Query yang selalu memakai fungsi yang sama di WHERE.",
    "trap": "Hanya terpakai bila WHERE menulis ekspresi yang persis sama.",
    "example": "CREATE INDEX idx_trx_email_lower ON transaksi_besar (LOWER(email));\nEXPLAIN (COSTS OFF)\nSELECT * FROM transaksi_besar WHERE LOWER(email) = 'user123@mail.com';",
    "result": "Bitmap Heap Scan on transaksi_besar\n  Recheck Cond: (lower(email) = 'user123@mail.com'::text)\n  ->  Bitmap Index Scan on idx_trx_email_lower\n        Index Cond: (lower(email) = 'user123@mail.com'::text)",
    "link": {
      "href": "/learn/sql/indexes-explain#_6-3-expression-index",
      "label": "6.3 Expression index"
    }
  },
  {
    "id": "partial-index",
    "group": "indexes",
    "front": "CREATE INDEX nama ON t (kolom) WHERE syarat",
    "what": "Index hanya untuk sebagian baris: jauh lebih kecil.",
    "when": "Yang sering dicari hanya sebagian kecil data: transaksi batal, baris belum dihapus.",
    "example": "CREATE INDEX idx_trx_batal_tgl ON transaksi_besar (created_at)\nWHERE status = 'batal';\nSELECT pg_size_pretty(pg_relation_size('idx_trx_batal_tgl'));",
    "result": "pg_size_pretty\n--------------\n64 kB",
    "link": {
      "href": "/learn/sql/indexes-explain#_6-2-partial-index-index-untuk-sebagian-baris",
      "label": "6.2 Partial index: index untuk sebagian baris"
    }
  },
  {
    "id": "include",
    "group": "indexes",
    "front": "CREATE INDEX nama ON t (a, b) INCLUDE (c)",
    "what": "Menitipkan kolom di index tanpa ikut menjadi kunci urutan, supaya bisa Index Only Scan.",
    "when": "Query sering yang hanya butuh beberapa kolom.",
    "trap": "Index Only Scan butuh VACUUM yang cukup baru; lihat Heap Fetches.",
    "example": "CREATE INDEX idx_incl ON transaksi_besar (customer_id, created_at) INCLUDE (amount);\nVACUUM transaksi_besar;\nEXPLAIN (COSTS OFF)\nSELECT customer_id, created_at, amount FROM transaksi_besar WHERE customer_id = 123;",
    "result": "Index Only Scan using idx_incl on transaksi_besar\n  Index Cond: (customer_id = 123)",
    "link": {
      "href": "/learn/sql/indexes-explain#_5-4-covering-index-dan-index-only-scan",
      "label": "5.4 Covering index dan Index Only Scan"
    }
  },
  {
    "id": "text-pattern-ops",
    "group": "indexes",
    "front": "CREATE INDEX nama ON t (kolom text_pattern_ops)",
    "what": "Index teks yang bisa melayani LIKE 'awalan%' di collation selain C.",
    "when": "Pencarian awalan: kode, nama, email.",
    "trap": "LIKE '%akhiran' tetap tidak bisa memakai B-tree.",
    "example": "CREATE INDEX idx_trx_email_pola ON transaksi_besar (email text_pattern_ops);\nEXPLAIN (COSTS OFF)\nSELECT * FROM transaksi_besar WHERE email LIKE 'User12%';",
    "result": "Bitmap Heap Scan on transaksi_besar\n  Filter: (email ~~ 'User12%'::text)\n  ->  Bitmap Index Scan on idx_trx_email_pola\n        Index Cond: ((email ~>=~ 'User12'::text) AND (email ~<~ 'User13'::text))",
    "link": {
      "href": "/learn/sql/indexes-explain#_4-3-like-dengan-wildcard",
      "label": "4.3 LIKE dengan wildcard"
    }
  },
  {
    "id": "concurrently",
    "group": "indexes",
    "front": "CREATE INDEX CONCURRENTLY nama ON t (kolom)",
    "what": "Membuat index tanpa mengunci penulisan ke tabel.",
    "when": "Tabel production yang sedang dipakai.",
    "trap": "Tidak bisa di dalam transaksi. Kalau gagal, meninggalkan index tidak valid yang harus dihapus.",
    "example": "BEGIN;\nCREATE INDEX CONCURRENTLY idx_trx_amount ON transaksi_besar (amount);\nROLLBACK;",
    "result": "BEGIN\n\nERROR: CREATE INDEX CONCURRENTLY cannot run inside a transaction block\n\nROLLBACK",
    "link": {
      "href": "/learn/sql/indexes-explain#_7-3-membuat-index-di-tabel-yang-sedang-dipakai",
      "label": "7.3 Membuat index di tabel yang sedang dipakai"
    }
  },
  {
    "id": "gin",
    "group": "indexes",
    "front": "CREATE INDEX nama ON t USING GIN (kolom)",
    "what": "Index untuk nilai yang berisi banyak bagian: JSONB, array, pencarian teks penuh.",
    "when": "Mencari di dalam JSONB atau array; pencarian kata dengan pg_trgm.",
    "example": "CREATE TABLE profil (id INT, tags TEXT[]);\nCREATE INDEX idx_profil_tags ON profil USING GIN (tags);\nSELECT indexdef FROM pg_indexes WHERE indexname = 'idx_profil_tags';",
    "result": "indexdef\n--------------------------------------------------------------\nCREATE INDEX idx_profil_tags ON public.profil USING gin (tags)",
    "link": {
      "href": "/learn/sql/indexes-explain#_6-4-jenis-struktur-index-di-postgresql",
      "label": "6.4 Jenis struktur index di PostgreSQL"
    }
  },
  {
    "id": "brin",
    "group": "indexes",
    "front": "CREATE INDEX nama ON t USING BRIN (kolom)",
    "what": "Index ringkas per blok halaman; sangat kecil.",
    "when": "Tabel sangat besar yang datanya masuk berurutan waktu, seperti log.",
    "example": "CREATE TABLE log_besar (created_at TIMESTAMPTZ);\nCREATE INDEX idx_log_waktu ON log_besar USING BRIN (created_at);\nSELECT indexdef FROM pg_indexes WHERE indexname = 'idx_log_waktu';",
    "result": "indexdef\n----------------------------------------------------------------------\nCREATE INDEX idx_log_waktu ON public.log_besar USING brin (created_at)",
    "link": {
      "href": "/learn/sql/indexes-explain#_6-4-jenis-struktur-index-di-postgresql",
      "label": "6.4 Jenis struktur index di PostgreSQL"
    }
  },
  {
    "id": "drop-index",
    "group": "indexes",
    "front": "DROP INDEX nama",
    "what": "Menghapus index.",
    "when": "Index yang tidak pernah dipakai, atau sudah dicakup index multikolom.",
    "trap": "Periksa pemakaiannya dalam rentang waktu panjang; statistik pemakaian tidak langsung bertambah.",
    "example": "CREATE INDEX idx_sementara ON transaksi_besar (status);\nDROP INDEX idx_sementara;\nSELECT COUNT(*) AS sisa FROM pg_indexes WHERE indexname = 'idx_sementara';",
    "result": "sisa\n----\n0",
    "link": {
      "href": "/learn/sql/indexes-explain#_5-2-memilih-urutan-kolom",
      "label": "5.2 Memilih urutan kolom"
    }
  },
  {
    "id": "explain",
    "group": "indexes",
    "front": "EXPLAIN query",
    "what": "Menampilkan rencana eksekusi dan perkiraan biaya, tanpa menjalankan query.",
    "when": "Langkah pertama saat query lambat.",
    "trap": "Cost adalah angka relatif untuk membandingkan, bukan waktu.",
    "example": "EXPLAIN\nSELECT * FROM transaksi_besar WHERE customer_id = 123;",
    "result": "Seq Scan on transaksi_besar  (cost=0.00..4562.00 rows=10 width=50)\n  Filter: (customer_id = 123)",
    "link": {
      "href": "/learn/sql/indexes-explain#_2-1-konsep",
      "label": "2.1 Konsep"
    }
  },
  {
    "id": "explain-analyze",
    "group": "indexes",
    "front": "EXPLAIN ANALYZE query",
    "what": "Menjalankan query lalu menampilkan rencana beserta waktu dan jumlah baris sebenarnya.",
    "when": "Membandingkan perkiraan dengan kenyataan.",
    "trap": "Benar-benar menjalankan perintahnya. Untuk UPDATE atau DELETE, bungkus dengan BEGIN dan ROLLBACK.",
    "example": "EXPLAIN ANALYZE\nSELECT * FROM transaksi_besar WHERE customer_id = 123;",
    "result": "Seq Scan on transaksi_besar  (cost=0.00..4562.00 rows=10 width=50) (actual time=… rows=10 loops=1)\n  Filter: (customer_id = 123)\n  Rows Removed by Filter: 199990\nPlanning Time: … ms\nExecution Time: … ms",
    "link": {
      "href": "/learn/sql/indexes-explain#_2-5-explain-analyze-menjalankan-dan-mengukur",
      "label": "2.5 EXPLAIN ANALYZE: menjalankan dan mengukur"
    }
  },
  {
    "id": "buffers",
    "group": "indexes",
    "front": "EXPLAIN (ANALYZE, BUFFERS) query",
    "what": "Ditambah jumlah halaman yang disentuh: shared hit (dari cache) dan read (dari disk).",
    "when": "Mengukur apakah index benar-benar hemat.",
    "example": "EXPLAIN (ANALYZE, BUFFERS)\nSELECT * FROM transaksi_besar WHERE customer_id = 123;",
    "result": "Seq Scan on transaksi_besar  (cost=0.00..4562.00 rows=10 width=50) (actual time=… rows=10 loops=1)\n  Filter: (customer_id = 123)\n  Rows Removed by Filter: 199990\n  Buffers: shared hit=2048 read=14\nPlanning Time: … ms\nExecution Time: … ms",
    "link": {
      "href": "/learn/sql/indexes-explain#_2-5-explain-analyze-menjalankan-dan-mengukur",
      "label": "2.5 EXPLAIN ANALYZE: menjalankan dan mengukur"
    }
  },
  {
    "id": "analyze",
    "group": "indexes",
    "front": "ANALYZE tabel",
    "what": "Memperbarui statistik yang dipakai optimizer untuk memperkirakan jumlah baris.",
    "when": "Setelah impor atau perubahan data dalam jumlah besar.",
    "trap": "Statistik usang membuat perkiraan meleset jauh (1 baris padahal 50.000) dan rencana yang dipilih buruk.",
    "example": "ANALYZE transaksi_besar;\nSELECT reltuples::bigint AS perkiraan_baris\nFROM pg_class WHERE relname = 'transaksi_besar';",
    "result": "perkiraan_baris\n---------------\n200000",
    "link": {
      "href": "/learn/sql/indexes-explain#_2-6-perkiraan-vs-kenyataan",
      "label": "2.6 Perkiraan vs kenyataan"
    }
  },
  {
    "id": "trap-equals-null",
    "group": "traps",
    "front": "= NULL alih-alih IS NULL",
    "what": "Perbandingan apa pun dengan NULL menghasilkan NULL, bukan TRUE. Tidak ada error, hanya hasil kosong.",
    "example": "SELECT name FROM employees WHERE salary = NULL;",
    "result": "name\n----\n(0 baris)",
    "link": {
      "href": "/learn/sql/where#_7-2-kenapa-null-tidak-pernah-bekerja",
      "label": "7.2 Kenapa = NULL tidak pernah bekerja"
    },
    "fix": "SELECT name FROM employees WHERE salary IS NULL;",
    "fixResult": "name\n-----\nFajar"
  },
  {
    "id": "trap-not-in-null",
    "group": "traps",
    "front": "NOT IN dengan subquery yang berisi NULL",
    "what": "Satu NULL di daftar membuat syaratnya tidak pernah TRUE, jadi tidak ada baris yang lolos.",
    "example": "SELECT dept_name FROM departments\nWHERE id NOT IN (SELECT dept_id FROM employees);",
    "result": "dept_name\n---------\n(0 baris)",
    "link": {
      "href": "/learn/sql/where#_7-5-jebakan-besar-not-in-dengan-null-di-dalam-daftar",
      "label": "7.5 Jebakan besar: NOT IN dengan NULL di dalam daftar"
    },
    "fix": "SELECT dept_name FROM departments d\nWHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.id);",
    "fixResult": "dept_name\n---------\nFinance"
  },
  {
    "id": "trap-and-or",
    "group": "traps",
    "front": "AND dan OR tanpa kurung",
    "what": "AND dikerjakan lebih dulu: \"Jakarta, atau (Bandung dan gaji > 8000)\".",
    "example": "SELECT name FROM employees\nWHERE city = 'Jakarta' OR city = 'Bandung' AND salary > 8000\nORDER BY name;",
    "result": "name\n-----\nAgus\nAndi\nAyu\nBudi\nDewi\nFajar",
    "link": {
      "href": "/learn/sql/where#_3-4-urutan-prioritas-and-dikerjakan-sebelum-or",
      "label": "3.4 Urutan prioritas: AND dikerjakan sebelum OR"
    },
    "fix": "SELECT name FROM employees\nWHERE (city = 'Jakarta' OR city = 'Bandung') AND salary > 8000\nORDER BY name;",
    "fixResult": "name\n----\nAgus\nBudi"
  },
  {
    "id": "trap-desc-null",
    "group": "traps",
    "front": "ORDER BY … DESC menaruh NULL paling atas",
    "what": "Di PostgreSQL, NULL dianggap lebih besar dari nilai apa pun. Gaji kosong menjadi \"tertinggi\".",
    "example": "SELECT name, salary FROM employees\nORDER BY salary DESC LIMIT 1;",
    "result": "name  | salary\n------+-------\nFajar | NULL",
    "link": {
      "href": "/learn/sql/select#_7-6-order-by-mengurutkan-hasil",
      "label": "7.6 ORDER BY: mengurutkan hasil"
    },
    "fix": "SELECT name, salary FROM employees\nORDER BY salary DESC NULLS LAST LIMIT 1;",
    "fixResult": "name | salary\n-----+--------\nBudi | 9000.00"
  },
  {
    "id": "trap-case-else-null",
    "group": "traps",
    "front": "CASE … ELSE ikut menangkap NULL",
    "what": "NULL tidak memenuhi syarat WHEN mana pun, sehingga jatuh ke ELSE.",
    "example": "SELECT name, CASE WHEN salary >= 6000 THEN 'Sedang'\n                  ELSE 'Rendah' END AS kategori\nFROM employees WHERE id = 8;",
    "result": "name  | kategori\n------+---------\nFajar | Rendah",
    "link": {
      "href": "/learn/sql/case-functions#_1-4-jebakan-2-null-jatuh-ke-else",
      "label": "1.4 Jebakan 2: NULL jatuh ke ELSE"
    },
    "fix": "SELECT name, CASE WHEN salary IS NULL THEN 'Belum tercatat'\n                  WHEN salary >= 6000 THEN 'Sedang'\n                  ELSE 'Rendah' END AS kategori\nFROM employees WHERE id = 8;",
    "fixResult": "name  | kategori\n------+---------------\nFajar | Belum tercatat"
  },
  {
    "id": "trap-left-join-where",
    "group": "traps",
    "front": "Syarat tabel kanan di WHERE pada LEFT JOIN",
    "what": "Baris tanpa pasangan bernilai NULL di kolom kanan, lalu dibuang WHERE. LEFT JOIN berubah menjadi INNER JOIN.",
    "example": "SELECT COUNT(*)\nFROM employees e\nLEFT JOIN orders o ON o.employee_id = e.id\nWHERE o.amount > 300;",
    "result": "count\n-----\n3",
    "link": {
      "href": "/learn/sql/join#_3-6-jebakan-besar-where-yang-membunuh-left-join",
      "label": "3.6 Jebakan besar: WHERE yang membunuh LEFT JOIN"
    },
    "fix": "SELECT COUNT(*)\nFROM employees e\nLEFT JOIN orders o ON o.employee_id = e.id AND o.amount > 300;",
    "fixResult": "count\n-----\n8"
  },
  {
    "id": "trap-count-star-left-join",
    "group": "traps",
    "front": "COUNT(*) setelah LEFT JOIN",
    "what": "LEFT JOIN tetap menghasilkan satu baris berisi NULL untuk kelompok kosong, dan COUNT(*) menghitungnya.",
    "example": "SELECT d.dept_name, COUNT(*)\nFROM departments d LEFT JOIN employees e ON e.dept_id = d.id\nWHERE d.dept_name = 'Finance' GROUP BY d.dept_name;",
    "result": "dept_name | count\n----------+------\nFinance   | 1",
    "link": {
      "href": "/learn/sql/join#_3-5-pola-paling-penting-menghitung-termasuk-yang-nol",
      "label": "3.5 Pola paling penting: menghitung termasuk yang nol"
    },
    "fix": "SELECT d.dept_name, COUNT(e.id)\nFROM departments d LEFT JOIN employees e ON e.dept_id = d.id\nWHERE d.dept_name = 'Finance' GROUP BY d.dept_name;",
    "fixResult": "dept_name | count\n----------+------\nFinance   | 0"
  },
  {
    "id": "trap-fan-out",
    "group": "traps",
    "front": "SUM atau AVG setelah JOIN satu-ke-banyak",
    "what": "Baris di sisi \"satu\" muncul sekali untuk setiap pasangannya, sehingga ikut terhitung berkali-kali.",
    "example": "SELECT ROUND(AVG(e.salary), 2)\nFROM employees e LEFT JOIN orders o ON o.employee_id = e.id\nWHERE e.dept_id = 1;",
    "result": "round\n-------\n6600.00",
    "link": {
      "href": "/learn/sql/join#_8-1-masalahnya-fan-out",
      "label": "8.1 Masalahnya (fan-out)"
    },
    "fix": "SELECT ROUND(AVG(salary), 2)\nFROM employees\nWHERE dept_id = 1;",
    "fixResult": "round\n-------\n7000.00"
  },
  {
    "id": "trap-inner-join-loss",
    "group": "traps",
    "front": "INNER JOIN membuang baris tanpa pasangan",
    "what": "Total hasil tidak cocok dengan sumber. Pesanan milik karyawan yang tidak terdaftar hilang tanpa pesan.",
    "example": "SELECT SUM(o.amount)\nFROM orders o JOIN employees e ON e.id = o.employee_id;",
    "result": "sum\n-------\n2100.00",
    "link": {
      "href": "/learn/sql/join#_8-5-cara-mendeteksi-fan-out",
      "label": "8.5 Cara mendeteksi fan-out"
    },
    "fix": "SELECT SUM(amount) FROM orders;  -- cocokkan dengan sumber",
    "fixResult": "sum\n-------\n2200.00"
  },
  {
    "id": "trap-row-number-ties",
    "group": "traps",
    "front": "ROW_NUMBER memilih sembarang di antara nilai kembar",
    "what": "Ayu dan Dewi bergaji sama; siapa yang mendapat nomor 1 tidak dijamin dan bisa berubah.",
    "example": "SELECT name FROM (\n  SELECT name, ROW_NUMBER() OVER (ORDER BY salary DESC NULLS LAST) AS rn\n  FROM employees WHERE dept_id = 1) x\nWHERE rn = 1;",
    "result": "name\n----\nAyu",
    "link": {
      "href": "/learn/sql/window-functions#_2-3-row-number-tanpa-tie-breaker-hasil-tidak-pasti",
      "label": "2.3 ROW_NUMBER tanpa tie-breaker: hasil tidak pasti"
    },
    "fix": "SELECT name FROM (\n  SELECT name, RANK() OVER (ORDER BY salary DESC NULLS LAST) AS rnk\n  FROM employees WHERE dept_id = 1) x\nWHERE rnk = 1\nORDER BY name;",
    "fixResult": "name\n----\nAyu\nDewi"
  },
  {
    "id": "trap-default-frame",
    "group": "traps",
    "front": "last_value dan total berjalan dengan bingkai bawaan",
    "what": "Bingkai bawaan berakhir di baris saat ini, dan memakai RANGE: nilai kembar mendapat total yang sama.",
    "example": "SELECT name, SUM(salary) OVER (ORDER BY salary) AS berjalan\nFROM employees WHERE dept_id = 1\nORDER BY salary, id;",
    "result": "name | berjalan\n-----+---------\nAndi | 6000.00\nAyu  | 21000.00\nDewi | 21000.00",
    "link": {
      "href": "/learn/sql/window-functions#_6-3-frame-bawaan-dan-jebakan-nilai-kembar",
      "label": "6.3 Frame bawaan dan jebakan nilai kembar"
    },
    "fix": "SELECT name, SUM(salary) OVER (ORDER BY salary, id\n         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS berjalan\nFROM employees WHERE dept_id = 1\nORDER BY salary, id;",
    "fixResult": "name | berjalan\n-----+---------\nAndi | 6000.00\nAyu  | 13500.00\nDewi | 21000.00"
  },
  {
    "id": "trap-union-dedup",
    "group": "traps",
    "front": "UNION padahal maksudnya UNION ALL",
    "what": "UNION membuang baris kembar, termasuk yang sah: dua kota yang sama dari dua departemen.",
    "example": "SELECT COUNT(*) FROM (\n  SELECT city FROM employees WHERE dept_id = 1\n  UNION\n  SELECT city FROM employees WHERE dept_id = 2) t;",
    "result": "count\n-----\n2",
    "link": {
      "href": "/learn/sql/cheatsheet#_6-4-union-intersect-except",
      "label": "6.4 UNION, INTERSECT, EXCEPT"
    },
    "fix": "SELECT COUNT(*) FROM (\n  SELECT city FROM employees WHERE dept_id = 1\n  UNION ALL\n  SELECT city FROM employees WHERE dept_id = 2) t;",
    "fixResult": "count\n-----\n6"
  },
  {
    "id": "trap-integer-division",
    "group": "traps",
    "front": "Pembagian bilangan bulat",
    "what": "Bilangan bulat dibagi bilangan bulat membuang pecahan. Persentase menjadi 0.",
    "example": "SELECT 4 / 8 * 100 AS persen;",
    "result": "persen\n------\n0",
    "link": {
      "href": "/learn/sql/select#_7-3-menghitung-di-dalam-select",
      "label": "7.3 Menghitung di dalam SELECT"
    },
    "fix": "SELECT 4 * 100.0 / 8 AS persen;",
    "fixResult": "persen\n-------------------\n50.0000000000000000"
  },
  {
    "id": "trap-between-timestamp",
    "group": "traps",
    "front": "BETWEEN pada tanggal dan jam",
    "what": "Batas atas '2026-01-31' dibaca pukul 00.00, sehingga kejadian siang hari tanggal 31 tidak ikut.",
    "example": "SELECT TIMESTAMP '2026-01-31 10:00'\n       BETWEEN '2026-01-01' AND '2026-01-31' AS ikut;",
    "result": "ikut\n----\nf",
    "link": {
      "href": "/learn/sql/where#_5-3-between-untuk-tanggal-dan-jebakannya",
      "label": "5.3 BETWEEN untuk tanggal dan jebakannya"
    },
    "fix": "SELECT TIMESTAMP '2026-01-31 10:00' >= '2026-01-01'\n   AND TIMESTAMP '2026-01-31 10:00' <  '2026-02-01' AS ikut;",
    "fixResult": "ikut\n----\nt"
  },
  {
    "id": "trap-incomplete-period",
    "group": "traps",
    "front": "Periode belum lengkap dibandingkan dengan periode penuh",
    "what": "Data Maret baru sampai tanggal 5, lalu dibandingkan dengan Februari penuh: tampak anjlok 72,7%.",
    "example": "SELECT DATE_TRUNC('month', order_date)::date AS bulan, SUM(amount)\nFROM orders GROUP BY 1 ORDER BY 1;",
    "result": "bulan      | sum\n-----------+--------\n2025-01-01 | 800.00\n2025-02-01 | 1100.00\n2025-03-01 | 300.00",
    "link": {
      "href": "/learn/sql/ready-for-work#_5-3-pembahasan",
      "label": "5.3 Pembahasan"
    },
    "fix": "SELECT DATE_TRUNC('month', order_date)::date AS bulan, SUM(amount)\nFROM orders\nWHERE EXTRACT(DAY FROM order_date) <= 5\nGROUP BY 1 ORDER BY 1;",
    "fixResult": "bulan      | sum\n-----------+-------\n2025-01-01 | 500.00\n2025-02-01 | 700.00\n2025-03-01 | 300.00"
  },
  {
    "id": "trap-timezone",
    "group": "traps",
    "front": "Memotong tanggal menurut UTC untuk laporan bisnis di WIB",
    "what": "Transaksi pukul 23.30 UTC sudah masuk tanggal berikutnya di Jakarta.",
    "example": "SELECT (TIMESTAMPTZ '2025-01-05 23:30:00+00')::date AS tanggal_utc;",
    "result": "tanggal_utc\n-----------\n2025-01-05",
    "link": {
      "href": "/learn/sql/case-functions#_6-9-zona-waktu-penting-untuk-indonesia",
      "label": "6.9 Zona waktu: penting untuk Indonesia"
    },
    "fix": "SELECT (TIMESTAMPTZ '2025-01-05 23:30:00+00'\n        AT TIME ZONE 'Asia/Jakarta')::date AS tanggal_wib;",
    "fixResult": "tanggal_wib\n-----------\n2025-01-06"
  },
  {
    "id": "trap-type-mismatch",
    "group": "traps",
    "front": "Tipe parameter berbeda dari tipe kolom",
    "what": "customer_id = 123.0 memaksa kolom INT diubah menjadi numeric di setiap baris. Index tidak terpakai, tanpa pesan.",
    "example": "CREATE INDEX idx_c ON transaksi_besar (customer_id);\nEXPLAIN (COSTS OFF)\nSELECT * FROM transaksi_besar WHERE customer_id = 123.0;",
    "result": "Gather\n  Workers Planned: 1\n  ->  Parallel Seq Scan on transaksi_besar\n        Filter: ((customer_id)::numeric = 123.0)",
    "link": {
      "href": "/learn/sql/indexes-explain#_4-4-tipe-data-yang-tidak-cocok",
      "label": "4.4 Tipe data yang tidak cocok"
    },
    "fix": "CREATE INDEX idx_c ON transaksi_besar (customer_id);\nEXPLAIN (COSTS OFF)\nSELECT * FROM transaksi_besar WHERE customer_id = 123;",
    "fixResult": "Bitmap Heap Scan on transaksi_besar\n  Recheck Cond: (customer_id = 123)\n  ->  Bitmap Index Scan on idx_c\n        Index Cond: (customer_id = 123)"
  },
  {
    "id": "trap-update-without-where",
    "group": "traps",
    "front": "UPDATE atau DELETE tanpa WHERE",
    "what": "Semua baris berubah. Setidaknya pesannya terlihat: UPDATE 8, bukan UPDATE 1.",
    "example": "UPDATE emp_latihan SET city = 'Bandung';",
    "result": "UPDATE 8",
    "link": {
      "href": "/learn/sql/modifying-data#_3-8-bencana-update-tanpa-where",
      "label": "3.8 Bencana: UPDATE tanpa WHERE"
    },
    "fix": "UPDATE emp_latihan SET city = 'Bandung' WHERE id = 2;",
    "fixResult": "UPDATE 1"
  },
  {
    "id": "trap-explain-analyze-dml",
    "group": "traps",
    "front": "EXPLAIN ANALYZE pada UPDATE atau DELETE",
    "what": "EXPLAIN ANALYZE benar-benar menjalankan perintahnya. Datanya ikut terhapus.",
    "example": "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF)\nDELETE FROM emp_latihan WHERE salary IS NULL;\nSELECT COUNT(*) AS sisa FROM emp_latihan;",
    "result": "Delete on emp_latihan (actual rows=0 loops=1)\n  ->  Seq Scan on emp_latihan (actual rows=1 loops=1)\n        Filter: (salary IS NULL)\n        Rows Removed by Filter: 7\n\nsisa\n----\n7",
    "link": {
      "href": "/learn/sql/indexes-explain#_2-5-explain-analyze-menjalankan-dan-mengukur",
      "label": "2.5 EXPLAIN ANALYZE: menjalankan dan mengukur"
    },
    "fix": "BEGIN;\nEXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF)\nDELETE FROM emp_latihan WHERE salary IS NULL;\nROLLBACK;\nSELECT COUNT(*) AS sisa FROM emp_latihan;",
    "fixResult": "BEGIN\n\nDelete on emp_latihan (actual rows=0 loops=1)\n  ->  Seq Scan on emp_latihan (actual rows=1 loops=1)\n        Filter: (salary IS NULL)\n        Rows Removed by Filter: 7\n\nROLLBACK\n\nsisa\n----\n8"
  }
]
