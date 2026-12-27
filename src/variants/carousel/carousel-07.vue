<script lang="ts">
export const description = "Tombol maju-mundur pindah ke bawah, di sisi kiri."
</script>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { cn } from "@/lib/utils"
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel'

const images = [
  "/samples/photos/photo-13.svg",
  "/samples/photos/photo-14.svg",
  "/samples/photos/photo-15.svg",
  "/samples/photos/photo-16.svg",
  "/samples/photos/photo-17.svg",
]

const api = ref<CarouselApi>()

function setApi(value: CarouselApi) {
  api.value = value
}

const current = ref(0)

function setCurrent(value: typeof current['value']) {
  current.value = value
}

const count = ref(0)

function setCount(value: typeof count['value']) {
  count.value = value
}

watch(api, (newApi) => {
    if (!newApi) {
      return
    }

    setCount(newApi.scrollSnapList().length);
    setCurrent(newApi.selectedScrollSnap() + 1);

    newApi.on("select", () => {
      setCurrent(newApi.selectedScrollSnap() + 1);
    });
})
</script>

<template>
  <div class="mx-auto w-full max-w-xs py-4">
    <Carousel class="w-full max-w-xs" @init-api="setApi">
      <CarouselContent>
        <CarouselItem v-for="image in images" :key="image">
          <img
            alt="Sample photo"
            class="size-full rounded-lg object-cover"
            :src="image"
          />
        </CarouselItem>
      </CarouselContent>
      <CarouselPrevious class="top-[calc(100%+0.5rem)] left-0 translate-y-0" />
      <CarouselNext class="top-[calc(100%+0.5rem)] left-2 translate-x-full translate-y-0" />
    </Carousel>
    <div class="mt-4 flex items-center justify-end gap-2">
      <button v-for="(_, index) in Array.from({ length: count })"
        :class="cn('h-3.5 w-3.5 rounded-full border-2', {
          'border-primary': current === index + 1,
        })"
        :key="index"
        type="button"
        :aria-current="current === index + 1"
        :aria-label="`Go to slide ${index + 1}`"
        @click="api?.scrollTo(index)"
      />
    </div>
  </div>
</template>
