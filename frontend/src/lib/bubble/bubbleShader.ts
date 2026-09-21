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
  u_colorPeach: { value: THREE.Color }
  u_colorWarm: { value: THREE.Color }
  u_colorRim: { value: THREE.Color }
  u_lightPos: { value: THREE.Vector3 }
  [key: string]: THREE.IUniform
}

/**
 * Creates default uniform values aligned with the reference design.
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
    // Keep the jewel tones present on the light dashboard instead of washing
    // them out against the ambient glow.
    u_opacity: { value: 1.0 },
    u_colorPeach: { value: new THREE.Color('#FDBA74') }, // Peach Gold
    u_colorWarm: { value: new THREE.Color('#FED7AA') },  // Light Amber
    u_colorRim: { value: new THREE.Color('#BCE6FF') },   // Cyan Fresnel rim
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
 * - A translucent blue/lavender body so the bubble reads as glass rather than a
 *   pale radial blob over the page
 * - Fresnel edge transparency and luminescence
 * - Restrained thin-film iridescence at grazing angles
 * - Warm Peach Gold (#FDBA74) radiance from the upper-right and cool cyan
 *   counter-light from the lower-left
 * - Pin-point specular highlights with a soft crystal halo
 */
export const bubbleFragmentShader = /* glsl */ `
uniform float u_time;
uniform float u_opacity;
uniform vec3 u_colorPeach;
uniform vec3 u_colorWarm;
uniform vec3 u_colorRim;
uniform vec3 u_lightPos;

varying vec3 vNormal;
varying vec3 vViewPosition;
varying vec3 vWorldPosition;
varying vec3 vBubblePosition;
varying float vNoise;

// Vivid cosine-based rainbow spectrum for multi-layer thin-film iridescence.
// Higher amplitude b pushes the colour swing further from the mid-tone a,
// producing deeper cyans, richer violets and warmer pinks than a subtle
// pastel version.
vec3 spectralPalette(float t) {
  vec3 a = vec3(0.56, 0.66, 0.90);
  vec3 b = vec3(0.44, 0.36, 0.42);
  vec3 c = vec3(1.0, 0.94, 1.06);
  vec3 d = vec3(0.00, 0.28, 0.64);
  return clamp(a + b * cos(6.2831853 * (c * t + d)), 0.0, 1.0);
}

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

  // 2. Dual-layer thin-film iridescence. Two interference films with
  //    different spatial frequency and phase create the rich, complex colour
  //    bands seen on real soap bubbles instead of a single monotone rainbow.
  float filmCoord = fract(
    0.38 + (1.0 - NdotV) * 1.08 + surface.x * 0.14 + surface.y * 0.12
      + vNoise * 0.08 + u_time * 0.012
  );
  float filmCoord2 = fract(
    0.72 + (1.0 - NdotV) * 0.66 - surface.z * 0.18 + surface.y * 0.10
      + vNoise * 0.14 + u_time * 0.009
  );
  vec3 iridColor = mix(spectralPalette(filmCoord), spectralPalette(filmCoord2), 0.30);

  // 3. Directional body lighting: deeper jewel tones so the bubble body
  //    carries its colour even on a nearly-white page background.
  vec3 lightDir = normalize(u_lightPos);
  float diff = max(dot(normal, lightDir), 0.0);
  float halfLambert = pow(diff * 0.5 + 0.5, 3.0);
  float warmField = smoothstep(0.0, 0.92, surface.x * 0.56 + surface.y * 0.72);
  float coolField = smoothstep(0.08, 0.95, surface.z * 0.72 - surface.x * 0.20 - surface.y * 0.28);

  vec3 coolBody = vec3(0.035, 0.34, 1.00);
  vec3 lavenderBody = vec3(0.54, 0.10, 1.00);
  vec3 peachBody = mix(u_colorPeach, u_colorWarm, 0.35);
  float lavenderField = 0.36 + smoothstep(-0.42, 0.62, surface.y) * 0.42;
  vec3 bodyColor = mix(coolBody, lavenderBody, lavenderField);
  bodyColor = mix(bodyColor, peachBody, warmField * 0.52);
  bodyColor = mix(bodyColor, coolBody, coolField * 0.06);
  float bodyLuma = dot(bodyColor, vec3(0.2126, 0.7152, 0.0722));
  // Deliberately push chroma above neutral: the surrounding page is bright,
  // so the bubble needs a denser cyan/lavender body to read as glass.
  bodyColor = clamp(mix(vec3(bodyLuma), bodyColor, 1.52), 0.0, 1.0);

  vec3 bodyRadiance = bodyColor * (0.96 + halfLambert * 0.50);
  float peachGlint = pow(diff, 2.4) * (0.08 + broadFresnel * 0.36);
  vec3 peachGlow = mix(u_colorPeach, u_colorWarm, diff) * peachGlint;

  // 4. Counter-light from the lower-left — boosted for depth.
  vec3 counterLightDir = normalize(vec3(-1.8, -1.6, 1.2));
  float counterDiff = max(dot(normal, counterLightDir), 0.0);
  vec3 counterColor = vec3(0.52, 0.68, 1.0) * (pow(counterDiff, 1.8) * (0.12 + broadFresnel * 0.50));

  // 5. Specular with prismatic tint from the iridescence film. The bright
  //    pinpoints carry a subtle rainbow edge instead of being pure white,
  //    which reads as premium glass optics.
  vec3 halfVector = normalize(lightDir + viewDir);
  float NdotH = max(dot(normal, halfVector), 0.0);
  float specSharp = pow(NdotH, 120.0) * 0.88;
  float specHalo = pow(NdotH, 28.0) * 0.09;
  vec3 specTint = mix(vec3(1.0), iridColor, 0.22);
  vec3 specularColor = mix(specTint, u_colorRim, 0.28) * (specSharp + specHalo);

  // Crystal glint at upper-left, separate from the warm highlight.
  vec3 crystalDir = normalize(vec3(-0.42, 0.58, 0.70));
  float crystalDot = max(dot(normal, crystalDir), 0.0);
  float crystalGlint = pow(crystalDot, 180.0) * 0.92;
  float crystalHalo = pow(crystalDot, 34.0) * 0.08;
  vec3 crystalColor = vec3(0.92, 0.98, 1.0) * (crystalGlint + crystalHalo);

  // Counter specular.
  vec3 counterHalf = normalize(counterLightDir + viewDir);
  float counterSpec = pow(max(dot(normal, counterHalf), 0.0), 36.0) * 0.22;
  specularColor += vec3(0.54, 0.64, 1.0) * counterSpec;

  // 6. Cinematic light sweep — more dramatic core with spectral colour tint
  //    that rotates slowly for a living-glass feel.
  float sweepTime = u_time * 0.28;
  vec3 sweepDir = normalize(vec3(
    0.72 + sin(sweepTime) * 0.34,
    0.58 + cos(sweepTime * 0.78) * 0.22,
    1.18
  ));
  float sweepDot = max(dot(normal, sweepDir), 0.0);
  float sweepCore = pow(sweepDot, 80.0) * (0.44 + 0.14 * (0.5 + 0.5 * sin(u_time * 0.62)));
  float sweepHalo = pow(sweepDot, 16.0) * 0.20;
  vec3 sweepTint = mix(vec3(1.0), spectralPalette(fract(u_time * 0.025)), 0.20);
  vec3 sweepColor = mix(sweepTint, u_colorRim, 0.14) * (sweepCore + sweepHalo);

  // 7. Dual caustic bands — a second, slower set at a complementary angle
  //    adds depth and internal energy the single band could not.
  float causticPhase = surface.x * 5.4 + surface.y * 3.6 - surface.z * 2.1 + u_time * 0.34;
  float caustic = pow(max(sin(causticPhase), 0.0), 12.0) * (0.12 + fresnel * 0.26);
  float causticPhase2 = surface.z * 4.2 - surface.x * 2.6 + surface.y * 1.4 + u_time * 0.22;
  float caustic2 = pow(max(sin(causticPhase2), 0.0), 14.0) * (0.06 + fresnel * 0.14);
  vec3 causticColor = mix(vec3(0.30, 0.82, 1.0), vec3(0.82, 0.52, 1.0),
    0.5 + 0.5 * sin(causticPhase + 1.2)) * caustic;
  causticColor += mix(vec3(0.90, 0.42, 0.82), vec3(0.38, 0.88, 1.0),
    0.5 + 0.5 * sin(causticPhase2 + 0.8)) * caustic2;

  // 8. Chromatic edge fringing — prismatic RGB separation at grazing
  //    angles makes the rim shimmer like a lens flare on crystal glass.
  vec3 chromaticFringe = vec3(
    pow(1.0 - clamp(NdotV + 0.035, 0.0, 1.0), 6.5),
    pow(1.0 - NdotV, 6.5),
    pow(1.0 - clamp(NdotV - 0.035, 0.0, 1.0), 6.5)
  ) * ultraEdge * 0.58 * vec3(1.0, 0.72, 0.92);

  // 9. Composition: dual-layer iridescence is now three times stronger on
  //    the body and much stronger at the rim, making the rainbow clearly
  //    visible while the jewel-tone base keeps the sphere solid.
  float lowerLayer = smoothstep(-0.58, 0.36, -surface.y);
  vec3 lowerIridescence = mix(vec3(0.08, 0.62, 1.0), vec3(0.50, 0.24, 1.0), filmCoord)
    * (lowerLayer * (0.28 + fresnel * 0.54));
  vec3 fresnelColor = mix(u_colorRim, vec3(0.62, 0.48, 1.0),
    clamp(0.28 + lowerLayer * 0.62, 0.0, 1.0));
  float rimBand = smoothstep(0.04, 0.82, 1.0 - NdotV);

  vec3 compositeColor = bodyRadiance;
  compositeColor += iridColor * (0.16 + fresnel * 0.44);
  compositeColor += mix(fresnelColor, vec3(1.0), 0.18) * (rimBand * 0.64 + outerEdge * 0.38);
  compositeColor += peachGlow + counterColor + lowerIridescence;
  compositeColor += specularColor + crystalColor;
  compositeColor += sweepColor + causticColor;
  compositeColor += chromaticFringe;
  compositeColor = clamp(compositeColor, 0.0, 2.0);

  // 10. Alpha — balanced crystal lens transparency: keeping the central volume
  //     pure and translucent so the internal knowledge constellation shines
  //     through with crystalline clarity, while the grazing angles retain
  //     opulent thin-film iridescence and prismatic rim contours.
  float bodyAlpha = 0.14 + 0.22 * NdotV + 0.08 * coolField + 0.05 * warmField;
  float alpha = bodyAlpha + broadFresnel * 0.48 + outerEdge * 0.22
    + specSharp * 0.24 + crystalGlint * 0.26 + peachGlint * 0.07
    + sweepCore * 0.22 + sweepHalo * 0.06 + ultraEdge * 0.10;
  alpha = clamp(alpha * u_opacity, 0.0, 0.90);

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
