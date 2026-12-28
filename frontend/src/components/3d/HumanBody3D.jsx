import { useRef, useState, useMemo, Suspense, useEffect } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { 
  OrbitControls, 
  PerspectiveCamera, 
  Float, 
  Html, 
  ContactShadows, 
  MeshDistortMaterial,
  Points,
  PointMaterial
} from '@react-three/drei'
import * as THREE from 'three'
import { motion, AnimatePresence } from 'framer-motion'

// Procedural Body Parts Positions
const ORGANS = [
  { name: 'Brain', pos: [0, 0.7, 0.02], color: '#FF6B9D', info: 'Mental Health & Cognitive Function' },
  { name: 'Heart', pos: [-0.05, 0.35, 0.08], color: '#FF3B4E', info: 'Cardiovascular Status' },
  { name: 'Lungs', pos: [0, 0.35, 0.05], color: '#00B4D8', info: 'Respiratory Efficiency' },
  { name: 'Liver', pos: [-0.08, 0.15, 0.08], color: '#FFB74D', info: 'Metabolic & Hepatic Health' },
  { name: 'Stomach', pos: [0.05, 0.15, 0.08], color: '#00E676', info: 'Digestive & Nutrition' },
  { name: 'Kidneys', pos: [0, 0.05, -0.05], color: '#7B61FF', info: 'Renal Function' },
]

function OrganNode({ organ, active, onClick }) {
  const meshRef = useRef()
  const [hovered, setHover] = useState(false)

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    if (meshRef.current) {
      meshRef.current.scale.setScalar(1 + Math.sin(t * 3) * 0.05)
      meshRef.current.position.y = organ.pos[1] + Math.sin(t * 2 + organ.pos[0]) * 0.005
    }
  })

  return (
    <group position={organ.pos}>
      <mesh 
        ref={meshRef}
        onClick={(e) => { e.stopPropagation(); onClick(organ) }}
        onPointerOver={() => setHover(true)}
        onPointerOut={() => setHover(false)}
      >
        <sphereGeometry args={[0.03, 32, 32]} />
        <meshStandardMaterial 
          color={hovered || active ? organ.color : '#444'} 
          emissive={organ.color}
          emissiveIntensity={hovered || active ? 3 : 0.8}
          transparent
          opacity={1}
        />
      </mesh>
      
      {(hovered || active) && (
        <Html distanceFactor={5} position={[0, 0.08, 0]}>
          <div style={{
            background: 'rgba(0,0,0,0.9)',
            backdropFilter: 'blur(10px)',
            color: 'white',
            padding: '10px 14px',
            borderRadius: '10px',
            border: `1px solid ${organ.color}`,
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
            boxShadow: `0 0 20px ${organ.color}55`,
            fontFamily: 'var(--font-head)',
            fontSize: '13px',
            zIndex: 100
          }}>
            <strong style={{ color: organ.color, display: 'block', marginBottom: 2 }}>{organ.name}</strong>
            <div style={{ fontSize: '11px', opacity: 0.8 }}>{organ.info}</div>
          </div>
        </Html>
      )}
    </group>
  )
}

