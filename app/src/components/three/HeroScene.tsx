import { Canvas, useFrame } from '@react-three/fiber'
import { Float, Sparkles, ContactShadows } from '@react-three/drei'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

function Ring() {
  const group = useRef<THREE.Group>(null)

  useFrame((state, delta) => {
    if (!group.current) return
    group.current.rotation.y += delta * 0.35
    group.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.4) * 0.18
    group.current.position.y = Math.sin(state.clock.elapsedTime * 0.6) * 0.12
  })

  return (
    <Float speed={1.2} rotationIntensity={0.4} floatIntensity={0.8}>
      <group ref={group} rotation={[0.4, 0, -0.2]}>
        <mesh castShadow receiveShadow>
          <torusGeometry args={[1.1, 0.32, 48, 96]} />
          <meshStandardMaterial
            color="#d4af37"
            metalness={0.95}
            roughness={0.18}
            envMapIntensity={1.4}
          />
        </mesh>
        <mesh position={[0, 0, 0.62]}>
          <sphereGeometry args={[0.22, 32, 32]} />
          <meshPhysicalMaterial
            color="#f5f1e8"
            metalness={0.1}
            roughness={0.05}
            transmission={0.85}
            thickness={0.6}
            envMapIntensity={1.6}
          />
        </mesh>
        <mesh position={[0, 0, -0.62]}>
          <sphereGeometry args={[0.16, 32, 32]} />
          <meshStandardMaterial color="#d4af37" metalness={0.95} roughness={0.2} />
        </mesh>
      </group>
    </Float>
  )
}

function RingOfParticles() {
  const points = useMemo(() => {
    const count = 220
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const gold = new THREE.Color('#e6c85c')
    const soft = new THREE.Color('#b8962e')
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2
      const radius = 2.4 + Math.random() * 1.4
      positions[i * 3] = Math.cos(angle) * radius
      positions[i * 3 + 1] = (Math.random() - 0.5) * 1.6
      positions[i * 3 + 2] = Math.sin(angle) * radius
      const c = i % 2 === 0 ? gold : soft
      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }
    return { positions, colors }
  }, [])

  const ref = useRef<THREE.Points>(null)

  useFrame((state) => {
    if (!ref.current) return
    ref.current.rotation.y = state.clock.elapsedTime * 0.08
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[points.positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[points.colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.035}
        vertexColors
        transparent
        opacity={0.75}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  )
}

export default function HeroScene() {
  return (
    <Canvas
      camera={{ position: [0, 0.4, 4.6], fov: 45 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ width: '100%', height: '100%' }}
    >
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} castShadow />
      <pointLight position={[-3, -2, 3]} intensity={1.4} color="#e6c85c" />
      <pointLight position={[2, 3, -3]} intensity={0.9} color="#ffffff" />

      <Ring />
      <RingOfParticles />
      <Sparkles count={90} scale={[5, 3, 5]} size={2.2} speed={0.35} color="#e6c85c" opacity={0.5} />

      <ContactShadows position={[0, -1.6, 0]} opacity={0.35} scale={6} blur={2.4} far={3} color="#000000" />
    </Canvas>
  )
}