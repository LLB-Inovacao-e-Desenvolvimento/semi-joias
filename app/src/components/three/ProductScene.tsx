import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Sparkles } from '@react-three/drei'
import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import type { Product } from '@/types'
import {
  PRODUCT_3D_CONFIG as CFG,
  clamp,
  easeOutCubic,
  lerp,
  type Driver,
} from './Product3DConfig'

const GOLD = '#d4af37'
const SILVER = '#c9ccd1'

function GoldMaterial({ metal = GOLD }: { metal?: string }) {
  return <meshStandardMaterial color={metal} metalness={0.95} roughness={0.18} envMapIntensity={1.5} />
}

function Gem({ size = 0.18, color = '#f5f1e8', position = [0, 0, 0] as [number, number, number] }) {
  return (
    <mesh position={position}>
      <sphereGeometry args={[size, 32, 32]} />
      <meshPhysicalMaterial
        color={color}
        metalness={0.1}
        roughness={0.05}
        transmission={0.85}
        thickness={0.6}
        envMapIntensity={1.6}
      />
    </mesh>
  )
}

function Ring({ flat = false, gem = true }: { flat?: boolean; gem?: boolean }) {
  return (
    <group rotation={[0.45, 0, -0.15]}>
      <mesh>
        <torusGeometry args={[flat ? 1.15 : 1.05, flat ? 0.14 : 0.26, 40, 80]} />
        <GoldMaterial />
      </mesh>
      {gem && <Gem position={[0, 0, flat ? 0.24 : 0.4]} />}
      <mesh position={[0, 0, flat ? -0.24 : -0.4]}>
        <sphereGeometry args={[flat ? 0.09 : 0.14, 24, 24]} />
        <GoldMaterial />
      </mesh>
    </group>
  )
}

function Earrings() {
  return (
    <group rotation={[0.2, 0, 0]}>
      {[-1.1, 1.1].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.9, 0]}>
            <torusGeometry args={[0.28, 0.09, 24, 48]} />
            <GoldMaterial />
          </mesh>
          <mesh position={[0, -0.7, 0]}>
            <torusGeometry args={[0.5, 0.07, 24, 48]} />
            <GoldMaterial />
          </mesh>
          <mesh position={[0, -0.5, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.8, 12]} />
            <GoldMaterial />
          </mesh>
          <Gem size={0.14} position={[0, -1.15, 0]} />
        </group>
      ))}
    </group>
  )
}

function Necklace({ pendant = 'gem' }: { pendant?: string }) {
  return (
    <group rotation={[0.35, 0, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.05, 0.035, 16, 64, Math.PI * 1.45]} />
        <GoldMaterial />
      </mesh>
      <group position={[0, -1.05, 0]}>
        {pendant === 'heart' ? (
          <>
            <mesh>
              <sphereGeometry args={[0.3, 32, 32]} />
              <meshPhysicalMaterial
                color="#f5f1e8"
                metalness={0.1}
                roughness={0.05}
                transmission={0.85}
                thickness={0.5}
                envMapIntensity={1.6}
              />
            </mesh>
            <mesh position={[0, 0, 0.22]}>
              <torusGeometry args={[0.14, 0.03, 16, 32]} />
              <GoldMaterial />
            </mesh>
          </>
        ) : (
          <>
            <mesh>
              <octahedronGeometry args={[0.34, 0]} />
              <meshPhysicalMaterial
                color="#f5f1e8"
                metalness={0.1}
                roughness={0.05}
                transmission={0.85}
                thickness={0.5}
                envMapIntensity={1.6}
              />
            </mesh>
            <mesh position={[0, 0.5, 0]}>
              <sphereGeometry args={[0.05, 12, 12]} />
              <GoldMaterial />
            </mesh>
          </>
        )}
      </group>
    </group>
  )
}

function Bracelet({ thin = false }: { thin?: boolean }) {
  return (
    <group rotation={[0.5, 0, -0.2]}>
      <mesh>
        <torusGeometry args={[1, thin ? 0.05 : 0.11, 24, 72]} />
        <GoldMaterial metal={thin ? GOLD : SILVER} />
      </mesh>
      {!thin && <Gem size={0.13} position={[0, 0, 0.28]} />}
    </group>
  )
}

function Set() {
  return (
    <group rotation={[0.35, 0, 0]}>
      <group position={[-1.05, 0.7, 0]} rotation={[0.4, 0, -0.2]}>
        <mesh>
          <torusGeometry args={[0.5, 0.12, 24, 48]} />
          <GoldMaterial />
        </mesh>
        <Gem size={0.1} position={[0, 0, 0.22]} />
      </group>
      <group position={[1.05, -0.2, 0]} rotation={[0.3, 0, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.55, 0.025, 12, 48, Math.PI * 1.4]} />
          <GoldMaterial />
        </mesh>
        <Gem size={0.12} position={[0, -0.55, 0]} />
      </group>
    </group>
  )
}

