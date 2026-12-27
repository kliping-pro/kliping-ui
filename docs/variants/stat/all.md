---
title: Stat
description: "4 varian Stat."
layout: page
---

<script setup>
import Stat01 from '@/variants/stat/stat-01.vue'
import Stat02 from '@/variants/stat/stat-02.vue'
import Stat03 from '@/variants/stat/stat-03.vue'
import Stat04 from '@/variants/stat/stat-04.vue'
</script>

<VariantPage>

<VariantItem name="stat-01" description="Kartu KPI: angka besar, perubahan dari bulan lalu dengan ikon naik/turun, dan satu kalimat keterangan."><Stat01 /></VariantItem>

<VariantItem name="stat-02" description="Kartu KPI berikon: ubin ikon berwarna token di samping label, angka besar, dan catatan kecil."><Stat02 /></VariantItem>

<VariantItem name="stat-03" description="Kartu KPI target: angka saat ini, bilah progres menuju target bulan ini, persentase, dan sisa yang kurang."><Stat03 /></VariantItem>

<VariantItem name="stat-04" description="Kartu KPI dengan garis tren kecil: angka besar dan sparkline SVG 12 titik terakhir, tanpa pustaka grafik."><Stat04 /></VariantItem>

</VariantPage>
