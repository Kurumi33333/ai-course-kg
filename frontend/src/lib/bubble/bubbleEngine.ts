import * as THREE from 'three'
import { createBubbleMaterial, type BubbleShaderUniforms } from './bubbleShader'

export interface BubbleEngineOptions {
  stiffness?: number
  damping?: number
  maxPull?: number
  attractionStrength?: number
  noiseIntensity?: number
  noiseSpeed?: number
  elasticity?: number
  visualScale?: number
  theme?: 'light' | 'dark'
}

/**
 * Creates a high-fidelity procedural 4-point star sparkle texture (✦).
 */
export function createStarSparkleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  let ctx: CanvasRenderingContext2D | null = null
  try {
    ctx = canvas.getContext('2d')
  } catch {
    ctx = null
  }
  if (!ctx) {
    return new THREE.CanvasTexture(canvas)
  }

  const cx = 128
  const cy = 128

  ctx.clearRect(0, 0, 256, 256)

  // 1. Soft atmospheric halo
  const haloGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 115)
  haloGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)')
  haloGrad.addColorStop(0.15, 'rgba(224, 231, 255, 0.8)')
  haloGrad.addColorStop(0.4, 'rgba(165, 180, 252, 0.35)')
  haloGrad.addColorStop(0.7, 'rgba(129, 140, 248, 0.08)')
  haloGrad.addColorStop(1, 'rgba(99, 102, 241, 0.0)')

  ctx.fillStyle = haloGrad
  ctx.beginPath()
  ctx.arc(cx, cy, 115, 0, Math.PI * 2)
  ctx.fill()

  // 2. Diamond tapered ray renderer
  const drawTaperedRay = (angle: number, length: number, halfWidth: number) => {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(angle)
    ctx.beginPath()
    ctx.moveTo(0, -length)
    ctx.quadraticCurveTo(0, -halfWidth, halfWidth, 0)
    ctx.quadraticCurveTo(0, halfWidth, 0, length)
    ctx.quadraticCurveTo(0, halfWidth, -halfWidth, 0)
    ctx.quadraticCurveTo(0, -halfWidth, 0, -length)
    ctx.closePath()

    const rayGrad = ctx.createLinearGradient(0, -length, 0, length)
    rayGrad.addColorStop(0, 'rgba(255, 255, 255, 0.0)')
    rayGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.85)')
    rayGrad.addColorStop(0.5, 'rgba(255, 255, 255, 1.0)')
    rayGrad.addColorStop(0.65, 'rgba(255, 255, 255, 0.85)')
    rayGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)')

    ctx.fillStyle = rayGrad
    ctx.fill()
    ctx.restore()
  }

  // Draw main 4-point cross rays
  drawTaperedRay(0, 122, 14)
  drawTaperedRay(Math.PI / 2, 122, 14)

  // Draw secondary diagonal glints
  drawTaperedRay(Math.PI / 4, 48, 6)
  drawTaperedRay(-Math.PI / 4, 48, 6)

  // 3. Crisp central core pinpoint
  const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 20)
  coreGrad.addColorStop(0, 'rgba(255, 255, 255, 1.0)')
  coreGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.95)')
  coreGrad.addColorStop(0.8, 'rgba(224, 231, 255, 0.4)')
  coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)')

  ctx.fillStyle = coreGrad
  ctx.beginPath()
  ctx.arc(cx, cy, 20, 0, Math.PI * 2)
  ctx.fill()

  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  return texture
}

/**
 * Creates a soft additive aura for the bubble volume. It is deliberately
 * broader and quieter than the surface rim so the glow reads as light inside
 * the glass instead of a second hard outline.
 */
export function createBubbleGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) return new THREE.CanvasTexture(canvas)

  const glow = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  glow.addColorStop(0, 'rgba(232, 242, 255, 0.56)')
  glow.addColorStop(0.18, 'rgba(178, 210, 255, 0.42)')
  glow.addColorStop(0.40, 'rgba(158, 128, 255, 0.30)')
  glow.addColorStop(0.62, 'rgba(128, 188, 255, 0.18)')
  glow.addColorStop(0.82, 'rgba(170, 140, 255, 0.08)')
  glow.addColorStop(1, 'rgba(117, 203, 255, 0)')

  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 256, 256)

  const highlight = ctx.createRadialGradient(93, 79, 0, 93, 79, 72)
  highlight.addColorStop(0, 'rgba(255, 255, 255, 0.36)')
  highlight.addColorStop(0.30, 'rgba(210, 230, 255, 0.18)')
  highlight.addColorStop(0.65, 'rgba(180, 160, 255, 0.06)')
  highlight.addColorStop(1, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = highlight
  ctx.fillRect(0, 0, 256, 256)

  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  return texture
}

/**
 * Creates a tapered horizontal streak texture for the layered orbital motes.
 * The transparent tail keeps the particles elongated without introducing
 * rectangular sprite edges.
 */
export function createParticleStreakTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (!ctx) return new THREE.CanvasTexture(canvas)

  const streak = ctx.createLinearGradient(0, 0, 512, 0)
  streak.addColorStop(0, 'rgba(255, 255, 255, 0)')
  streak.addColorStop(0.18, 'rgba(190, 235, 255, 0.16)')
  streak.addColorStop(0.42, 'rgba(209, 222, 255, 0.78)')
  streak.addColorStop(0.50, 'rgba(255, 255, 255, 1.0)')
  streak.addColorStop(0.62, 'rgba(190, 220, 255, 0.62)')
  streak.addColorStop(0.84, 'rgba(186, 164, 255, 0.18)')
  streak.addColorStop(1, 'rgba(255, 255, 255, 0)')

  ctx.save()
  ctx.beginPath()
  ctx.moveTo(0, 64)
  ctx.quadraticCurveTo(128, 30, 256, 48)
  ctx.quadraticCurveTo(384, 30, 512, 64)
  ctx.quadraticCurveTo(384, 98, 256, 80)
  ctx.quadraticCurveTo(128, 98, 0, 64)
  ctx.closePath()
  ctx.fillStyle = streak
  ctx.fill()
  ctx.restore()

  const core = ctx.createLinearGradient(0, 0, 512, 0)
  core.addColorStop(0, 'rgba(255, 255, 255, 0)')
  core.addColorStop(0.36, 'rgba(220, 241, 255, 0.18)')
  core.addColorStop(0.50, 'rgba(255, 255, 255, 0.72)')
  core.addColorStop(0.64, 'rgba(217, 222, 255, 0.14)')
  core.addColorStop(1, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = core
  ctx.fillRect(0, 59, 512, 10)

  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  return texture
}