// 100% Procedural Humanoid built with code
function ProceduralHuman({ viewMode }) {
  const group = useRef()
  
  // Create a point cloud for the "Scanning" effect
  const points = useMemo(() => {
    const p = []
    const count = 3000
    for (let i = 0; i < count; i++) {
      // Create a humanoid shape using random points within bounds
      const y = (Math.random() - 0.5) * 2 // -1 to 1
      const radius = Math.cos(y * 1.5) * 0.3 + 0.1 // taper for head and legs
      const angle = Math.random() * Math.PI * 2
      p.push(Math.cos(angle) * radius, y, Math.sin(angle) * radius)
    }
    return new Float32Array(p)
  }, [])

  useFrame((state) => {
    if (group.current) {
      group.current.rotation.y = state.clock.getElapsedTime() * 0.2
    }
  })

  return (
    <group ref={group}>
      {/* Body Parts - Procedural Mesh */}
      <group scale={1.2}>
        {/* Torso */}
        <mesh position={[0, 0.2, 0]}>
          <capsuleGeometry args={[0.2, 0.4, 4, 16]} />
          <meshStandardMaterial color="#00D4AA" transparent opacity={viewMode === 'solid' ? 0.2 : 0.05} wireframe={viewMode === 'wireframe'} />
        </mesh>
        {/* Head */}
        <mesh position={[0, 0.7, 0]}>
          <sphereGeometry args={[0.12, 32, 32]} />
          <meshStandardMaterial color="#00D4AA" transparent opacity={viewMode === 'solid' ? 0.3 : 0.05} wireframe={viewMode === 'wireframe'} />
        </mesh>
        {/* Limbs */}
        <mesh position={[-0.25, 0.2, 0]} rotation={[0, 0, 0.2]}>
          <capsuleGeometry args={[0.06, 0.5, 4, 8]} />
          <meshStandardMaterial color="#00D4AA" transparent opacity={0.1} />
        </mesh>
        <mesh position={[0.25, 0.2, 0]} rotation={[0, 0, -0.2]}>
          <capsuleGeometry args={[0.06, 0.5, 4, 8]} />
          <meshStandardMaterial color="#00D4AA" transparent opacity={0.1} />
        </mesh>
        <mesh position={[-0.1, -0.4, 0]}>
          <capsuleGeometry args={[0.08, 0.6, 4, 8]} />
          <meshStandardMaterial color="#00D4AA" transparent opacity={0.1} />
        </mesh>
        <mesh position={[0.1, -0.4, 0]}>
          <capsuleGeometry args={[0.08, 0.6, 4, 8]} />
          <meshStandardMaterial color="#00D4AA" transparent opacity={0.1} />
        </mesh>
      </group>

      {/* Scanning Point Cloud */}
      {viewMode === 'points' && (
        <Points positions={points} stride={3}>
          <PointMaterial transparent color="#00D4AA" size={0.015} sizeAttenuation={true} depthWrite={false} blending={THREE.AdditiveBlending} />
        </Points>
      )}

      {/* Organs */}
      {ORGANS.map((organ) => (
        <OrganNode 
          key={organ.name} 
          organ={organ} 
          active={false}
          onClick={() => {}}
        />
      ))}
    </group>
  )
}

function MainScene({ viewMode, activeOrgan, setActiveOrgan }) {
  return (
    <>
      <ProceduralHuman viewMode={viewMode} />
      
      {/* Floating Rings */}
      <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
        <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.6, 0.005, 16, 100]} />
          <meshStandardMaterial color="#00D4AA" emissive="#00D4AA" emissiveIntensity={2} transparent opacity={0.5} />
        </mesh>
      </Float>

      <ContactShadows position={[0, -1, 0]} opacity={0.4} scale={10} blur={2} far={4.5} />
    </>
  )
}

export default function HumanBody3D() {
  const [viewMode, setViewMode] = useState('solid') 
  const [activeOrgan, setActiveOrgan] = useState(null)

  return (
    <div className="glass" style={{ width: '100%', height: '500px', position: 'relative', overflow: 'hidden', borderRadius: '16px', background: '#050A15' }}>
      {/* Controls Overlay */}
      <div style={{ position: 'absolute', top: 20, left: 20, zIndex: 10, display: 'flex', gap: 8 }}>
        {['solid', 'wireframe', 'points'].map(mode => (
          <button 
            key={mode}
            onClick={() => setViewMode(mode)}
            style={{
              background: viewMode === mode ? 'var(--teal)' : 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: viewMode === mode ? 'white' : '#aaa',
              padding: '6px 14px',
              borderRadius: '8px',
              fontSize: '11px',
              cursor: 'pointer',
              textTransform: 'uppercase',
              fontWeight: 'bold',
              transition: 'all 0.2s'
            }}
          >
            {mode}
          </button>
        ))}
      </div>

      <Canvas 
        shadows
        camera={{ position: [0, 0, 3], fov: 45 }}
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
        <Suspense fallback={null}>
          <ambientLight intensity={0.5} />
          <pointLight position={[10, 10, 10]} intensity={1.5} color="#00D4AA" />
          <MainScene viewMode={viewMode} activeOrgan={activeOrgan} setActiveOrgan={setActiveOrgan} />
          <OrbitControls enablePan={false} minDistance={2} maxDistance={5} />
        </Suspense>
      </Canvas>

      <div style={{ position: 'absolute', bottom: 20, right: 20, textAlign: 'right', pointerEvents: 'none' }}>
        <h4 className="font-head" style={{ margin: 0, fontSize: '16px', color: 'var(--teal)', letterSpacing: '1px' }}>SYSTEM DIAGNOSTIC</h4>
        <p className="font-mono" style={{ margin: 0, fontSize: '10px', color: 'var(--gray)', opacity: 0.7 }}>PROURAL_SCAN_V2 // OFFLINE_MODE</p>
      </div>
    </div>
  )
}
