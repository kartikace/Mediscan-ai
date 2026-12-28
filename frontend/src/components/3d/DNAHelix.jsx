import { Canvas, useFrame } from '@react-three/fiber'
import { useRef, Suspense, useMemo } from 'react'
import * as THREE from 'three'
import { Float } from '@react-three/drei'

// Helper function to calculate cylinder orientation between two points
function getCylinderProps(p1, p2) {
  const v1 = new THREE.Vector3(p1[0], p1[1], p1[2])
  const v2 = new THREE.Vector3(p2[0], p2[1], p2[2])
  const dir = new THREE.Vector3().subVectors(v2, v1)
  const len = dir.length()
  dir.normalize()
  const pos = new THREE.Vector3().addVectors(v1, v2).multiplyScalar(0.5)
  const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
  return {
    position: [pos.x, pos.y, pos.z],
    quaternion: [quaternion.x, quaternion.y, quaternion.z, quaternion.w],
    length: len
  }
}

function FloatingParticles({ count = 35 }) {
  const pointsRef = useRef()

  const { positions, speeds, phases } = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const spd = new Float32Array(count)
    const phs = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2
      const r = 0.8 + Math.random() * 2.0 // radius around the helix
      pos[i * 3] = Math.cos(theta) * r
      pos[i * 3 + 1] = (Math.random() - 0.5) * 8.5 // height
      pos[i * 3 + 2] = Math.sin(theta) * r

      spd[i] = 0.08 + Math.random() * 0.15 // rise speed
      phs[i] = Math.random() * Math.PI * 2 // phase shift for wave animation
    }
    return { positions: pos, speeds: spd, phases: phs }
  }, [count])

  useFrame((state) => {
    if (pointsRef.current) {
      const positionsAttr = pointsRef.current.geometry.attributes.position
      const array = positionsAttr.array
      const time = state.clock.getElapsedTime()

      for (let i = 0; i < count; i++) {
        // Rise particles up
        array[i * 3 + 1] += speeds[i] * 0.03

        // Gentle organic side sway (X and Z wave)
        const val = time * 0.6 + phases[i]
        array[i * 3] += Math.sin(val) * 0.003
        array[i * 3 + 2] += Math.cos(val) * 0.003

        // Reset particle if it goes too high
        if (array[i * 3 + 1] > 4.5) {
          array[i * 3 + 1] = -4.5
          // Randomize X and Z position on reset
          const theta = Math.random() * Math.PI * 2
          const r = 0.8 + Math.random() * 2.0
          array[i * 3] = Math.cos(theta) * r
          array[i * 3 + 2] = Math.sin(theta) * r
        }
      }
      positionsAttr.needsUpdate = true
    }
  })

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.07}
        color="#00C896"
        transparent
        opacity={0.65}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

