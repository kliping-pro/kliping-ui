<script setup lang="ts">
import DocsTreePanel from './DocsTreePanel.vue'
import DocsTreeResizer from './DocsTreeResizer.vue'

/**
 * Sidebar dokumentasi desktop: panel mengambang yang membulat dan berbingkai,
 * berisi pohon ala Explorer (`DocsTreePanel`, UI-7.1). Lebarnya bisa diseret dan
 * diingat (`DocsTreeResizer`, UI-7.2; variabel `--docs-tree-width`). Layar
 * sempit memakai panel yang sama lewat ikon folder di breadcrumb.
 */
</script>

<template>
  <div data-pane-hide class="sticky top-(--header-height) z-30 hidden h-[calc(100svh-var(--header-height))] shrink-0 p-(--frame-gap) pt-1 pl-[calc(var(--frame-gap)-var(--wrapper-padding))] lg:block">
    <div class="relative h-full w-(--docs-tree-width,16rem)">
      <nav aria-label="Documentation" class="bg-background text-sidebar-foreground h-full w-full overflow-hidden overscroll-none">
        <DocsTreePanel />
      </nav>
      <DocsTreeResizer />
    </div>
  </div>
</template>
