import { Canvas, useFrame } from '@react-three/fiber'
import { useRef, Suspense, useMemo } from 'react'
import * as THREE from 'three'
import { Sparkles, Float, Sphere } from '@react-three/drei'

const DIMENSIONS = ['Cardio', 'Metabolic', 'Renal', 'Hepatic', 'Immunity', 'Hormonal', 'Mental', 'Nutrition']

function HolographicRadar({ values }) {
  const meshRef = useRef()
  const outlineRef = useRef()

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    if (meshRef.current) {
      meshRef.current.rotation.y = t * 0.15
      meshRef.current.position.y = Math.sin(t * 1.5) * 0.1
    }
  })

  const { shape, spokes, rings, points } = useMemo(() => {
    const n = DIMENSIONS.length
    const pts = values.map((v, i) => {
      const angle = (i / n) * Math.PI * 2 - Math.PI / 2
      const r = (v / 100) * 2.8
      return new THREE.Vector3(Math.cos(angle) * r, 0, Math.sin(angle) * r)
    })

    const shape = new THREE.Shape()
    pts.forEach((p, i) => {
      if (i === 0) shape.moveTo(p.x, p.z)
      else shape.lineTo(p.x, p.z)
    })
    shape.closePath()

    const spokes = DIMENSIONS.map((_, i) => {
      const angle = (i / n) * Math.PI * 2 - Math.PI / 2
      const x = Math.cos(angle) * 3.0
      const z = Math.sin(angle) * 3.0
      return new Float32Array([0, 0, 0, x, 0, z])
    })

    const rings = [0.5, 1, 1.5, 2, 2.5, 3.0].map(r => {
      const ringPts = []
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * Math.PI * 2
        ringPts.push(Math.cos(a) * r, 0, Math.sin(a) * r)
      }
      return new Float32Array(ringPts)
    })

    return { shape, spokes, rings, points: pts }
  }, [values])

  return (
    <group ref={meshRef}>
      <Float speed={2} rotationIntensity={0.2} floatIntensity={0.5}>
        
        {/* Main glowing shape */}
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <shapeGeometry args={[shape]} />
          <meshPhysicalMaterial 
            color="#00D4AA" 
            emissive="#00D4AA" 
            emissiveIntensity={0.6} 
            transparent 
            opacity={0.3} 
            roughness={0.1}
            metalness={0.8}
            side={THREE.DoubleSide} 
          />
        </mesh>

        {/* Wireframe outline of the shape */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} ref={outlineRef}>
          <shapeGeometry args={[shape]} />
          <meshBasicMaterial color="#00FFCC" wireframe transparent opacity={0.6} />
        </mesh>

        {/* Data points (glowing orbs at vertices) */}
        {points.map((p, i) => (
          <Sphere key={i} args={[0.08, 16, 16]} position={p}>
            <meshStandardMaterial color="#FFF" emissive="#00D4AA" emissiveIntensity={2} />
          </Sphere>
        ))}

        {/* Radar spokes */}
        {spokes.map((pos, i) => (
          <line key={`spoke-${i}`}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[pos, 3]} />
            </bufferGeometry>
            <lineBasicMaterial color="#00D4AA" opacity={0.2} transparent />
          </line>
        ))}
        
        {/* Radar rings */}
        {rings.map((pos, i) => (
          <line key={`ring-${i}`}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[pos, 3]} />
            </bufferGeometry>
            <lineBasicMaterial color="#0F2040" opacity={0.15} transparent />
          </line>
        ))}

        {/* Core center point */}
        <Sphere args={[0.1, 16, 16]} position={[0,0,0]}>
          <meshStandardMaterial color="#00D4AA" emissive="#00D4AA" emissiveIntensity={1.5} />
        </Sphere>

        <Sparkles count={50} scale={6} size={2} speed={0.4} opacity={0.6} color="#00D4AA" />
      </Float>
    </group>
  )
}

export default function HealthRadar3D({ values = [70, 65, 85, 80, 75, 70, 80, 60] }) {
  return (
    <div style={{ width: '100%', height: 350, background: 'radial-gradient(circle at center, rgba(0, 212, 170, 0.03) 0%, transparent 70%)', borderRadius: 20 }}>
      <Suspense fallback={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--teal)', fontFamily: 'var(--font-head)' }}>
          <div className="pulse">Initializing Neural Radar...</div>
        </div>
      }>
        <Canvas 
          shadows
          camera={{ position: [0, 4, 6], fov: 50 }}
          dpr={[1, 1.5]}
          gl={{ 
            antialias: true, 
            powerPreference: 'high-performance',
            alpha: true,
            stencil: false,
            preserveDrawingBuffer: false,
          }}
          frameloop="demand"
        >
          <ambientLight intensity={0.5} />
          <pointLight color="#00D4AA" position={[0, 5, 0]} intensity={3} distance={10} />
          <pointLight color="#00FFCC" position={[5, 2, 5]} intensity={1.5} />
          <pointLight color="#3b82f6" position={[-5, -2, -5]} intensity={1.5} />
          
          <HolographicRadar values={values} />
        </Canvas>
      </Suspense>
    </div>
  )
}