/**
 * Creates a compact luminous mote texture for the denser inner particle
 * field. It is intentionally softer than the star texture so more particles
 * can be present without turning the bubble into a constellation of crosses.
 */
export function createParticleSparkTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (!ctx) return new THREE.CanvasTexture(canvas)

  const spark = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  spark.addColorStop(0, 'rgba(255, 255, 255, 1.0)')
  spark.addColorStop(0.10, 'rgba(230, 250, 255, 0.92)')
  spark.addColorStop(0.30, 'rgba(132, 222, 255, 0.48)')
  spark.addColorStop(0.62, 'rgba(160, 132, 255, 0.14)')
  spark.addColorStop(1, 'rgba(160, 132, 255, 0)')
  ctx.fillStyle = spark
  ctx.fillRect(0, 0, 128, 128)

  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  return texture
}

/**
 * Creates a cinematic lens-flare texture with a hot core and long optical
 * rays. Additive sprites using this texture supply the CG-style glints without
 * adding a post-processing pass to the dashboard.
 */
export function createLensFlareTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return new THREE.CanvasTexture(canvas)

  const horizontal = ctx.createLinearGradient(0, 0, 512, 0)
  horizontal.addColorStop(0, 'rgba(185, 224, 255, 0)')
  horizontal.addColorStop(0.28, 'rgba(105, 211, 255, 0.14)')
  horizontal.addColorStop(0.47, 'rgba(145, 229, 255, 0.70)')
  horizontal.addColorStop(0.50, 'rgba(255, 255, 255, 1.0)')
  horizontal.addColorStop(0.53, 'rgba(145, 229, 255, 0.70)')
  horizontal.addColorStop(0.72, 'rgba(164, 130, 255, 0.14)')
  horizontal.addColorStop(1, 'rgba(190, 168, 255, 0)')
  ctx.fillStyle = horizontal
  ctx.fillRect(0, 246, 512, 20)

  const vertical = ctx.createLinearGradient(0, 0, 0, 512)
  vertical.addColorStop(0, 'rgba(255, 255, 255, 0)')
  vertical.addColorStop(0.32, 'rgba(160, 219, 255, 0.10)')
  vertical.addColorStop(0.48, 'rgba(180, 228, 255, 0.68)')
  vertical.addColorStop(0.50, 'rgba(255, 255, 255, 1.0)')
  vertical.addColorStop(0.52, 'rgba(180, 228, 255, 0.68)')
  vertical.addColorStop(0.68, 'rgba(194, 156, 255, 0.10)')
  vertical.addColorStop(1, 'rgba(215, 197, 255, 0)')
  ctx.fillStyle = vertical
  ctx.fillRect(246, 0, 20, 512)

  // A pair of thin diagonal rays keeps the glint from reading as a flat
  // plus-sign while still staying sparse enough for a dashboard background.
  ctx.save()
  ctx.translate(256, 256)
  ctx.rotate(Math.PI / 4)
  const diagonal = ctx.createLinearGradient(-256, 0, 256, 0)
  diagonal.addColorStop(0, 'rgba(185, 224, 255, 0)')
  diagonal.addColorStop(0.44, 'rgba(105, 211, 255, 0.12)')
  diagonal.addColorStop(0.50, 'rgba(255, 255, 255, 0.64)')
  diagonal.addColorStop(0.56, 'rgba(165, 131, 255, 0.12)')
  diagonal.addColorStop(1, 'rgba(190, 168, 255, 0)')
  ctx.fillStyle = diagonal
  ctx.fillRect(-256, -6, 512, 12)
  ctx.restore()

  const core = ctx.createRadialGradient(256, 256, 0, 256, 256, 104)
  core.addColorStop(0, 'rgba(255, 255, 255, 1.0)')
  core.addColorStop(0.08, 'rgba(240, 250, 255, 0.92)')
  core.addColorStop(0.26, 'rgba(197, 224, 255, 0.34)')
  core.addColorStop(0.62, 'rgba(184, 164, 255, 0.08)')
  core.addColorStop(1, 'rgba(184, 164, 255, 0)')
  ctx.fillStyle = core
  ctx.fillRect(128, 128, 256, 256)

  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  return texture
}

interface ParticleStreakState {
  sprite: THREE.Sprite
  material: THREE.SpriteMaterial
  phase: number
  speed: number
  radius: number
  flatten: number
  depth: number
  baseScale: number
  baseOpacity: number
}

interface ParticleSparkState {
  sprite: THREE.Sprite
  material: THREE.SpriteMaterial
  phase: number
  speed: number
  radius: number
  flatten: number
  depth: number
  baseScale: number
  baseOpacity: number
}

interface LensFlareState {
  sprite: THREE.Sprite
  material: THREE.SpriteMaterial
  phase: number
  speed: number
  baseScale: number
  baseOpacity: number
  anchor: THREE.Vector3
}

/**
 * 3D Interactive Shader Bubble Engine.
 * Implements spring-damper physical deformation, orbital ring, and star sparkles.
 */
export class BubbleEngine {
  private container: HTMLElement | null = null
  private scene: THREE.Scene | null = null
  private camera: THREE.PerspectiveCamera | null = null
  private renderer: THREE.WebGLRenderer | null = null
  private lastTimestamp: number = 0
  private elapsedTime: number = 0
  private resizeObserver: ResizeObserver | null = null

  // Meshes & Materials
  private bubbleMesh: THREE.Mesh | null = null
  private bubbleGeometry: THREE.BufferGeometry | null = null
  private bubbleMaterial: THREE.ShaderMaterial | null = null
  private bubbleGlow: THREE.Sprite | null = null
  private bubbleGlowMaterial: THREE.SpriteMaterial | null = null
  private bubbleGlowTexture: THREE.CanvasTexture | null = null

