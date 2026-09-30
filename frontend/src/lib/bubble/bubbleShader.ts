import * as THREE from 'three'

/**
 * Uniforms interface for the 3D Interactive Bubble Shader.
 */
export interface BubbleShaderUniforms {
  u_time: { value: number }
  u_pull: { value: THREE.Vector3 }
  u_noiseIntensity: { value: number }
  u_noiseSpeed: { value: number }
  u_noiseFrequency: { value: number }
  u_elasticity: { value: number }
  u_opacity: { value: number }
  u_colorReflection: { value: THREE.Color }
  u_colorAccent: { value: THREE.Color }
  u_colorGold: { value: THREE.Color }
  u_lightPos: { value: THREE.Vector3 }
  [key: string]: THREE.IUniform
}

/**
 * Creates neutral uniforms; the engine applies the shared CSS accent at runtime.
 */
export function createBubbleUniforms(): BubbleShaderUniforms {
  return {
    u_time: { value: 0 },
    u_pull: { value: new THREE.Vector3(0, 0, 0) },
    // Keep the silhouette calm enough for the reference's polished glass edge.
    // Keep the original silhouette perfectly smooth: no animated ripple
    // displacement is applied to the surface mesh.
    u_noiseIntensity: { value: 0.0 },
    u_noiseSpeed: { value: 0.0 },
    u_noiseFrequency: { value: 1.25 },
    u_elasticity: { value: 1.0 },
    // Theme colors are read from the shared CSS oil tokens on mount.
    u_opacity: { value: 1.0 },
    u_colorReflection: { value: new THREE.Color('#FFFFFF') },
    u_colorAccent: { value: new THREE.Color('#FFFFFF') },
    u_colorGold: { value: new THREE.Color('#FFFFFF') },
    u_lightPos: { value: new THREE.Vector3(2.4, 2.6, 2.0) },
  }
}

/**
 * 3D Simplex noise implementation in GLSL (Stefan Gustavson & Ian McEwan).
 */
const simplexNoiseGLSL = /* glsl */ `
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  // First corner
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  // Other corners
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);

  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;

  // Permutations
  i = mod289(i);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));

  // Gradients
  float n_ = 0.142857142857; // 1.0 / 7.0
  vec3 ns = n_ * D.wyz - D.xzx;

  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);

  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);

  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);

  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));

  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

  vec3 p0 = a0.xyz;
  vec3 p1 = a0.www;
  vec3 p2 = a1.xyz;
  vec3 p3 = a1.www;

  // Normalise gradients
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;

  // Mix contributions
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`

/**
 * Bubble Vertex Shader:
 * - Deterministic low-frequency macro contour deformation without noise
 * - Jelly spring pull deformation with volume-conserving Poisson pinch
 * - Finite-difference normal recalculation for pristine smooth reflections
 */
export const bubbleVertexShader = /* glsl */ `
uniform float u_time;
uniform vec3 u_pull;
uniform float u_noiseIntensity;
uniform float u_noiseSpeed;
uniform float u_noiseFrequency;
uniform float u_elasticity;

varying vec3 vNormal;
varying vec3 vViewPosition;
varying vec3 vWorldPosition;
varying vec3 vBubblePosition;
varying float vNoise;

${simplexNoiseGLSL}

vec3 calculateDisplacement(vec3 pos, vec3 norm, out float noiseOut) {
  // 1. Use a few broad analytic lobes for the outer liquid silhouette. This
  //    keeps the contour smooth and continuous without the high-frequency
  //    sample-to-sample variation that made the old noise ripple look jagged.
  float n = 0.0;
  noiseOut = n;
  vec3 surfaceDirection = normalize(pos);
  float macroLobeA = sin(
    dot(surfaceDirection, normalize(vec3(0.82, 0.24, 0.53)) * 3.2)
      + u_time * 0.22
  );
  float macroLobeB = sin(
    dot(surfaceDirection, normalize(vec3(-0.28, 0.86, 0.42)) * 2.1)
      - u_time * 0.17
  );
  float macroLobeC = sin(
    dot(surfaceDirection, normalize(vec3(0.42, -0.48, 0.77)) * 1.55)
      + u_time * 0.13
  );
  float macroDeformation = macroLobeA * 0.52
    + macroLobeB * 0.30
    + macroLobeC * 0.18;
  vec3 displaced = pos + norm * (macroDeformation * 0.16);

  // 2. Physical mouse pull & jelly stretch
  float pullLen = length(u_pull);
  if (pullLen > 0.0001) {
    vec3 pullDir = u_pull / pullLen;
    vec3 normPos = normalize(pos);
    float dotP = dot(normPos, pullDir);

    // Directional stretch with smooth bell-shaped curve towards pull vector
    float stretchFactor = pow(max(0.0, dotP * 0.5 + 0.5), 1.75);
    vec3 stretch = u_pull * (stretchFactor * 1.35 * u_elasticity);

    // Lateral volume-preserving contraction (Poisson pinch)
    float equator = 1.0 - abs(dotP);
    vec3 pinch = -normPos * (equator * pullLen * 0.22 * u_elasticity);

    displaced += stretch + pinch;
  }

  return displaced;
}

void main() {
  float currentNoise;
  vec3 displacedPos = calculateDisplacement(position, normal, currentNoise);
  vNoise = currentNoise;

  // Pure analytical smooth normal for spherical crystal bubble (eliminates numerical glitch artifacts)
  vec3 recalculatedNormal = normalize(displacedPos);

  // Transform to view space & world space
  vNormal = normalize(normalMatrix * recalculatedNormal);
  vec4 mvPosition = modelViewMatrix * vec4(displacedPos, 1.0);
  vViewPosition = -mvPosition.xyz;
  vWorldPosition = (modelMatrix * vec4(displacedPos, 1.0)).xyz;
  vBubblePosition = normalize(displacedPos);

  gl_Position = projectionMatrix * mvPosition;
}
`

