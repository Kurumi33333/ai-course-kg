<template>
  <div
    ref="containerRef"
    :class="['w-full h-full overflow-hidden relative', className]"
    :style="containerStyle"
    aria-hidden="true"
  />
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, useTemplateRef, nextTick, type CSSProperties } from 'vue';
import { Renderer, Program, Mesh, Triangle } from 'ogl';
import { cssColorToRgb, readCssColor, useAmbientCanvas, useThemeClassChange } from '@/composables/useAmbientCanvas';

interface LightfallProps {
  className?: string;
  dpr?: number;
  paused?: boolean;
  speed?: number;
  streakCount?: number;
  streakWidth?: number;
  streakLength?: number;
  glow?: number;
  density?: number;
  twinkle?: number;
  zoom?: number;
  backgroundGlow?: number;
  opacity?: number;
  mouseInteraction?: boolean;
  mouseStrength?: number;
  mouseRadius?: number;
  mouseDampening?: number;
  mixBlendMode?: string;
}

type RGB = [number, number, number];

const MAX_COLORS = 8;

const props = withDefaults(defineProps<LightfallProps>(), {
  className: '',
  dpr: undefined,
  mixBlendMode: undefined,
  paused: false,
  speed: 0.5,
  streakCount: 2,
  streakWidth: 1,
  streakLength: 1,
  glow: 1,
  density: 0.6,
  twinkle: 1,
  zoom: 3,
  backgroundGlow: 0.5,
  opacity: 1,
  mouseInteraction: false,
  mouseStrength: 0.5,
  mouseRadius: 1,
  mouseDampening: 0.15
});

const containerRef = useTemplateRef<HTMLDivElement>('containerRef');

const containerStyle = computed<CSSProperties>(() =>
  props.mixBlendMode ? { mixBlendMode: props.mixBlendMode as CSSProperties['mixBlendMode'] } : {}
);

const hexToRGB = (color: string): RGB => cssColorToRgb(color);

const prepColors = (input?: string[]) => {
  const base = (input && input.length ? input : ['#90abc8', '#9bb5d0', '#7b8493']).slice(0, MAX_COLORS);
  const count = base.length;
  const arr: RGB[] = [];
  for (let i = 0; i < MAX_COLORS; i++) arr.push(hexToRGB(base[Math.min(i, base.length - 1)]!));
  const avg: RGB = [0, 0, 0];
  for (let i = 0; i < count; i++) {
    avg[0] += arr[i]![0];
    avg[1] += arr[i]![1];
    avg[2] += arr[i]![2];
  }
  avg[0] /= count;
  avg[1] /= count;
  avg[2] /= count;
  return { arr, count, avg };
};

const vertex = `
attribute vec2 position;
attribute vec2 uv;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const fragment = `
precision highp float;

uniform vec3  iResolution;
uniform vec2  iMouse;
uniform float iTime;

uniform vec3  uColor0;
uniform vec3  uColor1;
uniform vec3  uColor2;
uniform vec3  uColor3;
uniform vec3  uColor4;
uniform vec3  uColor5;
uniform vec3  uColor6;
uniform vec3  uColor7;
uniform int   uColorCount;

uniform vec3  uBgColor;
uniform vec3  uMouseColor;
uniform float uSpeed;
uniform int   uStreakCount;
uniform float uStreakWidth;
uniform float uStreakLength;
uniform float uGlow;
uniform float uDensity;
uniform float uTwinkle;
uniform float uZoom;
uniform float uBgGlow;
uniform float uOpacity;
uniform float uMouseEnabled;
uniform float uMouseStrength;
uniform float uMouseRadius;

varying vec2 vUv;

vec3 palette(float h) {
  int count = uColorCount;
  if (count < 1) count = 1;
  int idx = int(floor(clamp(h, 0.0, 0.999999) * float(count)));
  if (idx <= 0) return uColor0;
  if (idx == 1) return uColor1;
  if (idx == 2) return uColor2;
  if (idx == 3) return uColor3;
  if (idx == 4) return uColor4;
  if (idx == 5) return uColor5;
  if (idx == 6) return uColor6;
  return uColor7;
}

vec3 tanhv(vec3 x) {
  vec3 e = exp(-2.0 * x);
  return (1.0 - e) / (1.0 + e);
}