  private orbitalGroup: THREE.Group | null = null
  private ringMesh: THREE.Mesh | null = null
  private ringGeometry: THREE.BufferGeometry | null = null
  private ringMaterial: THREE.ShaderMaterial | THREE.MeshBasicMaterial | null = null
  private particleGroup: THREE.Group | null = null
  private particleStreaks: ParticleStreakState[] = []
  private particleStreakTexture: THREE.CanvasTexture | null = null
  private particleSparkGroup: THREE.Group | null = null
  private particleSparks: ParticleSparkState[] = []
  private particleSparkTexture: THREE.CanvasTexture | null = null
  private lensFlares: LensFlareState[] = []
  private lensFlareTexture: THREE.CanvasTexture | null = null

  private primaryStar: THREE.Sprite | null = null
  private secondaryStar: THREE.Sprite | null = null
  private tertiaryStar: THREE.Sprite | null = null
  private quaternaryStar: THREE.Sprite | null = null
  private starMaterial: THREE.SpriteMaterial | null = null
  private starTexture: THREE.CanvasTexture | null = null

  // Spring-damper physics state
  public readonly pullOffset: THREE.Vector3 = new THREE.Vector3(0, 0, 0)
  public readonly pullVelocity: THREE.Vector3 = new THREE.Vector3(0, 0, 0)
  public readonly targetPull: THREE.Vector3 = new THREE.Vector3(0, 0, 0)

  // Physical simulation parameters
  public stiffness: number = 96.0
  public damping: number = 18.0
  public maxPull: number = 0.58
  public attractionStrength: number = 0.36
  public elasticity: number = 1.0
  public visualScale: number = 1.0

  // Animation & Rendering loop state
  private animationFrameId: number | null = null
  private isRunning: boolean = false
  private isDisposed: boolean = false
  private reducedMotion: boolean = false

  constructor(options?: BubbleEngineOptions) {
    if (options?.stiffness !== undefined) this.stiffness = options.stiffness
    if (options?.damping !== undefined) this.damping = options.damping
    if (options?.maxPull !== undefined) this.maxPull = options.maxPull
    if (options?.attractionStrength !== undefined) this.attractionStrength = options.attractionStrength
    if (options?.elasticity !== undefined) this.elasticity = options.elasticity
    if (options?.visualScale !== undefined) this.visualScale = options.visualScale
  }

  /**
   * Returns the container HTMLElement this engine is mounted to.
   */
  public getContainer(): HTMLElement | null {
    return this.container
  }

  /**
   * Initializes the Three.js WebGL scene, meshes, and animation loop.
   */
  public init(container: HTMLElement): void {
    if (this.isDisposed) return
    this.container = container

    const width = container.clientWidth || 400
    const height = container.clientHeight || 400

    // 1. Scene & Camera
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100)
    this.camera.position.set(0, 0, 5.0)