function Perfume({ color = '#e6c85c' }: { color?: string }) {
  return (
    <group rotation={[0.15, 0, 0]}>
      <group position={[0, -0.55, 0]}>
        <mesh>
          <boxGeometry args={[0.9, 1.15, 0.62]} />
          <meshPhysicalMaterial
            color={color}
            metalness={0}
            roughness={0.05}
            transmission={0.7}
            thickness={1.2}
            envMapIntensity={1.4}
          />
        </mesh>
        <mesh position={[0, 0.62, 0]}>
          <boxGeometry args={[0.5, 0.12, 0.3]} />
          <GoldMaterial />
        </mesh>
        <mesh position={[0, 0.75, 0]}>
          <sphereGeometry args={[0.09, 16, 16]} />
          <GoldMaterial />
        </mesh>
        <mesh position={[0.47, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.34, 0.8]} />
          <meshStandardMaterial color="#f5f1e8" metalness={0.3} roughness={0.4} />
        </mesh>
      </group>
    </group>
  )
}

function ProductModel({ product }: { product: Product }) {
  const sub = product.subcategory
  if (product.category === 'perfumes') return <Perfume color="#e6c85c" />
  if (sub === 'aneis') return <Ring />
  if (sub === 'aliancas') return <Ring flat gem={false} />
  if (sub === 'brincos') return <Earrings />
  if (sub === 'colares') return <Necklace />
  if (sub === 'pingentes') return <Necklace pendant="heart" />
  if (sub === 'pulseiras') return <Bracelet thin={product.sku.includes('18k')} />
  if (sub === 'conjuntos') return <Set />
  return <Ring />
}

interface ProductRigProps {
  product: Product
  driver: React.RefObject<Driver>
}

function ProductRig({ product, driver }: ProductRigProps) {
  const group = useRef<Group>(null)
  const shadow = useRef<Group>(null)
  const stateRef = useRef({
    y: CFG.initialY,
    x: 0,
    rot: CFG.initialRotation,
    tilt: 0,
    scale: 1,
    idle: 0,
    time: 0,
  })

  useFrame((root, delta) => {
    const d = driver.current
    const py = clamp(d.py, 0, 1)
    const px = clamp(d.px, 0, 1)
    const rise = easeOutCubic(py)
    const reveal = easeOutCubic(px)
    const s = stateRef.current
    s.time += delta

    const targetY = lerp(CFG.initialY, CFG.heroY, rise)
    const targetX = CFG.heroX * rise + CFG.detailsX * reveal
    const targetScale = lerp(CFG.introScale, 1, rise) * lerp(1, CFG.scaleAtDetails, reveal)
    const targetTilt = CFG.tiltTotal * rise
    const k = 1 - Math.exp(-7 * delta)

    s.y += (targetY - s.y) * k
    s.x += (targetX - s.x) * k
    s.scale += (targetScale - s.scale) * k
    s.tilt += (targetTilt - s.tilt) * k
    s.idle = py >= 0.98 ? s.idle + delta * CFG.idleSpeed * lerp(1, 0.5, px) : 0
    s.rot += (CFG.initialRotation + CFG.rotationTotal * rise + s.idle - s.rot) * k

    const raised = py >= 0.98 ? 1 : 0
    const floatY = Math.sin(s.time * 2) * CFG.floatAmplitude * raised
    const wobble = Math.sin(s.time * 1.2) * 0.03 * raised
    const parallax = 1 - px
    const pTilt = root.pointer.y * 0.12 * parallax
    const pRot = root.pointer.x * 0.15 * parallax

    const g = group.current
    if (g) {
      g.position.set(s.x, s.y + floatY, 0)
      g.rotation.set(s.tilt + pTilt + wobble, s.rot + pRot, 0)
      g.scale.setScalar(s.scale)
    }
    const sh = shadow.current
    if (sh) sh.position.x = s.x
  })

  return (
    <group>
      <group ref={group}>
        <ProductModel product={product} />
      </group>
      <mesh position={[0, CFG.floorY + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.7, 48]} />
        <meshBasicMaterial color="#d4af37" transparent opacity={0.1} depthWrite={false} />
      </mesh>
      <mesh position={[0, CFG.floorY + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.95, 48]} />
        <meshBasicMaterial color="#fff3c4" transparent opacity={0.18} depthWrite={false} />
      </mesh>
      <group ref={shadow}>
        <ContactShadows
          position={[0, CFG.floorY, 0]}
          opacity={0.35}
          scale={5}
          blur={2.2}
          far={3}
          color="#000000"
        />
      </group>
    </group>
  )
}

export default function ProductScene({ product, driver }: ProductRigProps) {
  const sparkle = useMemo(() => ({ color: '#e6c85c', opacity: 0.45 }), [])
  return (
    <Canvas
      camera={{ position: [0, 0.3, 3.6], fov: 45 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ width: '100%', height: '100%' }}
    >
      <ambientLight intensity={0.45} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} />
      <pointLight position={[-3, -2, 3]} intensity={1.2} color="#e6c85c" />
      <pointLight position={[2, 3, -3]} intensity={0.8} color="#ffffff" />

      <Sparkles
        count={90}
        scale={[4, 2.5, 4]}
        size={2.2}
        speed={0.35}
        opacity={0.55}
        color={sparkle.color}
      />

      <ProductRig product={product} driver={driver} />
    </Canvas>
  )
}