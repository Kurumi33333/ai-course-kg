import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import {
  bubbleFragmentShader,
  bubbleVertexShader,
  createBubbleMaterial,
  createBubbleUniforms,
} from '../bubbleShader'

describe('bubbleShader', () => {
  it('creates default bubble uniforms with correct initial types and values', () => {
    const uniforms = createBubbleUniforms()

    expect(uniforms.u_time.value).toBe(0)
    expect(uniforms.u_pull.value).toBeInstanceOf(THREE.Vector3)
    expect(uniforms.u_noiseIntensity.value).toBeCloseTo(0.0)
    expect(uniforms.u_noiseSpeed.value).toBeCloseTo(0.0)
    expect(uniforms.u_noiseFrequency.value).toBeCloseTo(1.25)
    expect(uniforms.u_elasticity.value).toBeCloseTo(1.0)
    expect(uniforms.u_opacity.value).toBeGreaterThan(0.8)

    // Colors
    expect(uniforms.u_colorReflection.value).toBeInstanceOf(THREE.Color)
    expect(uniforms.u_colorAccent.value).toBeInstanceOf(THREE.Color)
    expect(uniforms.u_colorGold.value).toBeInstanceOf(THREE.Color)

    // Bubble colors are supplied at runtime from the shared CSS oil tokens.
    const reflectionHex = uniforms.u_colorReflection.value.getHexString().toUpperCase()
    expect(reflectionHex).toBe('FFFFFF')
  })

  it('contains essential GLSL algorithms in vertex shader', () => {
    expect(bubbleVertexShader).toContain('snoise')
    expect(bubbleVertexShader).toContain('u_pull')
    expect(bubbleVertexShader).toContain('calculateDisplacement')
    expect(bubbleVertexShader).toContain('float n = 0.0')
    expect(bubbleVertexShader).toContain('float macroDeformation =')
    expect(bubbleVertexShader).not.toContain('noiseCoord')
    expect(bubbleVertexShader).toContain('vNormal')
    expect(bubbleVertexShader).toContain('vViewPosition')
    expect(bubbleVertexShader).toContain('vNoise')
  })

  it('contains Fresnel, thin-film iridescence, and specular lighting in fragment shader', () => {
    // Fresnel formula check
    expect(bubbleFragmentShader).toContain('pow(1.0 - NdotV, 2.5)')
    expect(bubbleFragmentShader).not.toContain('edgeMotion')
    expect(bubbleFragmentShader).not.toContain('organicSilhouette')
    expect(bubbleFragmentShader).not.toContain('edgePresence')
    // The film uses restrained blue and paper-gold tones from runtime CSS tokens.
    expect(bubbleFragmentShader).not.toContain('spectralPalette')
    expect(bubbleFragmentShader).not.toContain('vec3(0.035, 0.34, 1.00)')
    expect(bubbleFragmentShader).toContain('filmCoord')
    // Oil diffuse
    expect(bubbleFragmentShader).toContain('u_colorReflection')
    expect(bubbleFragmentShader).toContain('u_colorAccent')
    expect(bubbleFragmentShader).toContain('u_colorGold')
    expect(bubbleFragmentShader).toContain('halfLambert')
    // Specular
    expect(bubbleFragmentShader).toContain('specSharp')
    expect(bubbleFragmentShader).toContain('u_colorReflection')
  })

  it('creates ShaderMaterial with transparent blending and valid uniforms', () => {
    const material = createBubbleMaterial({
      u_opacity: { value: 0.5 },
    })

    expect(material).toBeInstanceOf(THREE.ShaderMaterial)
    expect(material.transparent).toBe(true)
    expect(material.depthWrite).toBe(false)
    expect(material.uniforms.u_opacity.value).toBe(0.5)
  })
})