function DNAScene() {
  const groupRef = useRef()

  // Mouse tilt logic
  useFrame((state) => {
    if (groupRef.current) {
      // Gentle continuous spin (DISABLED)
      // groupRef.current.rotation.y = state.clock.getElapsedTime() * 0.4

      // Subtle mouse-follow tilt
      const { x, y } = state.pointer || state.mouse || { x: 0, y: 0 }
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, y * 0.25, 0.05)
      groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, -x * 0.25, 0.05)
    }
  })

  // Pre-calculate full geometry to avoid calculations in the render loop
  const { spheres, backbones, bridges } = useMemo(() => {
    const spheresList = []
    const backbonesList = []
    const bridgesList = []
    const numNodes = 28
    const R = 1.35 // helix radius
    const H = 6.8 // helix height

    // Deterministic base-pair colors
    const bpTypes = [
      { c1: '#0066CC', c2: '#00C896' }, // Blue - Teal
      { c1: '#00C896', c2: '#0066CC' }, // Teal - Blue
      { c1: '#8A2BE2', c2: '#00B4D8' }, // Purple - Light Blue
      { c1: '#00B4D8', c2: '#8A2BE2' }  // Light Blue - Purple
    ]

    const points1 = []
    const points2 = []

    for (let i = 0; i < numNodes; i++) {
      const t = (i / numNodes) * Math.PI * 3.8 // ~2 full turns
      const y = (i / numNodes) * H - (H / 2)
      
      const p1 = [R * Math.cos(t), y, R * Math.sin(t)]
      const p2 = [R * Math.cos(t + Math.PI), y, R * Math.sin(t + Math.PI)]

      points1.push(p1)
      points2.push(p2)

      const bp = bpTypes[i % bpTypes.length]

      // Outer spheres
      spheresList.push({
        position: p1,
        color: bp.c1,
        emissive: bp.c1,
        size: 0.13
      })
      spheresList.push({
        position: p2,
        color: bp.c2,
        emissive: bp.c2,
        size: 0.13
      })

      // Horizontal dual-colored bridges (meeting at central Y-axis: [0, y, 0])
      const mid = [0, y, 0]
      
      const b1 = getCylinderProps(p1, mid)
      bridgesList.push({
        ...b1,
        color: bp.c1,
        emissive: bp.c1
      })

      const b2 = getCylinderProps(p2, mid)
      bridgesList.push({
        ...b2,
        color: bp.c2,
        emissive: bp.c2
      })
    }

    // Connect nodes into two continuous backbones
    for (let i = 0; i < numNodes - 1; i++) {
      // Backbone 1
      const bb1 = getCylinderProps(points1[i], points1[i+1])
      backbonesList.push({
        ...bb1,
        color: '#00C896' // Teal
      })

      // Backbone 2
      const bb2 = getCylinderProps(points2[i], points2[i+1])
      backbonesList.push({
        ...bb2,
        color: '#0066CC' // Blue
      })
    }

    return { spheres: spheresList, backbones: backbonesList, bridges: bridgesList }
  }, [])

  return (
    <group ref={groupRef}>
      {/* 1. Backbones */}
      {backbones.map((bb, i) => (
        <mesh key={`bb-${i}`} position={bb.position} quaternion={bb.quaternion}>
          <cylinderGeometry args={[0.035, 0.035, bb.length, 8]} />
          <meshStandardMaterial
            color={bb.color}
            roughness={0.25}
            metalness={0.75}
          />
        </mesh>
      ))}

      {/* 2. Bridges */}
      {bridges.map((br, i) => (
        <mesh key={`br-${i}`} position={br.position} quaternion={br.quaternion}>
          <cylinderGeometry args={[0.02, 0.02, br.length, 6]} />
          <meshStandardMaterial
            color={br.color}
            emissive={br.emissive}
            emissiveIntensity={0.25}
            roughness={0.3}
            metalness={0.6}
          />
        </mesh>
      ))}

      {/* 3. Spheres */}
      {spheres.map((s, i) => (
        <mesh key={`s-${i}`} position={s.position}>
          <sphereGeometry args={[s.size, 16, 16]} />
          <meshStandardMaterial
            color={s.color}
            emissive={s.emissive}
            emissiveIntensity={0.35}
            roughness={0.15}
            metalness={0.85}
          />
        </mesh>
      ))}

      {/* 4. Bioluminescent background dust */}
      <FloatingParticles count={40} />
    </group>
  )
}

// Fallback for non-WebGL devices
function DNAFallback() {
  return (
    <div style={{
      width: '100%', height: '100%',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div className="spin-slow" style={{ fontSize: '4rem' }}>🧬</div>
    </div>
  )
}

export default function DNAHelix({ height = 400 }) {
  return (
    <div style={{ width: '100%', height, position: 'relative' }}>
      <Suspense fallback={<DNAFallback />}>
        <Canvas 
          camera={{ position: [0, 0, 7.5], fov: 55 }}
          dpr={[1, 1.5]}
          frameloop="demand"
          gl={{ 
            antialias: true, 
            powerPreference: 'low-power',
            stencil: false,
            depth: true,
            alpha: true,
            preserveDrawingBuffer: false,
          }}
          onCreated={({ gl }) => {
            gl.setClearAlpha(0)
          }}
        >
          <ambientLight intensity={0.45} />
          <pointLight position={[6, 8, 5]} color="#00C896" intensity={2.5} />
          <pointLight position={[-6, -8, -5]} color="#0066CC" intensity={2.0} />
          <pointLight position={[0, 0, 5]} color="#ffffff" intensity={0.8} />
          
          <Float speed={2.2} rotationIntensity={0} floatIntensity={0.65}>
            <DNAScene />
          </Float>
        </Canvas>
      </Suspense>
    </div>
  )
}
