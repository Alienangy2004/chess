// app/composables/useHologramShader.ts
import * as THREE from 'three'

export function useHologramShader() {
  const uniformTime = { value: 0 }

  const vertexShader = `
    varying vec3 vNormal;
    varying vec3 vPosition;
    varying vec3 vWorldPosition;

    void main() {
      vNormal = normalize(normalMatrix * normal);
      vPosition = position;
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vWorldPosition = worldPosition.xyz;
      gl_Position = projectionMatrix * viewMatrix * worldPosition;
    }
  `

  const fragmentShader = `
    uniform vec3 uColor;
    uniform float uTime;
    uniform float uSelected;
    varying vec3 vNormal;
    varying vec3 vPosition;
    varying vec3 vWorldPosition;

    void main() {
      // Efecto Fresnel para contornos brillantes
      vec3 viewDirection = normalize(cameraPosition - vWorldPosition);
      float fresnel = pow(1.0 - abs(dot(viewDirection, vNormal)), 2.2);

      // Líneas de escaneo horizontales (Scanlines) y rejilla fina
      float scanline = sin(vWorldPosition.y * 4.0 - uTime * 4.5) * 0.5 + 0.5;
      float fineGrid = sin(vWorldPosition.x * 8.0) * 0.15 + 0.85;

      vec3 baseColor = uColor;
      if (uSelected > 0.5) {
        baseColor = vec3(0.0, 1.0, 0.65); // Brillo verde cian al seleccionar pieza
      }

      vec3 finalColor = baseColor + (fresnel * 0.85) + (scanline * 0.25 * baseColor);
      float alpha = clamp(0.48 + fresnel * 0.45 + (scanline * 0.15) * fineGrid, 0.38, 0.94);

      gl_FragColor = vec4(finalColor, alpha);
    }
  `

  function createPieceMaterial(
    isWhite: boolean,
    holographicMode: boolean,
    isSelected = false,
    skin = 'madera'
  ): THREE.Material {
    if (!holographicMode) {
      return new THREE.MeshStandardMaterial({
        color: isWhite ? 0xf8fafc : 0x1e293b,
        metalness: skin === 'cyberpunk' ? 0.8 : 0.25,
        roughness: 0.3,
        emissive: isSelected ? new THREE.Color(0x10b981) : new THREE.Color(0x000000),
        emissiveIntensity: isSelected ? 0.45 : 0
      })
    }

    return new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(isWhite ? 0x38bdf8 : 0xc084fc) },
        uTime: uniformTime,
        uSelected: { value: isSelected ? 1.0 : 0.0 }
      }
    })
  }

  function updateHologramTime(deltaSeconds: number) {
    uniformTime.value += deltaSeconds
  }

  return {
    createPieceMaterial,
    updateHologramTime
  }
}