vec2 sceneC(vec2 frag, vec2 r) {
  vec2 P = (frag + frag - r) / r.x;
  float z = 0.0;
  float d = 1e3;
  vec4 O = vec4(0.0);
  for (int k = 0; k < 39; k++) {
    if (d <= 1e-4) break;
    O = z * normalize(vec4(P, uZoom, 0.0)) - vec4(0.0, 4.0, 1.0, 0.0) / 4.5;
    d = 1.0 - sqrt(length(O * O));
    z += d;
  }
  return vec2(O.x, atan(O.z, O.y));
}

void mainImage(out vec4 o, vec2 C) {
  vec2 r = iResolution.xy;
  vec2 uv0 = (C + C - r) / r.x;
  float T = 0.1 * iTime * uSpeed + 9.0;
  float angRings = max(1.0, floor(6.28318530718 * max(uDensity, 0.05) + 0.5));
  vec2 Y = vec2(5e-3, 6.28318530718 / angRings);

  vec2 c0 = sceneC(C, r);
  vec2 cdx = sceneC(C + vec2(1.0, 0.0), r);
  vec2 cdy = sceneC(C + vec2(0.0, 1.0), r);
  vec2 dCx = cdx - c0;
  vec2 dCy = cdy - c0;
  dCx.y -= 6.28318530718 * floor(dCx.y / 6.28318530718 + 0.5);
  dCy.y -= 6.28318530718 * floor(dCy.y / 6.28318530718 + 0.5);
  vec2 fw = abs(dCx) + abs(dCy);
  C = c0;

  vec2 P = vec2(2.0, 1.0) * uv0 - (r / r.x) * vec2(0.0, 1.0);
  vec4 O = vec4(uBgColor * 90.0 * uBgGlow / (1e3 * dot(P, P) + 6.0), 0.0);

  float mGlow = 0.0;
  if (uMouseEnabled > 0.5) {
    vec2 mN = (iMouse + iMouse - r) / r.x;
    float md = length(uv0 - mN);
    mGlow = exp(-md * md / max(uMouseRadius * uMouseRadius, 1e-4)) * uMouseStrength;
    O.rgb += uMouseColor * mGlow * 0.25;
  }

  float zr = 5e-4 * uStreakWidth;
  vec2 rr = vec2(max(length(fw), 1e-5));
  float tail = 19.0 / max(uStreakLength, 0.05);

  for (int m = 0; m < 16; m++) {
    if (m >= uStreakCount) break;
    float jf = float(m) + 1.0;
    float ic = fract(sin(dot(vec2(jf, floor(C.x / Y.x + 0.5)), vec2(7.0, 11.0)) * 73.0));
    vec2 Pp = C - (T + T * ic) * vec2(0.0, 1.0);
    Pp -= floor(Pp / Y + 0.5) * Y;
    float h = fract(8663.0 * ic);
    vec3 col = palette(h);
    float weight = mix(1.5, 1.0 + sin(T + 7.0 * h + 4.0), uTwinkle);
    weight *= (1.0 + mGlow * 2.0);
    vec2 inner = vec2(length(max(Pp, vec2(-1.0, 0.0))), length(Pp) - zr) - zr;
    vec2 sm = vec2(1.0) - smoothstep(-rr, rr, inner);
    O.rgb += dot(sm, vec2(exp(tail * Pp.y), 3.0)) * col * weight;
    C.x += Y.x / 8.0;
  }

  vec3 colr = sqrt(tanhv(max(O.rgb * uGlow - vec3(0.04, 0.08, 0.02), 0.0)));
  o = vec4(colr, uOpacity);
}

