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
    expect(uniforms.u_colorPeach.value).toBeInstanceOf(THREE.Color)
    expect(uniforms.u_colorWarm.value).toBeInstanceOf(THREE.Color)
    expect(uniforms.u_colorRim.value).toBeInstanceOf(THREE.Color)

    // Peach Gold #FDBA74
    const peachHex = uniforms.u_colorPeach.value.getHexString().toUpperCase()
    expect(peachHex).toBe('FDBA74')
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
    // Iridescence
    expect(bubbleFragmentShader).toContain('spectralPalette')
    // Warm peach diffuse
    expect(bubbleFragmentShader).toContain('u_colorPeach')
    expect(bubbleFragmentShader).toContain('halfLambert')
    // Specular
    expect(bubbleFragmentShader).toContain('specSharp')
    expect(bubbleFragmentShader).toContain('u_colorRim')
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