/**
 * Bubble Fragment Shader:
 * - A translucent oil-tinted body and restrained Fresnel reflection
 * - Fresnel edge transparency and luminescence
 * - Subtle blue film with restrained paper-gold caustics at grazing angles
 * - Reflection, gold, and accent colors from shared CSS oil tokens
 * - Pin-point specular highlights with a soft crystal halo
 */
export const bubbleFragmentShader = /* glsl */ `
uniform float u_time;
uniform float u_opacity;
uniform vec3 u_colorReflection;
uniform vec3 u_colorAccent;
uniform vec3 u_colorGold;
uniform vec3 u_lightPos;

varying vec3 vNormal;
varying vec3 vViewPosition;
varying vec3 vWorldPosition;
varying vec3 vBubblePosition;
varying float vNoise;

void main() {
  vec3 normal = normalize(vNormal);
  vec3 viewDir = normalize(vViewPosition);
  vec3 surface = normalize(vBubblePosition);

  // 1. Fresnel: keep the classic tight and broad lobes, add an ultra-thin
  //    bright contour that gives the glass rim a premium razor-sharp read.
  float NdotV = clamp(dot(normal, viewDir), 0.0, 1.0);
  float fresnel = pow(1.0 - NdotV, 2.5);
  float broadFresnel = pow(1.0 - NdotV, 1.45);
  float outerEdge = pow(1.0 - NdotV, 4.0);
  float ultraEdge = pow(1.0 - NdotV, 7.5);

  // 2. A slow blue tonal film gives the surface depth without rainbow banding.
  float filmCoord = fract(
    0.38 + (1.0 - NdotV) * 0.62 + surface.x * 0.10 + surface.y * 0.08
      + vNoise * 0.04 + u_time * 0.006
  );

  // 3. Directional body lighting moves between the shared blue accent and its cool reflection.
  vec3 lightDir = normalize(u_lightPos);
  float diff = max(dot(normal, lightDir), 0.0);
  float halfLambert = pow(diff * 0.5 + 0.5, 3.0);
  float reflectionField = smoothstep(0.0, 0.92, surface.x * 0.56 + surface.y * 0.72);
  vec3 bodyColor = mix(u_colorAccent, u_colorReflection, reflectionField * 0.48);
  vec3 bodyRadiance = bodyColor * (0.15 + halfLambert * 0.25);
  float oilGlint = pow(diff, 2.4) * (0.05 + broadFresnel * 0.20);
  vec3 oilGlow = mix(u_colorReflection, u_colorAccent, diff) * oilGlint;

  // 4. A soft counter-light gives the glass volume without a second hue.
  vec3 counterLightDir = normalize(vec3(-1.8, -1.6, 1.2));
  float counterDiff = max(dot(normal, counterLightDir), 0.0);
  vec3 counterColor = u_colorReflection * (pow(counterDiff, 1.8) * (0.08 + broadFresnel * 0.22));

  // 5. Tight white reflections stay crisp against the muted oil surface.
  vec3 halfVector = normalize(lightDir + viewDir);
  float NdotH = max(dot(normal, halfVector), 0.0);
  float specSharp = pow(NdotH, 120.0) * 0.88;
  float specHalo = pow(NdotH, 28.0) * 0.09;
  vec3 specTint = mix(vec3(1.0), u_colorReflection, 0.08);
  vec3 specularColor = mix(specTint, u_colorReflection, 0.16) * (specSharp + specHalo);

  // Crystal glint at upper-left, separate from the warm highlight.
  vec3 crystalDir = normalize(vec3(-0.42, 0.58, 0.70));
  float crystalDot = max(dot(normal, crystalDir), 0.0);
  float crystalGlint = pow(crystalDot, 180.0) * 0.92;
  float crystalHalo = pow(crystalDot, 34.0) * 0.08;
  vec3 crystalColor = vec3(1.0) * (crystalGlint + crystalHalo);

  // Counter specular.
  vec3 counterHalf = normalize(counterLightDir + viewDir);
  float counterSpec = pow(max(dot(normal, counterHalf), 0.0), 36.0) * 0.22;
  specularColor += u_colorReflection * counterSpec * 0.45;

  // 6. A slow reflective sweep keeps the surface alive without hue cycling.
  float sweepTime = u_time * 0.28;
  vec3 sweepDir = normalize(vec3(
    0.72 + sin(sweepTime) * 0.34,
    0.58 + cos(sweepTime * 0.78) * 0.22,
    1.18
  ));
  float sweepDot = max(dot(normal, sweepDir), 0.0);
  float sweepCore = pow(sweepDot, 80.0) * (0.44 + 0.14 * (0.5 + 0.5 * sin(u_time * 0.62)));
  float sweepHalo = pow(sweepDot, 16.0) * 0.20;
  vec3 sweepTint = mix(vec3(1.0), u_colorReflection, 0.10);
  vec3 sweepColor = mix(sweepTint, u_colorReflection, 0.18) * (sweepCore * 0.34 + sweepHalo * 0.28);

  // 7. One restrained oil-film caustic replaces the old dual rainbow bands.
  float causticPhase = surface.x * 4.0 + surface.y * 2.8 - surface.z * 1.7 + u_time * 0.18;
  float caustic = pow(max(sin(causticPhase), 0.0), 14.0) * (0.04 + fresnel * 0.12);
  vec3 causticColor = mix(u_colorAccent, u_colorGold, filmCoord) * caustic;

  // 8. The glass edge stays in the same hue family as its body.
  float chromaticFringe = pow(1.0 - NdotV, 6.5) * ultraEdge * 0.12;

  // 9. Composition keeps the body translucent and gives only the rim a clear glint.
  float lowerLayer = smoothstep(-0.58, 0.36, -surface.y);
  vec3 lowerIridescence = mix(u_colorAccent, mix(u_colorReflection, u_colorGold, 0.18), filmCoord)
    * (lowerLayer * (0.05 + fresnel * 0.10));
  vec3 fresnelColor = mix(u_colorReflection, vec3(1.0),
    clamp(0.24 + lowerLayer * 0.36, 0.0, 1.0));
  float rimBand = smoothstep(0.04, 0.82, 1.0 - NdotV);

  vec3 compositeColor = bodyRadiance;
  compositeColor += mix(fresnelColor, vec3(1.0), 0.12) * (rimBand * 0.34 + outerEdge * 0.18);
  compositeColor += oilGlow + counterColor + lowerIridescence;
  compositeColor += specularColor + crystalColor;
  compositeColor += sweepColor + causticColor;
  compositeColor += u_colorReflection * chromaticFringe;
  compositeColor = clamp(compositeColor, 0.0, 1.25);

  // 10. Alpha keeps the center translucent and lets the restrained blue rim
  //     catch the light without obscuring the page behind it.
  float bodyAlpha = 0.07 + 0.10 * NdotV + 0.03 * reflectionField;
  float alpha = bodyAlpha + broadFresnel * 0.28 + outerEdge * 0.14
    + specSharp * 0.18 + crystalGlint * 0.12 + oilGlint * 0.04
    + sweepCore * 0.10 + sweepHalo * 0.04 + ultraEdge * 0.06;
  alpha = clamp(alpha * u_opacity, 0.0, 0.62);

  gl_FragColor = vec4(compositeColor, alpha);
}
`

/**
 * Creates the complete ShaderMaterial for the interactive bubble.
 */
export function createBubbleMaterial(customUniforms?: Partial<BubbleShaderUniforms>): THREE.ShaderMaterial {
  const uniforms = createBubbleUniforms()
  if (customUniforms) {
    Object.assign(uniforms, customUniforms)
  }

  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: bubbleVertexShader,
    fragmentShader: bubbleFragmentShader,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.NormalBlending,
    side: THREE.FrontSide,
  })
}