    // 2. WebGL Renderer with alpha transparency and DPR clamping
    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    })
    // Keep transparent WebGL output in the same color space across Chromium
    // and Edge/ANGLE instead of relying on browser-specific defaults.
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.NoToneMapping
    this.renderer.toneMappingExposure = 1
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.setSize(width, height, false)
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.domElement.style.position = 'absolute'
    this.renderer.domElement.style.top = '0'
    this.renderer.domElement.style.left = '0'
    this.renderer.domElement.style.width = '100%'
    this.renderer.domElement.style.height = '100%'
    this.renderer.domElement.style.display = 'block'
    this.renderer.domElement.style.pointerEvents = 'none'

    container.appendChild(this.renderer.domElement)

    // 3. A broad, low-opacity aura sits behind the surface volume.
    this.buildBubbleGlow()

    // 4. Bubble Mesh (Scaled to diameter ~320px in 1440x810 viewport)
    this.bubbleGeometry = new THREE.IcosahedronGeometry(1.22 * this.visualScale, 64)
    this.bubbleMaterial = createBubbleMaterial({
      u_elasticity: { value: this.elasticity },
    })
    this.bubbleMesh = new THREE.Mesh(this.bubbleGeometry, this.bubbleMaterial)
    this.bubbleMesh.position.set(0.38, 0.05, 0)
    this.scene.add(this.bubbleMesh)

    // 5. Orbital Ring, sparkles, and elongated particle group
    this.buildOrbitalSystem()

    // 6. Container Resize Observer
    // Use clientWidth/clientHeight instead of entry.contentRect so the pixel
    // buffer always matches the actual rendered size after CSS bleed expansion.
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const target = entry.target as HTMLElement
          const w = target.clientWidth
          const h = target.clientHeight
          if (w > 0 && h > 0) {
            this.resize(w, h)
          }
        }
      })
      this.resizeObserver.observe(container)
    }

    // 7. Start Render Loop
    this.resume()
  }

  /**
   * Adds the soft internal aura behind the glass surface.
   */
  private buildBubbleGlow(): void {
    if (!this.scene) return

    this.bubbleGlowTexture = createBubbleGlowTexture()
    this.bubbleGlowMaterial = new THREE.SpriteMaterial({
      map: this.bubbleGlowTexture,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    })
    this.bubbleGlow = new THREE.Sprite(this.bubbleGlowMaterial)
    this.bubbleGlow.position.set(0.38, 0.05, -0.16)
    this.bubbleGlow.scale.setScalar(4.35 * this.visualScale)
    this.bubbleGlow.renderOrder = -1
    this.scene.add(this.bubbleGlow)
  }

  /**
   * Constructs the glowing tilted orbital ring and 4-point star sparkles.
   */
  private buildOrbitalSystem(): void {
    if (!this.scene) return

    this.orbitalGroup = new THREE.Group()
    this.orbitalGroup.position.set(0.72, 0, 0)

    // 1. Orbital Ring Geometry & Material
    // Razor-thin ethereal glowing filament tightly embracing the scaled sphere
    this.ringGeometry = new THREE.TorusGeometry(1.62 * this.visualScale, 0.006, 16, 180)

    // Ethereal glowing ring shader with luminous fade
    this.ringMaterial = new THREE.ShaderMaterial({
      uniforms: {
        u_ringColor: { value: new THREE.Color('#BBDFFF') },
        u_glowColor: { value: new THREE.Color('#FFFFFF') },
        u_opacity: { value: 0.84 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying float vViewZ;
        void main() {
          vUv = uv;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vViewZ = mvPosition.z;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 u_ringColor;
        uniform vec3 u_glowColor;
        uniform float u_opacity;
        varying vec2 vUv;
        varying float vViewZ;
        void main() {
          // The rear half recedes softly while the front arc carries the
          // reference's single crisp white/cyan highlight.
          float front = smoothstep(-5.2, -3.6, vViewZ);
          float sheen = pow(max(sin(vUv.x * 3.14159265), 0.0), 0.72);
          vec3 col = mix(u_ringColor, u_glowColor, sheen * 0.75);
          float alpha = u_opacity * (0.20 + 0.80 * front) * (0.46 + 0.54 * sheen);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
    })

    this.ringMesh = new THREE.Mesh(this.ringGeometry, this.ringMaterial)
    // Tilted diagonal orbit matching reference design (~25-30 deg diagonal slope)
    // Positive Z rotation makes the visible orbital axis rise gently to the
    // right, matching the reference's diagonal ellipse.
    this.ringMesh.rotation.set(1.18, -0.32, 0.26)
    this.orbitalGroup.add(this.ringMesh)

    // 2. Star Sparkles (✦)
    this.starTexture = createStarSparkleTexture()
    this.starMaterial = new THREE.SpriteMaterial({
      map: this.starTexture,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    })

    // Primary prominent star located along the ring trajectory
    this.primaryStar = new THREE.Sprite(this.starMaterial)
    this.primaryStar.position.set(1.26, -0.14, 0.52)
    this.primaryStar.scale.set(0.30, 0.30, 1.0)
    this.orbitalGroup.add(this.primaryStar)

    // Secondary smaller twinkling star
    const secMat = this.starMaterial.clone()
    this.secondaryStar = new THREE.Sprite(secMat)
    this.secondaryStar.position.set(1.42, 0.32, 0.24)
    this.secondaryStar.scale.set(0.18, 0.18, 1.0)
    this.orbitalGroup.add(this.secondaryStar)

    // Two quieter glints keep the material alive across the full silhouette
    // without competing with the main highlight.
    const tertiaryMat = this.starMaterial.clone()
    this.tertiaryStar = new THREE.Sprite(tertiaryMat)
    this.tertiaryStar.position.set(-0.88, 0.50, 0.18)
    this.tertiaryStar.scale.set(0.12, 0.12, 1.0)
    this.orbitalGroup.add(this.tertiaryStar)

    const quaternaryMat = this.starMaterial.clone()
    this.quaternaryStar = new THREE.Sprite(quaternaryMat)
    this.quaternaryStar.position.set(-1.12, -0.34, 0.10)
    this.quaternaryStar.scale.set(0.085, 0.085, 1.0)
    this.orbitalGroup.add(this.quaternaryStar)

    this.buildLensFlares()
    this.buildParticleStreaks()
    this.buildParticleSparks()

    this.scene.add(this.orbitalGroup)
  }

  /**
   * Adds two hero glints with long optical rays. They remain sparse and
   * anchored to the bubble so the effect reads as a polished lens response.
   */
  private buildLensFlares(): void {
    if (!this.orbitalGroup) return

    this.lensFlareTexture = createLensFlareTexture()
    const specs = [
      // Sit directly on the existing hero glint so the flare has a reliable
      // high-contrast focal point instead of disappearing into the white page.
      { anchor: new THREE.Vector3(1.26, -0.14, 0.52), phase: 0.4, speed: 0.18, scale: 1.06, opacity: 0.98, color: '#8BDEFF' },
      { anchor: new THREE.Vector3(1.42, 0.32, 0.24), phase: 2.2, speed: -0.14, scale: 0.66, opacity: 0.86, color: '#B59CFF' },
    ]

    for (const spec of specs) {
      const material = new THREE.SpriteMaterial({
        map: this.lensFlareTexture,
        color: new THREE.Color(spec.color),
        transparent: true,
        opacity: spec.opacity,
        // Keep the cyan/lavender body visible on the white dashboard. Pure
        // additive blending would clip these colored rays to white before
        // they can read as a cinematic flare.
        blending: THREE.NormalBlending,
        depthWrite: false,
        depthTest: false,
      })
      const sprite = new THREE.Sprite(material)
      sprite.position.copy(spec.anchor)
      sprite.scale.setScalar(spec.scale)
      sprite.renderOrder = 4
      this.orbitalGroup.add(sprite)
      this.lensFlares.push({
        sprite,
        material,
        phase: spec.phase,
        speed: spec.speed,
        baseScale: spec.scale,
        baseOpacity: spec.opacity,
        anchor: spec.anchor,
      })
    }
  }

  /**
   * Builds a layered set of tapered motes moving on a tilted orbital field.
   * Long tails, mid-length streaks, and small sparks share one orbit so the
   * effect feels like a coherent energy field instead of a noisy particle
   * cloud.
   */
  private buildParticleStreaks(): void {
    if (!this.orbitalGroup) return

    this.particleStreakTexture = createParticleStreakTexture()
    this.particleGroup = new THREE.Group()
    this.particleGroup.rotation.set(1.18, -0.32, 0.26)
    this.particleGroup.renderOrder = 2
    this.orbitalGroup.add(this.particleGroup)

    const specs = [
      { phase: 0.12, speed: 0.34, radius: 1.42, flatten: 0.56, depth: 0.06, scale: 0.30, opacity: 0.40, color: '#D8F4FF' },
      { phase: 0.74, speed: -0.22, radius: 1.57, flatten: 0.48, depth: 0.10, scale: 0.26, opacity: 0.32, color: '#E4D8FF' },
      { phase: 1.46, speed: 0.27, radius: 1.30, flatten: 0.64, depth: -0.08, scale: 0.22, opacity: 0.30, color: '#BDEBFF' },
      { phase: 2.18, speed: -0.18, radius: 1.68, flatten: 0.42, depth: 0.04, scale: 0.29, opacity: 0.30, color: '#D8D1FF' },
      { phase: 2.92, speed: 0.24, radius: 1.48, flatten: 0.58, depth: -0.12, scale: 0.20, opacity: 0.28, color: '#C4EFFF' },
      { phase: 3.68, speed: -0.30, radius: 1.38, flatten: 0.50, depth: 0.08, scale: 0.25, opacity: 0.32, color: '#E5DCFF' },
      { phase: 4.36, speed: 0.20, radius: 1.62, flatten: 0.46, depth: -0.04, scale: 0.20, opacity: 0.26, color: '#BEE8FF' },
      { phase: 5.10, speed: -0.25, radius: 1.34, flatten: 0.60, depth: 0.12, scale: 0.27, opacity: 0.34, color: '#D6CBFF' },
      { phase: 0.38, speed: -0.16, radius: 1.52, flatten: 0.52, depth: -0.06, scale: 0.16, opacity: 0.20, color: '#A8E7FF' },
      { phase: 0.92, speed: 0.29, radius: 1.74, flatten: 0.36, depth: 0.02, scale: 0.18, opacity: 0.22, color: '#C6B5FF' },
      { phase: 1.08, speed: -0.26, radius: 1.22, flatten: 0.68, depth: 0.10, scale: 0.14, opacity: 0.20, color: '#D6F5FF' },
      { phase: 1.82, speed: 0.16, radius: 1.58, flatten: 0.54, depth: -0.10, scale: 0.17, opacity: 0.18, color: '#E0D0FF' },
      { phase: 2.54, speed: -0.32, radius: 1.42, flatten: 0.44, depth: 0.06, scale: 0.15, opacity: 0.19, color: '#B9DFFF' },
      { phase: 3.28, speed: 0.21, radius: 1.75, flatten: 0.38, depth: -0.08, scale: 0.19, opacity: 0.22, color: '#D2C5FF' },
      { phase: 4.02, speed: -0.19, radius: 1.24, flatten: 0.62, depth: 0.12, scale: 0.13, opacity: 0.18, color: '#BCEBFF' },
      { phase: 4.72, speed: 0.28, radius: 1.54, flatten: 0.46, depth: -0.04, scale: 0.16, opacity: 0.20, color: '#E6DBFF' },
      { phase: 5.42, speed: -0.24, radius: 1.70, flatten: 0.50, depth: 0.08, scale: 0.15, opacity: 0.18, color: '#BCE4FF' },
      { phase: 5.82, speed: 0.18, radius: 1.34, flatten: 0.58, depth: -0.12, scale: 0.12, opacity: 0.16, color: '#C9C0FF' },
    ]

    for (const spec of specs) {
      const material = new THREE.SpriteMaterial({
        map: this.particleStreakTexture,
        color: new THREE.Color(spec.color),
        transparent: true,
        opacity: spec.opacity,
        // Normal blending preserves the cyan/lavender tint on the white page;
        // additive blending would clip most of these colored motes to white.
        blending: THREE.NormalBlending,
        depthWrite: false,
        depthTest: false,
      })
      const sprite = new THREE.Sprite(material)
      sprite.scale.set(spec.scale * 2.0, spec.scale * 0.22, 1.0)
      sprite.renderOrder = 3
      this.particleGroup.add(sprite)
      this.particleStreaks.push({
        sprite,
        material,
        phase: spec.phase,
        speed: spec.speed,
        radius: spec.radius,
        flatten: spec.flatten,
        depth: spec.depth,
        baseScale: spec.scale,
        baseOpacity: spec.opacity,
      })
    }
  }

  /**
   * Adds a soft inner mote layer. These sparks orbit closer to the sphere than
   * the stretched streaks, making the increased particle count read as depth
   * and atmosphere rather than as a flat ring of repeated lines.
   */
  private buildParticleSparks(): void {
    if (!this.orbitalGroup) return

    this.particleSparkTexture = createParticleSparkTexture()
    this.particleSparkGroup = new THREE.Group()
    this.particleSparkGroup.rotation.set(1.18, -0.32, 0.26)
    this.particleSparkGroup.renderOrder = 3
    this.orbitalGroup.add(this.particleSparkGroup)

    const specs = [
      { phase: 0.18, speed: 0.24, radius: 1.06, flatten: 0.70, depth: 0.02, scale: 0.060, opacity: 0.46, color: '#A9ECFF' },
      { phase: 0.54, speed: -0.18, radius: 1.22, flatten: 0.54, depth: -0.04, scale: 0.048, opacity: 0.38, color: '#C6B5FF' },
      { phase: 0.98, speed: 0.30, radius: 1.38, flatten: 0.46, depth: 0.08, scale: 0.052, opacity: 0.42, color: '#D6F7FF' },
      { phase: 1.36, speed: -0.26, radius: 1.12, flatten: 0.62, depth: -0.08, scale: 0.040, opacity: 0.34, color: '#B9D9FF' },
      { phase: 1.78, speed: 0.20, radius: 1.48, flatten: 0.42, depth: 0.04, scale: 0.056, opacity: 0.40, color: '#D6C7FF' },
      { phase: 2.16, speed: -0.22, radius: 1.26, flatten: 0.58, depth: 0.10, scale: 0.044, opacity: 0.34, color: '#A7E6FF' },
      { phase: 2.58, speed: 0.28, radius: 1.58, flatten: 0.38, depth: -0.02, scale: 0.050, opacity: 0.37, color: '#E5D9FF' },
      { phase: 2.94, speed: -0.16, radius: 1.08, flatten: 0.68, depth: 0.06, scale: 0.038, opacity: 0.32, color: '#BCEEFF' },
      { phase: 3.34, speed: 0.22, radius: 1.34, flatten: 0.50, depth: -0.10, scale: 0.062, opacity: 0.44, color: '#B8C8FF' },
      { phase: 3.76, speed: -0.30, radius: 1.52, flatten: 0.44, depth: 0.02, scale: 0.046, opacity: 0.36, color: '#D9F6FF' },
      { phase: 4.12, speed: 0.18, radius: 1.18, flatten: 0.64, depth: -0.06, scale: 0.054, opacity: 0.40, color: '#C4B2FF' },
      { phase: 4.54, speed: -0.24, radius: 1.42, flatten: 0.48, depth: 0.08, scale: 0.042, opacity: 0.33, color: '#A4E4FF' },
      { phase: 4.92, speed: 0.26, radius: 1.62, flatten: 0.36, depth: -0.04, scale: 0.058, opacity: 0.42, color: '#E1D5FF' },
      { phase: 5.28, speed: -0.20, radius: 1.28, flatten: 0.56, depth: 0.12, scale: 0.040, opacity: 0.32, color: '#BCEBFF' },
      { phase: 5.64, speed: 0.16, radius: 1.10, flatten: 0.66, depth: -0.08, scale: 0.050, opacity: 0.38, color: '#C3B4FF' },
      { phase: 5.94, speed: -0.28, radius: 1.50, flatten: 0.40, depth: 0.06, scale: 0.044, opacity: 0.34, color: '#D7F4FF' },
    ]

    for (const spec of specs) {
      const sparkScale = spec.scale * 1.45
      const sparkOpacity = Math.min(0.82, spec.opacity * 1.35)
      const material = new THREE.SpriteMaterial({
        map: this.particleSparkTexture,
        color: new THREE.Color(spec.color),
        transparent: true,
        opacity: sparkOpacity,
        blending: THREE.NormalBlending,
        depthWrite: false,
        depthTest: false,
      })
      const sprite = new THREE.Sprite(material)
      sprite.scale.setScalar(sparkScale)
      sprite.renderOrder = 4
      this.particleSparkGroup.add(sprite)
      this.particleSparks.push({
        sprite,
        material,
        phase: spec.phase,
        speed: spec.speed,
        radius: spec.radius,
        flatten: spec.flatten,
        depth: spec.depth,
        baseScale: sparkScale,
        baseOpacity: sparkOpacity,
      })
    }
  }

  /**
   * Updates the global pointer attractor in Normalized Device Coordinates
   * (-1 to 1). The input is intentionally softened before it reaches the
   * spring: the bubble follows the screen position with a small dead zone and
   * never turns a quick pointer sweep into a sharp local deformation.
   */
  public updatePointer(ndcX: number, ndcY: number, isHovering: boolean): void {
    if (this.isDisposed || this.reducedMotion) {
      this.targetPull.set(0, 0, 0)
      return
    }

    if (isHovering) {
      const easeAttractor = (value: number): number => {
        const clamped = Math.max(-1, Math.min(1, value))
        const magnitude = Math.abs(clamped)
        const deadZone = 0.06
        if (magnitude <= deadZone) return 0

        const normalized = (magnitude - deadZone) / (1 - deadZone)
        const eased = normalized * normalized * (3 - 2 * normalized)
        return Math.sign(clamped) * eased
      }

      // Keep the visual response deliberately small; the mesh's own idle
      // motion remains the dominant motion when the pointer is stationary.
      const targetX = Math.max(
        -this.maxPull,
        Math.min(this.maxPull, easeAttractor(ndcX) * this.maxPull * this.attractionStrength),
      )
      const targetY = Math.max(
        -this.maxPull,
        Math.min(this.maxPull, easeAttractor(ndcY) * this.maxPull * this.attractionStrength),
      )
      const pullMagnitude = Math.hypot(targetX, targetY)
      const targetZ = -pullMagnitude * 0.22

      this.targetPull.set(targetX, targetY, targetZ)
    } else {
      // Return to resting spherical state
      this.targetPull.set(0, 0, 0)
    }
  }

  /**
   * Resizes viewport, aspect ratio, and projection matrix.
   * The canvas CSS size is managed by stylesheets (width/height: 100%),
   * so only the pixel buffer and projection matrix are updated here.
   */
  public resize(width: number, height: number): void {
    if (!this.renderer || !this.camera || width <= 0 || height <= 0) return

    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    // false = don't set inline canvas.style.width/height, which would conflict
    // with the CSS "width: 100% !important" rules on the canvas element.
    this.renderer.setSize(width, height, false)
  }

  /**
   * Toggles reduced-motion accessibility mode.
   */
  public setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled
    if (enabled) {
      this.targetPull.set(0, 0, 0)
      this.pullOffset.set(0, 0, 0)
      this.pullVelocity.set(0, 0, 0)
      if (this.bubbleMaterial) {
        this.bubbleMaterial.uniforms.u_elasticity.value = 0.0
        this.bubbleMaterial.uniforms.u_noiseSpeed.value = 0.15
      }
    } else if (this.bubbleMaterial) {
      this.bubbleMaterial.uniforms.u_elasticity.value = this.elasticity
      this.bubbleMaterial.uniforms.u_noiseSpeed.value = 0.5
    }
  }

  /**
   * Sets theme (light / dark). Adjusts colors if necessary.
   */
  public setTheme(theme: 'light' | 'dark'): void {
    if (!this.bubbleMaterial) return
    const uniforms = this.bubbleMaterial.uniforms as BubbleShaderUniforms
    if (theme === 'dark') {
      uniforms.u_opacity.value = 0.94
      uniforms.u_colorPeach.value.set('#FBA24C')
      uniforms.u_colorWarm.value.set('#FDC78E')
    } else {
      uniforms.u_opacity.value = 0.92
      uniforms.u_colorPeach.value.set('#FDBA74')
      uniforms.u_colorWarm.value.set('#FED7AA')
    }
  }

  /**
   * Pauses the animation loop (e.g. when off-screen).
   */
  public pause(): void {
    if (!this.isRunning) return
    this.isRunning = false
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId)
      this.animationFrameId = null
    }
    this.lastTimestamp = 0
  }

  /**
   * Resumes the animation loop (e.g. when entering viewport).
   */
  public resume(): void {
    if (this.isRunning || this.isDisposed) return
    this.isRunning = true
    this.lastTimestamp = typeof performance !== 'undefined' ? performance.now() : Date.now()

    const loop = () => {
      if (!this.isRunning) return
      this.tick()
      this.animationFrameId = requestAnimationFrame(loop)
    }

    this.animationFrameId = requestAnimationFrame(loop)
  }

  /**
   * Per-frame physics update and render step.
   */
  private tick(): void {
    if (!this.renderer || !this.scene || !this.camera) return

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const dt = this.lastTimestamp > 0 ? Math.min((now - this.lastTimestamp) / 1000, 0.04) : 0.016
    this.lastTimestamp = now
    this.elapsedTime += dt
    const elapsedTime = this.elapsedTime

    // 1. Spring-Damper Physics Integration
    // force = (target - offset) * stiffness - velocity * damping
    const forceX = (this.targetPull.x - this.pullOffset.x) * this.stiffness - this.pullVelocity.x * this.damping
    const forceY = (this.targetPull.y - this.pullOffset.y) * this.stiffness - this.pullVelocity.y * this.damping
    const forceZ = (this.targetPull.z - this.pullOffset.z) * this.stiffness - this.pullVelocity.z * this.damping

    this.pullVelocity.x += forceX * dt
    this.pullVelocity.y += forceY * dt
    this.pullVelocity.z += forceZ * dt

    this.pullOffset.x += this.pullVelocity.x * dt
    this.pullOffset.y += this.pullVelocity.y * dt
    this.pullOffset.z += this.pullVelocity.z * dt

    // 2. Uniform Updates for Bubble Shader
    if (this.bubbleMaterial) {
      const uniforms = this.bubbleMaterial.uniforms as BubbleShaderUniforms
      uniforms.u_time.value = elapsedTime
      uniforms.u_pull.value.copy(this.pullOffset)
    }

    // 3. Global idle drift. The bubble, orbit and stars share this low-amplitude
    // movement so the object feels alive even while the pointer is still.
    const idleMotion = this.reducedMotion ? 0 : 1
    const idleX = (Math.sin(elapsedTime * 0.42) * 0.028 + Math.sin(elapsedTime * 0.19 + 1.1) * 0.010) * idleMotion
    const idleY = (Math.cos(elapsedTime * 0.34) * 0.023 + Math.sin(elapsedTime * 0.16 + 0.6) * 0.008) * idleMotion
    const idleZ = Math.sin(elapsedTime * 0.27 + 0.4) * 0.010 * idleMotion
    const idleScale = 1.0 + Math.sin(elapsedTime * 0.52) * 0.008 * idleMotion

    if (this.bubbleMesh) {
      this.bubbleMesh.position.set(
        0.38 + idleX + this.pullOffset.x * 0.12,
        0.05 + idleY + this.pullOffset.y * 0.12,
        idleZ + this.pullOffset.z * 0.08,
      )
      this.bubbleMesh.rotation.z = Math.sin(elapsedTime * 0.31) * 0.008 * idleMotion + this.pullOffset.x * 0.018
      this.bubbleMesh.rotation.x = Math.cos(elapsedTime * 0.27) * 0.006 * idleMotion + this.pullOffset.y * 0.014
      this.bubbleMesh.scale.setScalar(idleScale)
    }

    if (this.bubbleGlow && this.bubbleGlowMaterial) {
      this.bubbleGlow.position.set(
        0.38 + idleX + this.pullOffset.x * 0.10,
        0.05 + idleY + this.pullOffset.y * 0.10,
        -0.16 + idleZ + this.pullOffset.z * 0.06,
      )
      const glowPulse = 1.0 + Math.sin(elapsedTime * 0.46) * 0.050 * idleMotion
      this.bubbleGlow.scale.setScalar(4.65 * this.visualScale * glowPulse)
      this.bubbleGlowMaterial.opacity = 0.50 + Math.sin(elapsedTime * 0.62) * 0.065 * idleMotion
    }

    // 4. Orbital Ring & Star Particle Physical Coupling
    if (this.orbitalGroup && this.ringMesh) {
      // Ring follows both the shared idle drift and the softened attractor.
      this.ringMesh.position.x = this.pullOffset.x * 0.28
      this.ringMesh.position.y = this.pullOffset.y * 0.28
      this.ringMesh.rotation.z = 0.26 + this.pullOffset.x * 0.18
      this.ringMesh.rotation.x = 1.18 - this.pullOffset.y * 0.18

      // Gentle floating breathing wave for the orbit.
      this.orbitalGroup.position.x = 0.72 + idleX + this.pullOffset.x * 0.08
      this.orbitalGroup.position.y = idleY + Math.sin(elapsedTime * 0.9) * 0.04 * idleMotion + this.pullOffset.y * 0.08
      this.orbitalGroup.position.z = idleZ + this.pullOffset.z * 0.04

      // Primary star sparkle pulse & micro rotation
      if (this.primaryStar) {
        const starPulse = Math.sin(elapsedTime * 2.4) * 0.06 * idleMotion + 0.46
        this.primaryStar.scale.set(starPulse, starPulse, 1.0)
        this.primaryStar.material.rotation = elapsedTime * 0.12 * idleMotion
      }

      // Secondary star twinkle
      if (this.secondaryStar) {
        const twinkle = Math.sin(elapsedTime * 3.8 + 1.2) * 0.04 * idleMotion + 0.26
        this.secondaryStar.scale.set(twinkle, twinkle, 1.0)
        this.secondaryStar.material.rotation = -elapsedTime * 0.18 * idleMotion
      }

      if (this.tertiaryStar) {
        const pulse = Math.sin(elapsedTime * 2.1 + 2.4) * 0.025 * idleMotion + 0.17
        this.tertiaryStar.scale.set(pulse, pulse, 1.0)
        this.tertiaryStar.material.rotation = -elapsedTime * 0.10 * idleMotion
      }

      if (this.quaternaryStar) {
        const pulse = Math.sin(elapsedTime * 3.1 + 0.8) * 0.018 * idleMotion + 0.12
        this.quaternaryStar.scale.set(pulse, pulse, 1.0)
        this.quaternaryStar.material.rotation = elapsedTime * 0.15 * idleMotion
      }

      for (const flare of this.lensFlares) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 1.3 + flare.phase) * idleMotion
        flare.sprite.position.set(
          flare.anchor.x + Math.sin(elapsedTime * 0.24 + flare.phase) * 0.035 * idleMotion,
          flare.anchor.y + Math.cos(elapsedTime * 0.20 + flare.phase) * 0.028 * idleMotion,
          flare.anchor.z,
        )
        flare.sprite.scale.setScalar(flare.baseScale * (0.88 + pulse * 0.22))
        flare.material.opacity = flare.baseOpacity * (0.72 + pulse * 0.28)
        flare.material.rotation = elapsedTime * flare.speed
      }

      if (this.particleGroup) {
        this.particleGroup.position.set(
          this.pullOffset.x * 0.18,
          this.pullOffset.y * 0.18,
          this.pullOffset.z * 0.08,
        )

        const pullMagnitude = this.pullOffset.length()
        for (const particle of this.particleStreaks) {
          const angle = particle.phase + elapsedTime * particle.speed * idleMotion
          const orbitX = Math.cos(angle) * particle.radius
          const orbitY = Math.sin(angle) * particle.radius * particle.flatten
          const orbitZ = Math.sin(angle * 1.7 + particle.phase) * particle.depth
          particle.sprite.position.set(orbitX, orbitY, orbitZ)

          const tangentX = -Math.sin(angle)
          const tangentY = Math.cos(angle) * particle.flatten
          particle.material.rotation = Math.atan2(tangentY, tangentX)

          const pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 2.2 + particle.phase * 2.0)
          const stretch = 1.0 + (0.16 + pulse * 0.26) * idleMotion + pullMagnitude * 0.18
          particle.sprite.scale.set(
            particle.baseScale * stretch * 2.0,
            particle.baseScale * 0.22,
            1.0,
          )
          particle.material.opacity = particle.baseOpacity
            * (0.70 + pulse * 0.30)
            * idleMotion
        }
      }

      if (this.particleSparkGroup) {
        this.particleSparkGroup.position.set(
          this.pullOffset.x * 0.15,
          this.pullOffset.y * 0.15,
          this.pullOffset.z * 0.06,
        )

        const pullMagnitude = this.pullOffset.length()
        for (const spark of this.particleSparks) {
          const angle = spark.phase + elapsedTime * spark.speed * idleMotion
          const orbitX = Math.cos(angle) * spark.radius
          const orbitY = Math.sin(angle) * spark.radius * spark.flatten
          const orbitZ = Math.sin(angle * 1.45 + spark.phase) * spark.depth
          spark.sprite.position.set(orbitX, orbitY, orbitZ)

          const pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 2.8 + spark.phase * 1.7)
          spark.sprite.scale.setScalar(
            spark.baseScale * (0.78 + pulse * 0.42 + pullMagnitude * 0.08),
          )
          spark.material.opacity = spark.baseOpacity
            * (0.52 + pulse * 0.48)
            * idleMotion
        }
      }
    }

    // 4. Render
    this.renderer.render(this.scene, this.camera)
  }

  /**
   * Completely disposes all WebGL resources, listeners, and references to prevent memory leaks.
   */
  public dispose(): void {
    if (this.isDisposed) return
    this.isDisposed = true

    this.pause()

    if (this.resizeObserver) {
      this.resizeObserver.disconnect()
      this.resizeObserver = null
    }

    // Dispose Bubble
    if (this.bubbleMesh) {
      this.scene?.remove(this.bubbleMesh)
      this.bubbleMesh = null
    }
    if (this.bubbleGeometry) {
      this.bubbleGeometry.dispose()
      this.bubbleGeometry = null
    }
    if (this.bubbleMaterial) {
      this.bubbleMaterial.dispose()
      this.bubbleMaterial = null
    }

    // Dispose the additive aura texture and material.
    if (this.bubbleGlow) {
      this.scene?.remove(this.bubbleGlow)
      this.bubbleGlow = null
    }
    if (this.bubbleGlowMaterial) {
      this.bubbleGlowMaterial.dispose()
      this.bubbleGlowMaterial = null
    }
    if (this.bubbleGlowTexture) {
      this.bubbleGlowTexture.dispose()
      this.bubbleGlowTexture = null
    }

    // Dispose Ring & Stars
    if (this.ringMesh) {
      this.orbitalGroup?.remove(this.ringMesh)
      this.ringMesh = null
    }
    if (this.ringGeometry) {
      this.ringGeometry.dispose()
      this.ringGeometry = null
    }
    if (this.ringMaterial) {
      this.ringMaterial.dispose()
      this.ringMaterial = null
    }
    if (this.primaryStar) {
      this.orbitalGroup?.remove(this.primaryStar)
      this.primaryStar = null
    }
    if (this.secondaryStar) {
      this.orbitalGroup?.remove(this.secondaryStar)
      this.secondaryStar.material.dispose()
      this.secondaryStar = null
    }
    if (this.tertiaryStar) {
      this.orbitalGroup?.remove(this.tertiaryStar)
      this.tertiaryStar.material.dispose()
      this.tertiaryStar = null
    }
    if (this.quaternaryStar) {
      this.orbitalGroup?.remove(this.quaternaryStar)
      this.quaternaryStar.material.dispose()
      this.quaternaryStar = null
    }
    if (this.starMaterial) {
      this.starMaterial.dispose()
      this.starMaterial = null
    }
    if (this.starTexture) {
      this.starTexture.dispose()
      this.starTexture = null
    }
    for (const particle of this.particleStreaks) {
      particle.material.dispose()
    }
    this.particleStreaks = []
    if (this.particleGroup) {
      this.orbitalGroup?.remove(this.particleGroup)
      this.particleGroup = null
    }
    if (this.particleStreakTexture) {
      this.particleStreakTexture.dispose()
      this.particleStreakTexture = null
    }
    for (const spark of this.particleSparks) {
      this.particleSparkGroup?.remove(spark.sprite)
      spark.material.dispose()
    }
    this.particleSparks = []
    if (this.particleSparkGroup) {
      this.orbitalGroup?.remove(this.particleSparkGroup)
      this.particleSparkGroup = null
    }
    if (this.particleSparkTexture) {
      this.particleSparkTexture.dispose()
      this.particleSparkTexture = null
    }
    for (const flare of this.lensFlares) {
      this.orbitalGroup?.remove(flare.sprite)
      flare.material.dispose()
    }
    this.lensFlares = []
    if (this.lensFlareTexture) {
      this.lensFlareTexture.dispose()
      this.lensFlareTexture = null
    }
    if (this.orbitalGroup) {
      this.scene?.remove(this.orbitalGroup)
      this.orbitalGroup = null
    }

    // Dispose Renderer & WebGL Context
    if (this.renderer) {
      this.renderer.dispose()
      this.renderer.forceContextLoss()
      const dom = this.renderer.domElement
      if (dom && dom.parentNode) {
        dom.parentNode.removeChild(dom)
      }
      this.renderer = null
    }

    this.scene = null
    this.camera = null
    this.container = null
  }
}
