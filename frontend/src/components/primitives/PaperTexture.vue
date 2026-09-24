<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import {
  defaultObjectSizing,
  emptyPixel,
  getShaderColorFromString,
  getShaderNoiseTexture,
  paperTextureFragmentShader,
  ShaderFitOptions,
  ShaderMount,
  type ShaderMountUniforms,
} from '@paper-design/shaders'

const props = defineProps<{
  tone: 'overview' | 'task'
  seed: number
  clipPath?: string
}>()

const mountPoint = ref<HTMLDivElement | null>(null)
let shaderMount: ShaderMount | null = null
let disposed = false

function readPaperColor(token: string, fallback: string) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim()
  return getShaderColorFromString(value || fallback)
}

async function mountTexture() {
  const host = mountPoint.value
  const noiseTexture = getShaderNoiseTexture()
  if (!host || !noiseTexture) return

  const emptyImage = new Image()
  emptyImage.src = emptyPixel

  try {
    await Promise.all([noiseTexture.decode(), emptyImage.decode()])
    if (disposed || mountPoint.value !== host) return

    const uniforms = {
      u_image: emptyImage,
      u_isImage: false,
      u_colorBack: [1, 1, 1, 0],
      u_colorPaper: readPaperColor(
        props.tone === 'overview' ? '--dashboard-paper-overview' : '--dashboard-paper-note',
        props.tone === 'overview' ? '#fffdf7' : '#fff9e8',
      ),
      u_colorShadow: readPaperColor('--dashboard-paper-relief', '#85765c38'),
      u_blending: 0,
      u_distortion: 0,
      u_clip: false,
      u_angle: 126,
      u_seed: props.seed,
      u_roughness: 0.15,
      u_roughnessSize: 0.54,
      u_roughnessRows: 0.03,
      u_fiber: 0.08,
      u_fiberSize: 0.58,
      u_folds: 0.06,
      u_foldSizeX: 0.72,
      u_foldSizeY: 0.61,
      u_foldOffsetX: 0.31,
      u_foldOffsetY: 0.58,
      u_wrinkles: 0.3,
      u_wrinkleSize: 0.48,
      u_crumples: 0.68,
      u_crumpleCount: 9,
      u_drops: 0,
      u_noiseTexture: noiseTexture,
      u_fit: ShaderFitOptions[defaultObjectSizing.fit],
      u_scale: defaultObjectSizing.scale,
      u_rotation: defaultObjectSizing.rotation,
      u_originX: defaultObjectSizing.originX,
      u_originY: defaultObjectSizing.originY,
      u_offsetX: defaultObjectSizing.offsetX,
      u_offsetY: defaultObjectSizing.offsetY,
      u_worldWidth: defaultObjectSizing.worldWidth,
      u_worldHeight: defaultObjectSizing.worldHeight,
    } satisfies ShaderMountUniforms

    shaderMount = new ShaderMount(
      host,
      paperTextureFragmentShader,
      uniforms,
      { alpha: false, antialias: false, depth: false, stencil: false },
      0,
      0,
      1,
      480_000,
    )
  } catch {
    // Keep the CSS paper surface visible when WebGL2 or shader initialization is unavailable.
    host.querySelectorAll('canvas').forEach((canvas) => canvas.remove())
  }
}

onMounted(() => {
  void mountTexture()
})

onBeforeUnmount(() => {
  disposed = true
  shaderMount?.dispose()
  shaderMount = null
})
</script>

<template>
  <div
    ref="mountPoint"
    class="dashboard-paper-texture"
    :class="`dashboard-paper-texture--${props.tone}`"
    :style="{ clipPath: props.clipPath }"
    aria-hidden="true"
  />
</template>
