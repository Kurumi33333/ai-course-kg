<script setup lang="ts">
import { computed } from 'vue'

// CSS-only adaptation of Vue Bits Fold Text: https://vue-bits.dev/text-animations/fold-text
const props = defineProps<{
  text: string
}>()

const characters = computed(() => Array.from(props.text))
</script>

<template>
  <span class="fold-text">
    <span class="sr-only">{{ text }}</span>
    <span
      class="fold-text__visual"
      aria-hidden="true"
    >
      <span
        v-for="(character, index) in characters"
        :key="`${text}-${index}`"
        class="fold-text__segment"
        :style="{ '--fold-index': index }"
      >
        <span class="fold-text__piece">{{ character }}</span>
      </span>
    </span>
  </span>
</template>

<style scoped>
.fold-text {
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
  line-height: inherit;
}

.fold-text__visual {
  white-space: pre-wrap;
}

.fold-text__segment {
  display: inline-block;
  perspective: 520px;
  transform-style: preserve-3d;
}

.fold-text__piece {
  position: relative;
  display: inline-block;
  line-height: inherit;
  transform-origin: 50% 0%;
  transform-style: preserve-3d;
  backface-visibility: hidden;
  animation: fold-text-unfold 480ms cubic-bezier(0.4, 0, 0.2, 1) both;
  animation-delay: calc(var(--fold-index) * 18ms);
}

.fold-text__piece::after {
  position: absolute;
  inset: -0.06em -0.02em;
  border-radius: var(--kg-apple-radius-compact);
  background: linear-gradient(
    180deg,
    rgb(0 0 0 / 38%) 0%,
    rgb(0 0 0 / 10%) 42%,
    rgb(255 255 255 / 16%) 100%
  );
  content: '';
  opacity: 0;
  pointer-events: none;
  mix-blend-mode: multiply;
  animation: fold-text-crease 480ms cubic-bezier(0.4, 0, 0.2, 1) both;
  animation-delay: calc(var(--fold-index) * 18ms);
}

@keyframes fold-text-unfold {
  0% {
    opacity: 0;
    transform: rotateX(-90deg);
  }

  35% {
    opacity: 1;
  }

  100% {
    opacity: 1;
    transform: rotateX(0deg);
  }
}

@keyframes fold-text-crease {
  0% {
    opacity: 0.48;
  }

  100% {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .fold-text__piece,
  .fold-text__piece::after {
    animation: none;
  }

  .fold-text__piece {
    opacity: 1;
    transform: none;
  }

  .fold-text__piece::after {
    opacity: 0;
  }
}
</style>
