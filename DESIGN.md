# DESIGN.md

Aturan tampilan Kliping: situs, komponen, dan nanti versi React. Nilainya hidup di `src/assets/main.css`; dokumen
ini menjelaskan pemakaiannya. Kalau keduanya berbeda, perbaiki salah satunya di commit yang sama.

## Arah

Kertas hangat dan tinta hitam. Tenang, lapang, isi lebih menonjol daripada bingkainya.

- Warna hanya untuk status dan grafik. Status selalu bersama kata atau ikon. Tombol utama memakai tinta.
- Garis tipis, bayangan kecil. Tidak ada kartu berbayang di dalam kartu.
- Komponen memakai kelas token, tidak pernah menulis heksa atau warna palet Tailwind.

## Warna

| Token | Terang | Gelap | Dipakai untuk |
| --- | --- | --- | --- |
| `--sidebar` | `#f5f4ee` | `#151412` | Latar luar dan menu |
| `--background`, `--card` | `#ffffff` | `#1f1e1c` | Kertas dan kartu |
| `--popover` | `#ffffff` | `#262522` | Menu, popover |
| `--surface` | `#faf9f5` | `#191816` | Alas di dalam kartu, blok kode |
| `--foreground`, `--primary`, `--ring` | `#161615` | `#f3f1ea` | Teks, tombol utama, fokus |
| `--muted-foreground` | `#5a5955` | `#b8b5ab` | Keterangan |
| `--muted`, `--accent` | `#f2f1ea` | `#2a2926`, `#322f2a` | Latar lembut, sorotan menu |
| `--secondary` | `#ebe8de` | `#36332d` | Tombol kedua, rel slider dan progress |
| `--pill`, `--sidebar-accent` | `#e9e6dc` | `#322f2a`, `#25231f` | Halaman aktif di menu |
| `--input` | `#85837b` | `#858278` | Tepi isian |
| `--destructive` | `#c22f2f` | `#f08080` | Hapus, bahaya, dan galat |
| `--success` | `#2c6e3f` | `#86cc9b` | Berhasil, aktif, naik |
| `--info` | `#2a5db0` | `#93b8f0` | Keterangan, sedang berjalan |
| `--warning` | `#8a5207` | `#eebc62` | Menunggu, mendekati batas |

**Status.** Keempat warna status terbaca sebagai teks (minimal 4,5:1) di atas kertas, `--muted`, dan latar lembutnya
sendiri. Tiga bentuk saja: teks atau ikon (`text-success`), latar lembut (`bg-success/10 text-success`), atau penuh
(`bg-success text-success-foreground`). Kelasnya sama di mode gelap, tanpa `dark:`.

**Bintang penilaian** memakai tinta (`fill-foreground`), yang kosong `fill-muted`. Bintang bukan status.

**Grafik.** Satu warna saja: tinta (`--chart-1`), lalu abu-abu hangat (`--chart-2` sampai `--chart-5`), selalu dengan
urutan itu. Gelap dan terang berselang supaya deret yang bersebelahan terbedakan, semuanya minimal 3:1 di kedua mode.
Grafik satu deret memakai `--chart-1` untuk semua batangnya. Bedakan deret juga lewat legenda atau label.

## Bentuk

| Bagian | Sudut | Kelas |
| --- | --- | --- |
| Pilihan di dalam rel, tombol di dalam isian | 6px | `rounded-sm` |
| Tombol, isian, tab, item menu | 8px | `rounded-md` |
| Kartu, panel, menu, popover | 12px | `rounded-lg` |
| Dialog, laci, papan halaman | 16px | `rounded-xl` |
| Lencana, foto profil, kotak cari situs | Pil | `rounded-full` |

Bayangan: `shadow-xs` kartu dan tombol garis, `shadow-md` menu, `shadow-lg` dialog. Isian tidak berbayang.

## Huruf

Plus Jakarta Sans (lisensi OFL, berkasnya di `docs/public/fonts`). Isi 13px (`text-sm`), keterangan dan kepala tabel
12px (`text-xs`), judul kartu 15px, judul dialog 16px. Prosa dokumentasi dan halaman depan memakai ukurannya sendiri.

## Ukuran sentuh dan akses

- Mouse: tombol dan isian 32px, kecil 28px, besar 40px.
- Jari: paling kecil 44px, lewat `pointer-coarse:min-h-11`. Ukuran `xs` pengecualian; jangan dipakai sebagai satu-satunya
  jalan ke sebuah aksi di HP.
- Pakai `min-h`, bukan `h`, untuk ukuran sentuh, supaya `h-auto` dari pemakai tetap berlaku.
- Isian di layar sentuh berhuruf 16px, supaya iPhone tidak memperbesar layar.
- Garis fokus terlihat di setiap kontrol. Kontras teks minimal 4,5:1, tepi isian 3:1.
- Periksa di 390 dan 1440px, terang dan gelap.

## Situs dokumentasi

Latar polos (`--background`) di semua halaman: tanpa krem, gradasi, atau pola. Pemisah cukup garis `--border`.

## Teks

Tanpa tanda pisah panjang (em dash) di teks situs, dokumentasi, dan kode registry. Pakai titik, koma, atau titik dua;
nilai kosong ditulis `-`. Dijaga `npm run check:dash`.