void main() {
  vec4 color;
  mainImage(color, vUv * iResolution.xy);
  gl_FragColor = color;
}
`;

interface Uniforms {
  iResolution: { value: [number, number, number] };
  iMouse: { value: [number, number] };
  iTime: { value: number };
  uColor0: { value: RGB };
  uColor1: { value: RGB };
  uColor2: { value: RGB };
  uColor3: { value: RGB };
  uColor4: { value: RGB };
  uColor5: { value: RGB };
  uColor6: { value: RGB };
  uColor7: { value: RGB };
  uColorCount: { value: number };
  uBgColor: { value: RGB };
  uMouseColor: { value: RGB };
  uSpeed: { value: number };
  uStreakCount: { value: number };
  uStreakWidth: { value: number };
  uStreakLength: { value: number };
  uGlow: { value: number };
  uDensity: { value: number };
  uTwinkle: { value: number };
  uZoom: { value: number };
  uBgGlow: { value: number };
  uOpacity: { value: number };
  uMouseEnabled: { value: number };
  uMouseStrength: { value: number };
  uMouseRadius: { value: number };
}

const rendererRef = ref<Renderer | null>(null);
const programRef = ref<Program | null>(null);
const meshRef = ref<Mesh | null>(null);
const geometryRef = ref<Triangle | null>(null);
const uniformsRef = ref<Uniforms | null>(null);
const cleanupRef = ref<(() => void) | null>(null);
const mouseTarget: [number, number] = [0, 0];
let lastTime = 0;

const themeColors = (container: HTMLElement) => [
  readCssColor(container, '--dashboard-home-primary', '#90abc8'),
  readCssColor(container, '--dashboard-home-accent', '#9bb5d0'),
  readCssColor(container, '--kg-graph-edge-stroke', '#7b8493'),
];

const syncThemeUniforms = () => {
  const container = containerRef.value;
  const uniforms = uniformsRef.value;
  if (!container || !uniforms) return;
  const { arr, count, avg } = prepColors(themeColors(container));
  uniforms.uColor0.value = arr[0]!;
  uniforms.uColor1.value = arr[1]!;
  uniforms.uColor2.value = arr[2]!;
  uniforms.uColor3.value = arr[3]!;
  uniforms.uColor4.value = arr[4]!;
  uniforms.uColor5.value = arr[5]!;
  uniforms.uColor6.value = arr[6]!;
  uniforms.uColor7.value = arr[7]!;
  uniforms.uColorCount.value = count;
  uniforms.uMouseColor.value = avg;
  uniforms.uBgColor.value = cssColorToRgb(readCssColor(container, '--dashboard-home-surface', '#f6f2eb'));
  if (rendererRef.value && meshRef.value) rendererRef.value.render({ scene: meshRef.value });
};

const renderFrame = (timestamp: number) => {
  const uniforms = uniformsRef.value;
  const renderer = rendererRef.value;
  const mesh = meshRef.value;
  if (!uniforms || !renderer || !mesh || props.paused) return;
  uniforms.iTime.value = timestamp * 0.001;
  if (props.mouseDampening > 0) {
    if (!lastTime) lastTime = timestamp;
    const delta = (timestamp - lastTime) / 1000;
    lastTime = timestamp;
    const factor = Math.min(1, 1 - Math.exp(-delta / Math.max(1e-4, props.mouseDampening)));
    uniforms.iMouse.value[0] += (mouseTarget[0] - uniforms.iMouse.value[0]) * factor;
    uniforms.iMouse.value[1] += (mouseTarget[1] - uniforms.iMouse.value[1]) * factor;
  }
  renderer.render({ scene: mesh });
};

useAmbientCanvas(containerRef, renderFrame, computed(() => !props.paused), 30);
useThemeClassChange(syncThemeUniforms);

const setupWebGL = async (): Promise<void> => {
  if (!containerRef.value) return;
  await nextTick();
  if (!containerRef.value) return;

  const container = containerRef.value;

  const renderer = new Renderer({
    dpr: Math.min(props.dpr ?? (typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1), 1.15),
    alpha: true,
    antialias: false
  });
  rendererRef.value = renderer;
  const gl = renderer.gl;
  const canvas = gl.canvas as HTMLCanvasElement;
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  container.appendChild(canvas);

  const { arr, count, avg } = prepColors(themeColors(container));

  const uniforms: Uniforms = {
    iResolution: { value: [gl.drawingBufferWidth, gl.drawingBufferHeight, 1] },
    iMouse: { value: [0, 0] },
    iTime: { value: 0 },
    uColor0: { value: arr[0]! },
    uColor1: { value: arr[1]! },
    uColor2: { value: arr[2]! },
    uColor3: { value: arr[3]! },
    uColor4: { value: arr[4]! },
    uColor5: { value: arr[5]! },
    uColor6: { value: arr[6]! },
    uColor7: { value: arr[7]! },
    uColorCount: { value: count },
    uBgColor: { value: cssColorToRgb(readCssColor(container, '--dashboard-home-surface', '#f6f2eb')) },
    uMouseColor: { value: avg },
    uSpeed: { value: props.speed },
    uStreakCount: { value: Math.max(1, Math.min(16, Math.round(props.streakCount))) },
    uStreakWidth: { value: props.streakWidth },
    uStreakLength: { value: props.streakLength },
    uGlow: { value: props.glow },
    uDensity: { value: props.density },
    uTwinkle: { value: props.twinkle },
    uZoom: { value: props.zoom },
    uBgGlow: { value: props.backgroundGlow },
    uOpacity: { value: props.opacity },
    uMouseEnabled: { value: props.mouseInteraction ? 1 : 0 },
    uMouseStrength: { value: props.mouseStrength },
    uMouseRadius: { value: props.mouseRadius }
  };
  uniformsRef.value = uniforms;

  const program = new Program(gl, { vertex, fragment, uniforms });
  programRef.value = program;

  const geometry = new Triangle(gl);
  geometryRef.value = geometry;
  const mesh = new Mesh(gl, { geometry, program });
  meshRef.value = mesh;

  const resize = (): void => {
    const rect = container.getBoundingClientRect();
    renderer.setSize(rect.width, rect.height);
    uniforms.iResolution.value = [gl.drawingBufferWidth, gl.drawingBufferHeight, 1];
  };

  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  const onPointerMove = (e: PointerEvent): void => {
    const rect = canvas.getBoundingClientRect();
    const sc = renderer.dpr || 1;
    const x = (e.clientX - rect.left) * sc;
    const y = (rect.height - (e.clientY - rect.top)) * sc;
    mouseTarget[0] = x;
    mouseTarget[1] = y;
    if (props.mouseDampening <= 0) {
      uniforms.iMouse.value = [x, y];
    }
  };
  if (props.mouseInteraction) {
    canvas.addEventListener('pointermove', onPointerMove);
  }

  renderer.render({ scene: mesh });

  cleanupRef.value = (): void => {
    canvas.removeEventListener('pointermove', onPointerMove);
    ro.disconnect();
    if (canvas.parentElement === container) {
      container.removeChild(canvas);
    }
    const callIfFn = (obj: unknown, key: string): void => {
      const fn = obj && (obj as Record<string, unknown>)[key];
      if (typeof fn === 'function') {
        (fn as () => void).call(obj);
      }
    };
    callIfFn(programRef.value, 'remove');
    callIfFn(geometryRef.value, 'remove');
    callIfFn(meshRef.value, 'remove');
    callIfFn(rendererRef.value, 'destroy');
    programRef.value = null;
    geometryRef.value = null;
    meshRef.value = null;
    rendererRef.value = null;
    uniformsRef.value = null;
    lastTime = 0;
  };
};

const teardown = (): void => {
  if (cleanupRef.value) {
    cleanupRef.value();
    cleanupRef.value = null;
  }
};

onMounted(() => {
  setupWebGL();
});

onUnmounted(() => {
  teardown();
});

watch(
  [() => props.dpr, () => props.mouseInteraction, () => props.mouseDampening],
  () => {
    teardown();
    setupWebGL();
  },
  { deep: true }
);

watch(
  [
    () => props.speed,
    () => props.streakCount,
    () => props.streakWidth,
    () => props.streakLength,
    () => props.glow,
    () => props.density,
    () => props.twinkle,
    () => props.zoom,
    () => props.backgroundGlow,
    () => props.opacity,
    () => props.mouseStrength,
    () => props.mouseRadius
  ],
  () => {
    const u = uniformsRef.value;
    if (!u) return;
    u.uSpeed.value = props.speed;
    u.uStreakCount.value = Math.max(1, Math.min(16, Math.round(props.streakCount)));
    u.uStreakWidth.value = props.streakWidth;
    u.uStreakLength.value = props.streakLength;
    u.uGlow.value = props.glow;
    u.uDensity.value = props.density;
    u.uTwinkle.value = props.twinkle;
    u.uZoom.value = props.zoom;
    u.uBgGlow.value = props.backgroundGlow;
    u.uOpacity.value = props.opacity;
    u.uMouseStrength.value = props.mouseStrength;
    u.uMouseRadius.value = props.mouseRadius;
  }
);
</script>
