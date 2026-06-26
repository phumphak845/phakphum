import React, { useRef, useState, useEffect, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Billboard, Html, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { KeyBindings } from '../types';
import { audioManager } from '../utils/audio';

// Custom interface for the 3D Game Scene
interface GameScene3DProps {
  keyBindings: KeyBindings;
  isPaused: boolean;
  isDead: boolean;
  isWon?: boolean;
  setIsWon?: React.Dispatch<React.SetStateAction<boolean>>;
  hp: number;
  setHp: React.Dispatch<React.SetStateAction<number>>;
  score: number;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  distance: number;
  setDistance: React.Dispatch<React.SetStateAction<number>>;
  dashCooldown: number;
  setDashCooldown: React.Dispatch<React.SetStateAction<number>>;
  collectedMasks: number;
  setCollectedMasks: React.Dispatch<React.SetStateAction<number>>;
  collectedBells: number;
  setCollectedBells: React.Dispatch<React.SetStateAction<number>>;
  collectedRice: number;
  setCollectedRice: React.Dispatch<React.SetStateAction<number>>;
  setIsDead: React.Dispatch<React.SetStateAction<boolean>>;
}

// Global mutable game state so sub-components can access player coords & trigger particle effects instantly
interface GameParticle {
  id: number;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

const globalGameState = {
  playerPos: new THREE.Vector3(0, 0, 0),
  playerState: 'IDLE', // IDLE, WALK, ATTACK, DANCE
  facingLeft: false,
  isDashing: false,
  invincibleTimer: 0,
  dashActive: false,
  danceActive: false,
  defeatedGhosts: 0,
  triggerParticles: (pos: THREE.Vector3, color: string, count: number) => {},
  triggerDamageFlash: () => {},
};

// 3D Loading Fallback
function GameLoading3D() {
  return (
    <Html center>
      <div className="flex flex-col items-center justify-center bg-black/80 p-6 rounded-2xl border border-red-900/40 backdrop-blur-md min-w-[200px]">
        <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="font-kanit text-zinc-200 text-sm tracking-widest uppercase animate-pulse">
          กำลังดาวน์โหลดแผนที่...
        </p>
        <p className="font-mono text-[10px] text-zinc-500 mt-1 uppercase">Loading 3D World...</p>
      </div>
    </Html>
  );
}

// Tiled Ground Component
function Ground() {
  // Try loading a high quality tileable dark concrete/stone texture. Falls back gracefully if needed
  const groundTexture = useTexture('https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&q=80&w=256');

  useEffect(() => {
    if (groundTexture) {
      groundTexture.wrapS = THREE.RepeatWrapping;
      groundTexture.wrapT = THREE.RepeatWrapping;
      groundTexture.repeat.set(16, 16); // High tiling rate for detailed density
      groundTexture.minFilter = THREE.LinearMipmapLinearFilter;
      groundTexture.magFilter = THREE.LinearFilter;
    }
  }, [groundTexture]);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
      <planeGeometry args={[50, 50]} />
      <meshStandardMaterial 
        map={groundTexture} 
        roughness={0.85} 
        metalness={0.15} 
        color="#161211" // Dark charcoal/ritual soil red-tinted color to replace the forest green grass
      />
    </mesh>
  );
}

// Decorative Props (Trees, Rocks, Lanterns)
function Environment() {
  // Generate pseudo-random positions for trees and rocks
  const items = useRef<{ type: 'tree' | 'rock' | 'lantern'; pos: [number, number, number]; scale: number; color?: string }[]>([]);

  if (items.current.length === 0) {
    // Generate 15 trees
    for (let i = 0; i < 15; i++) {
      const x = (Math.random() - 0.5) * 44;
      const z = (Math.random() - 0.5) * 44;
      // Don't place too close to center spawn
      if (Math.sqrt(x*x + z*z) > 4) {
        items.current.push({
          type: 'tree',
          pos: [x, 0, z],
          scale: Math.random() * 0.6 + 0.8,
        });
      }
    }
    // Generate 12 rocks
    for (let i = 0; i < 12; i++) {
      const x = (Math.random() - 0.5) * 44;
      const z = (Math.random() - 0.5) * 44;
      if (Math.sqrt(x*x + z*z) > 4) {
        items.current.push({
          type: 'rock',
          pos: [x, 0, z],
          scale: Math.random() * 0.4 + 0.4,
        });
      }
    }
    // Generate 6 glowing boundary lanterns
    const boundaryLanterns: [number, number][] = [
      [-24, -24], [24, -24], [-24, 24], [24, 24], [0, -24], [0, 24]
    ];
    boundaryLanterns.forEach(([x, z]) => {
      items.current.push({
        type: 'lantern',
        pos: [x, 0, z],
        scale: 1.0,
      });
    });
  }

  return (
    <group>
      {/* Dark Forest Fog atmosphere */}
      <gridHelper args={[50, 25, '#3b0712', '#111827']} position={[0, 0.01, 0]} />
      
      {/* Outer ritual boundaries */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <planeGeometry args={[51, 51]} />
        <meshBasicMaterial color="#4c0519" wireframe />
      </mesh>

      {items.current.map((item, idx) => {
        if (item.type === 'tree') {
          return (
            <group key={idx} position={item.pos}>
              {/* Trunk */}
              <mesh position={[0, 0.5 * item.scale, 0]}>
                <cylinderGeometry args={[0.15, 0.25, 1 * item.scale, 8]} />
                <meshStandardMaterial color="#451a03" roughness={0.9} />
              </mesh>
              {/* Leaves (Cone) */}
              <mesh position={[0, 1.2 * item.scale, 0]}>
                <coneGeometry args={[0.8 * item.scale, 1.8 * item.scale, 6]} />
                <meshStandardMaterial color="#064e3b" roughness={0.8} />
              </mesh>
            </group>
          );
        } else if (item.type === 'rock') {
          return (
            <mesh key={idx} position={[item.pos[0], 0.2 * item.scale, item.pos[2]]} scale={[item.scale * 1.3, item.scale, item.scale]}>
              <dodecahedronGeometry args={[0.5, 1]} />
              <meshStandardMaterial color="#374151" roughness={0.9} />
            </mesh>
          );
        } else {
          // Boundary Glowing Lantern (Phaya Naka styled columns)
          return (
            <group key={idx} position={item.pos}>
              {/* Pillar */}
              <mesh position={[0, 0.9, 0]}>
                <cylinderGeometry args={[0.12, 0.16, 1.8, 6]} />
                <meshStandardMaterial color="#27272a" metalness={0.5} roughness={0.4} />
              </mesh>
              {/* Flame holder */}
              <mesh position={[0, 1.9, 0]}>
                <sphereGeometry args={[0.2, 8, 8]} />
                <meshStandardMaterial color="#ef4444" emissive="#7f1d1d" />
              </mesh>
              {/* Red glowing core */}
              <pointLight position={[0, 2.0, 0]} distance={6} intensity={2.0} color="#f43f5e" />
            </group>
          );
        }
      })}
    </group>
  );
}

// Particle System Renderer (Renders sparks and visual impacts)
function ParticleSystem() {
  const [particles, setParticles] = useState<GameParticle[]>([]);
  const idCounter = useRef(0);

  useEffect(() => {
    // Expose particle triggering capability to the global state
    globalGameState.triggerParticles = (pos: THREE.Vector3, color: string, count: number) => {
      const newParticles: GameParticle[] = [];
      for (let i = 0; i < count; i++) {
        newParticles.push({
          id: idCounter.current++,
          position: pos.clone(),
          velocity: new THREE.Vector3(
            (Math.random() - 0.5) * 5,
            Math.random() * 4 + 1,
            (Math.random() - 0.5) * 5
          ),
          color,
          size: Math.random() * 0.15 + 0.08,
          life: 0,
          maxLife: Math.random() * 0.4 + 0.3, // lives for 0.3 to 0.7 seconds
        });
      }
      setParticles(prev => [...prev, ...newParticles]);
    };
  }, []);

  useFrame((state, delta) => {
    if (particles.length === 0) return;

    // Filter and update particle coordinates
    setParticles(prev =>
      prev
        .map(p => {
          const nextPos = p.position.clone().addScaledVector(p.velocity, delta);
          // Apply gravity
          p.velocity.y -= 9.8 * delta;
          return {
            ...p,
            position: nextPos,
            life: p.life + delta,
          };
        })
        .filter(p => p.life < p.maxLife)
    );
  });

  return (
    <group>
      {particles.map(p => (
        <mesh key={p.id} position={p.position}>
          <boxGeometry args={[p.size, p.size, p.size]} />
          <meshBasicMaterial
            color={p.color}
            transparent
            opacity={1.0 - p.life / p.maxLife}
          />
        </mesh>
      ))}
    </group>
  );
}

// Interactive Collectibles Manager
function CollectiblesManager({
  score,
  setScore,
  collectedMasks,
  setCollectedMasks,
  collectedBells,
  setCollectedBells,
  collectedRice,
  setCollectedRice,
  hp,
  setHp,
}: {
  score: number;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  collectedMasks: number;
  setCollectedMasks: React.Dispatch<React.SetStateAction<number>>;
  collectedBells: number;
  setCollectedBells: React.Dispatch<React.SetStateAction<number>>;
  collectedRice: number;
  setCollectedRice: React.Dispatch<React.SetStateAction<number>>;
  hp: number;
  setHp: React.Dispatch<React.SetStateAction<number>>;
}) {
  const [items, setItems] = useState<{ id: number; type: 'mask' | 'bell' | 'rice'; pos: THREE.Vector3; pulseOffset: number }[]>([]);
  const idCounter = useRef(100);
  const spawnTimer = useRef(3.5);

  // Load red mask texture
  const maskTexture = useTexture('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439981/item_a371ol.png');

  useEffect(() => {
    if (maskTexture) {
      maskTexture.minFilter = THREE.NearestFilter;
      maskTexture.magFilter = THREE.NearestFilter;
    }
  }, [maskTexture]);

  // Spawn 10 collectibles initially
  useEffect(() => {
    const initialItems = [];
    const types: ('mask' | 'bell' | 'rice')[] = ['mask', 'mask', 'mask', 'bell', 'bell', 'bell', 'bell', 'rice', 'rice', 'rice'];
    for (let i = 0; i < 10; i++) {
      initialItems.push({
        id: i,
        type: types[i % types.length],
        pos: new THREE.Vector3(
          (Math.random() - 0.5) * 40,
          0.4,
          (Math.random() - 0.5) * 40
        ),
        pulseOffset: Math.random() * Math.PI * 2,
      });
    }
    setItems(initialItems);
  }, []);

  useFrame((state, delta) => {
    const time = state.clock.getElapsedTime();
    const playerPos = globalGameState.playerPos;

    // Handle dynamic sky spawning (every 3-5 seconds, a new red mask/rice item falls from the sky!)
    spawnTimer.current -= delta;
    if (spawnTimer.current <= 0) {
      spawnTimer.current = Math.random() * 2.0 + 3.0; // 3 to 5 seconds
      const isRice = Math.random() < 0.35;
      const type = isRice ? 'rice' : 'mask'; // Prefer spawning masks to heal player
      setItems(prev => [
        ...prev,
        {
          id: idCounter.current++,
          type,
          pos: new THREE.Vector3(
            (Math.random() - 0.5) * 44,
            12.0, // High up in the air
            (Math.random() - 0.5) * 44
          ),
          pulseOffset: Math.random() * Math.PI * 2,
        }
      ]);
    }

    setItems(prev => {
      const nextItems: { id: number; type: 'mask' | 'bell' | 'rice'; pos: THREE.Vector3; pulseOffset: number }[] = [];

      for (let item of prev) {
        // Apply gravity to falling items
        const updatedPos = item.pos.clone();
        if (updatedPos.y > 0.4) {
          updatedPos.y = Math.max(0.4, updatedPos.y - 4.5 * delta);
        }

        const dist = playerPos.distanceTo(updatedPos);
        if (dist < 1.3) {
          // Trigger audio and reward points
          audioManager.playCollect();

          // Spawn sparkly celebration particles
          let particleColor = '#ef4444'; // Red for masks
          if (item.type === 'bell') {
            particleColor = '#fbbf24'; // Yellow for bell
            setScore(s => s + 50);
            setCollectedBells(b => b + 1);
          } else if (item.type === 'rice') {
            particleColor = '#22c55e'; // Green for rice
            setHp(h => Math.min(100, h + 15));
            setCollectedRice(r => r + 1);
          } else {
            // Mask item: heals +20% (replenishing 1 of 5 lives/power points)
            setHp(h => Math.min(100, h + 20));
            setScore(s => s + 100);
            setCollectedMasks(m => m + 1);
          }

          globalGameState.triggerParticles(updatedPos, particleColor, 12);
          
          // Remove the item from list instead of respawning it, since we have a dynamic spawner!
          continue;
        }

        nextItems.push({
          ...item,
          pos: updatedPos
        });
      }

      // Keep maximum 20 items to avoid crowding
      if (nextItems.length > 20) {
        return nextItems.slice(nextItems.length - 20);
      }
      return nextItems;
    });
  });

  return (
    <group>
      {items.map(item => {
        const actualY = item.pos.y > 0.4 ? item.pos.y : 0.4 + Math.sin(THREE.MathUtils.clamp(Date.now() * 0.003 + item.pulseOffset, 0, 1000000)) * 0.12;
        const emoji = item.type === 'bell' ? '🔔' : '🍚';
        const ringColor = item.type === 'mask' ? '#ef4444' : item.type === 'bell' ? '#f59e0b' : '#10b981';

        return (
          <group key={item.id} position={[item.pos.x, actualY, item.pos.z]}>
            {/* Spinning Golden / Glowing base ring */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.3, 0.35, 16]} />
              <meshBasicMaterial color={ringColor} side={THREE.DoubleSide} transparent opacity={0.6} />
            </mesh>

            {/* Billboard renderer */}
            <Billboard>
              {item.type === 'mask' ? (
                <mesh scale={[0.7, 0.7, 1]}>
                  <planeGeometry args={[1, 1]} />
                  <meshBasicMaterial map={maskTexture} transparent depthWrite={false} />
                </mesh>
              ) : (
                <Html center pointerEvents="none">
                  <div 
                    className="text-2xl select-none filter drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] animate-pulse"
                    style={{ textShadow: `0 0 10px ${ringColor}` }}
                  >
                    {emoji}
                  </div>
                </Html>
              )}
            </Billboard>
          </group>
        );
      })}
    </group>
  );
}

// Enemy Ghosts Manager
function GhostsManager({
  hp,
  setHp,
  setScore,
  setCollectedMasks,
  isDead,
}: {
  hp: number;
  setHp: React.Dispatch<React.SetStateAction<number>>;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  setCollectedMasks: React.Dispatch<React.SetStateAction<number>>;
  isDead: boolean;
}) {
  const [ghosts, setGhosts] = useState<{ id: number; pos: THREE.Vector3; speed: number; rotOffset: number }[]>([]);
  const idCounter = useRef(100);
  const spawnTimer = useRef(2.0);

  // Spawn 6 ghosts initially
  useEffect(() => {
    const initialGhosts = [];
    for (let i = 0; i < 6; i++) {
      initialGhosts.push({
        id: i,
        pos: new THREE.Vector3(
          (Math.random() - 0.5) * 44,
          0.6,
          (Math.random() - 0.5) * 44
        ),
        speed: Math.random() * 1.5 + 2.0, // Speed between 2.0 and 3.5
        rotOffset: Math.random() * Math.PI * 2,
      });
    }
    setGhosts(initialGhosts);
  }, []);

  useFrame((state, delta) => {
    if (isDead) return;

    // Reset local count on restart or check state
    if (state.clock.getElapsedTime() < 1.0 && globalGameState.defeatedGhosts > 0 && ghosts.length === 0) {
      globalGameState.defeatedGhosts = 0;
    }

    const playerPos = globalGameState.playerPos;

    // Spawn new ghost every 1-3 seconds
    if (globalGameState.defeatedGhosts < 10) {
      spawnTimer.current -= delta;
      if (spawnTimer.current <= 0) {
        spawnTimer.current = Math.random() * 2.0 + 1.0; // 1 to 3 seconds
        if (ghosts.length < 15) {
          const angle = Math.random() * Math.PI * 2;
          const ghostId = idCounter.current++;
          setGhosts(prev => [
            ...prev,
            {
              id: ghostId,
              pos: new THREE.Vector3(Math.cos(angle) * 23.5, 0.6, Math.sin(angle) * 23.5),
              speed: Math.random() * 1.5 + 2.0,
              rotOffset: Math.random() * Math.PI * 2,
            }
          ]);
        }
      }
    } else {
      // Clear smaller ghosts when Boss appears
      if (ghosts.length > 0) {
        setGhosts([]);
      }
      return;
    }

    setGhosts(prev =>
      prev.map(ghost => {
        const nextPos = ghost.pos.clone();
        const toPlayer = playerPos.clone().sub(ghost.pos);
        const distToPlayer = toPlayer.length();

        // Simple chase AI: if player is within 15 units, stalk them, otherwise hover randomly
        if (distToPlayer < 15) {
          toPlayer.normalize();
          nextPos.addScaledVector(toPlayer, ghost.speed * delta);
        } else {
          // Wander behavior
          const wanderX = Math.sin(state.clock.getElapsedTime() + ghost.id) * 0.8;
          const wanderZ = Math.cos(state.clock.getElapsedTime() + ghost.id) * 0.8;
          nextPos.add(new THREE.Vector3(wanderX * delta, 0, wanderZ * delta));
        }

        // Keep within field boundary
        nextPos.x = THREE.MathUtils.clamp(nextPos.x, -24, 24);
        nextPos.z = THREE.MathUtils.clamp(nextPos.z, -24, 24);

        // Check collision with player
        if (distToPlayer < 1.2) {
          // If player is attacking or dancing or dashing, defeat the ghost!
          if (
            globalGameState.playerState === 'ATTACK' || 
            globalGameState.playerState === 'DANCE' || 
            globalGameState.isDashing
          ) {
            // Defeat Ghost!
            audioManager.playHit();
            audioManager.playLevelUp(); // Rewards beat sound
            
            setScore(s => s + 200);
            setCollectedMasks(m => m + 1); // Drop mask reward
            globalGameState.defeatedGhosts += 1;

            // Trigger ghost smoke explosion
            globalGameState.triggerParticles(ghost.pos, '#7c3aed', 20); // Purple spirit dust

            // Respawn at random border position
            const angle = Math.random() * Math.PI * 2;
            return {
              ...ghost,
              pos: new THREE.Vector3(Math.cos(angle) * 24, 0.6, Math.sin(angle) * 24),
              speed: Math.random() * 1.5 + 2.0,
            };
          }

          // Otherwise, if player is not invincible, take damage
          if (globalGameState.invincibleTimer <= 0) {
            audioManager.playHit();
            setHp(h => Math.max(0, h - 20)); // Reduce health
            globalGameState.invincibleTimer = 1.2; // 1.2 seconds of invincibility
            globalGameState.triggerDamageFlash();

            // Spawn bloody/fiery particles
            globalGameState.triggerParticles(playerPos, '#dc2626', 15);
          }

          // Repel ghost slightly after collision
          const repelVec = toPlayer.clone().negate().normalize().multiplyScalar(2.0);
          nextPos.add(repelVec);
        }

        // If player is attacking/punching with P, and ghost is close and player is facing them:
        if (globalGameState.playerState === 'ATTACK' && distToPlayer < 2.5) {
          // Defeat Ghost!
          audioManager.playHit();
          setScore(s => s + 200);
          setCollectedMasks(m => m + 1);
          globalGameState.defeatedGhosts += 1;
          globalGameState.triggerParticles(ghost.pos, '#f59e0b', 20);

          const angle = Math.random() * Math.PI * 2;
          return {
            ...ghost,
            pos: new THREE.Vector3(Math.cos(angle) * 24, 0.6, Math.sin(angle) * 24),
          };
        }

        return {
          ...ghost,
          pos: nextPos,
        };
      })
    );
  });

  return (
    <group>
      {ghosts.map(ghost => {
        const bobbingY = 0.5 + Math.sin(THREE.MathUtils.clamp(Date.now() * 0.004 + ghost.id * 1.5, 0, 1000000)) * 0.1;
        return (
          <group key={ghost.id} position={[ghost.pos.x, bobbingY, ghost.pos.z]}>
            {/* Dark spiritual aura ring */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.35, 0.4, 8]} />
              <meshBasicMaterial color="#a78bfa" side={THREE.DoubleSide} transparent opacity={0.3} />
            </mesh>

            <Billboard>
              <Html center pointerEvents="none">
                <div 
                  className="text-2xl select-none filter drop-shadow-[0_0_10px_rgba(139,92,246,0.6)]"
                  style={{ textShadow: '0 0 12px #8b5cf6' }}
                >
                  👻
                </div>
              </Html>
            </Billboard>
          </group>
        );
      })}
    </group>
  );
}

// Phaya Naka / Phi Ta Khon Final Boss Manager
interface Fireball {
  id: number;
  pos: THREE.Vector3;
  targetPos: THREE.Vector3;
  progress: number; // 0 to 1
  speed: number;
}

function BossManager({
  hp,
  setHp,
  setScore,
  setCollectedMasks,
  isDead,
  isWon,
  setIsWon,
}: {
  hp: number;
  setHp: React.Dispatch<React.SetStateAction<number>>;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  setCollectedMasks: React.Dispatch<React.SetStateAction<number>>;
  isDead: boolean;
  isWon?: boolean;
  setIsWon?: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const [bossHp, setBossHp] = useState(8); // Boss has 8 Health Points (hits)
  const [bossState, setBossState] = useState<'SPAWNING' | 'IDLE' | 'LUNGE_PREP' | 'LUNGE' | 'SHOOT_PREP' | 'SHOOT' | 'DEFEATED'>('SPAWNING');
  const [fireballs, setFireballs] = useState<Fireball[]>([]);

  const bossPos = useRef(new THREE.Vector3(0, 10.0, -15)); // Starts high up
  const targetPos = useRef(new THREE.Vector3(0, 4.0, -15)); // Hovers at height y = 4.0
  const stateTimer = useRef(3.0); // 3 seconds to spawn
  const bossInvincibleTimer = useRef(0.0);
  const fireIdCounter = useRef(0);

  // Load boss texture
  const bossTexture = useTexture('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439980/boss_pblkge.png');

  useEffect(() => {
    if (bossTexture) {
      bossTexture.minFilter = THREE.NearestFilter;
      bossTexture.magFilter = THREE.NearestFilter;
      bossTexture.repeat.set(0.5, 0.5); // 2 rows, 2 columns
    }
  }, [bossTexture]);

  // Handle Boss behavior state transitions & collision logic
  useFrame((state, delta) => {
    if (isDead || isWon) return;

    // Boss only triggers when player has defeated 10+ ghosts
    if (globalGameState.defeatedGhosts < 10) return;

    // Reduce invincible timer
    if (bossInvincibleTimer.current > 0) {
      bossInvincibleTimer.current -= delta;
    }

    const playerPos = globalGameState.playerPos.clone();

    // Lerp Boss position towards its current target position
    const lerpSpeed = bossState === 'LUNGE' ? 6.5 : 2.5;
    bossPos.current.lerp(targetPos.current, lerpSpeed * delta);

    // Apply floating hover motion during IDLE
    if (bossState === 'IDLE' || bossState === 'SHOOT_PREP') {
      bossPos.current.y = 4.0 + Math.sin(state.clock.getElapsedTime() * 3.5) * 0.4;
    }

    // Tick current state timer
    stateTimer.current -= delta;

    // --- Boss State Machine ---
    if (bossState === 'SPAWNING') {
      // Descends slowly from the sky
      targetPos.current.set(0, 4.0, -15);
      if (stateTimer.current <= 0) {
        setBossState('IDLE');
        stateTimer.current = 3.5; // Hover for 3.5s
      }
    } 
    else if (bossState === 'IDLE') {
      // Hover and choose random position near player
      if (stateTimer.current <= 0) {
        const chooseShoot = Math.random() < 0.5;
        if (chooseShoot) {
          setBossState('SHOOT_PREP');
          stateTimer.current = 2.2; // 2.2 seconds scaling telegraph warning
        } else {
          setBossState('LUNGE_PREP');
          stateTimer.current = 1.2; // 1.2 seconds lunge warning
        }
      }
    } 
    else if (bossState === 'LUNGE_PREP') {
      // Target a position very close to player or slightly past them to lunge
      const direction = playerPos.clone().sub(bossPos.current);
      direction.y = 0; // Ground plane direction
      direction.normalize();
      
      const lungeTarget = playerPos.clone().addScaledVector(direction, 3.0);
      lungeTarget.y = 0.8; // Descend to ground level to strike!
      targetPos.current.copy(lungeTarget);

      if (stateTimer.current <= 0) {
        setBossState('LUNGE');
        stateTimer.current = 1.5; // Charge duration
        audioManager.playHit();
      }
    } 
    else if (bossState === 'LUNGE') {
      // Check collision with player during active lunge charge
      const distToPlayer = bossPos.current.distanceTo(playerPos);
      if (distToPlayer < 2.0 && globalGameState.invincibleTimer <= 0) {
        audioManager.playHit();
        setHp(h => Math.max(0, h - 20)); // Reduce health (lose 1 heart / 5 lives)
        globalGameState.invincibleTimer = 1.5;
        globalGameState.triggerDamageFlash();
        globalGameState.triggerParticles(playerPos, '#ef4444', 20); // blood splatter
      }

      if (stateTimer.current <= 0) {
        // Return to sky hovering height
        targetPos.current.set((Math.random() - 0.5) * 15, 4.0, (Math.random() - 0.5) * 15);
        setBossState('IDLE');
        stateTimer.current = 2.5; // Quick hover recovery
      }
    } 
    else if (bossState === 'SHOOT_PREP') {
      targetPos.current.set(playerPos.x * 0.5, 5.0, playerPos.z * 0.5 - 5);
      
      if (stateTimer.current <= 0) {
        setBossState('SHOOT');
        stateTimer.current = 1.0;

        const newFireballs: Fireball[] = [];
        const offsets = [
          new THREE.Vector3(0, 0, 0), // Directly on player
          new THREE.Vector3((Math.random() - 0.5) * 6, 0, (Math.random() - 0.5) * 6),
          new THREE.Vector3((Math.random() - 0.5) * 8, 0, (Math.random() - 0.5) * 8),
          new THREE.Vector3((Math.random() - 0.5) * 10, 0, (Math.random() - 0.5) * 10),
        ];

        offsets.forEach((offset) => {
          const targetLocation = playerPos.clone().add(offset);
          targetLocation.y = 0.1; // ground impact point
          newFireballs.push({
            id: fireIdCounter.current++,
            pos: new THREE.Vector3(targetLocation.x, 14.0, targetLocation.z), // High sky
            targetPos: targetLocation,
            progress: 0,
            speed: 0.4 + Math.random() * 0.15, // Falling speed
          });
        });

        setFireballs(prev => [...prev, ...newFireballs]);
        audioManager.playLevelUp(); // Spawning scream sound!
      }
    } 
    else if (bossState === 'SHOOT') {
      if (stateTimer.current <= 0) {
        setBossState('IDLE');
        stateTimer.current = 3.0; // Rest recovery after shooting
      }
    }

    // --- Update Fireballs Fall Mechanics ---
    setFireballs(prev => {
      const nextFireballs: Fireball[] = [];

      for (let f of prev) {
        f.progress += f.speed * delta;
        f.pos.y = THREE.MathUtils.lerp(14.0, 0.1, f.progress);

        if (f.progress >= 1.0) {
          audioManager.playHit();
          globalGameState.triggerParticles(f.targetPos, '#f97316', 22);

          const flatPlayerPos = new THREE.Vector3(playerPos.x, 0.1, playerPos.z);
          const distToBlast = f.targetPos.distanceTo(flatPlayerPos);
          if (distToBlast < 1.6 && globalGameState.invincibleTimer <= 0) {
            setHp(h => Math.max(0, h - 20)); // Reduce health (lose 1 heart / 5 lives)
            globalGameState.invincibleTimer = 1.2;
            globalGameState.triggerDamageFlash();
            globalGameState.triggerParticles(playerPos, '#dc2626', 15);
          }
          
          continue;
        }

        nextFireballs.push(f);
      }
      return nextFireballs;
    });

    // --- Check if Player attacks the Boss ---
    const horizDistToBoss = new THREE.Vector3(playerPos.x, 0, playerPos.z)
      .distanceTo(new THREE.Vector3(bossPos.current.x, 0, bossPos.current.z));

    if (horizDistToBoss < 3.2 && bossInvincibleTimer.current <= 0 && bossState !== 'DEFEATED') {
      const isPlayerAttacking = 
        globalGameState.playerState === 'ATTACK' || 
        globalGameState.playerState === 'DANCE' || 
        globalGameState.isDashing;

      if (isPlayerAttacking) {
        audioManager.playHit();
        bossInvincibleTimer.current = 0.8; // 0.8 seconds Boss invincibility
        globalGameState.triggerParticles(bossPos.current, '#fbbf24', 25);

        setBossHp(h => {
          const nextHp = Math.max(0, h - 1);
          if (nextHp === 0) {
            setBossState('DEFEATED');
            audioManager.playLevelUp(); // Glorious success sound!
            globalGameState.triggerParticles(bossPos.current, '#f59e0b', 80);
            setScore(s => s + 5000); // Massive victory score reward!
            setCollectedMasks(m => m + 5); // Five red masks dropped!
          } else {
            setScore(s => s + 350); // Direct hit reward!
          }
          return nextHp;
        });
      }
    }

    // --- Animate Boss Texture Frames ---
    if (bossTexture) {
      const animFrame = Math.floor(state.clock.getElapsedTime() * 4.5) % 4;
      const col = animFrame % 2;
      const row = Math.floor(animFrame / 2);
      bossTexture.offset.set(col * 0.5, (1 - row) * 0.5);
    }
  });

  if (globalGameState.defeatedGhosts < 10) return null;

  // --- Visual Scaling ---
  let visualScale = 2.4;
  if (bossState === 'SHOOT_PREP') {
    const pulseFactor = 1.0 + Math.sin(Date.now() * 0.022) * 0.28;
    visualScale = 2.4 * pulseFactor;
  } else if (bossState === 'LUNGE_PREP') {
    visualScale = 2.2 + Math.sin(Date.now() * 0.03) * 0.15;
  } else if (bossInvincibleTimer.current > 0) {
    visualScale = 2.0;
  }

  return (
    <group>
      {/* 1. THE WARP PORTAL (Spawns upon Boss Defeat at [0, 0, 0]) */}
      {bossState === 'DEFEATED' && (
        <group position={[0, 0.05, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.01, 1.5, 32]} />
            <meshBasicMaterial color="#06b6d4" side={THREE.DoubleSide} transparent opacity={0.45} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, Date.now() * 0.001]}>
            <ringGeometry args={[1.3, 1.5, 32]} />
            <meshBasicMaterial color="#eab308" side={THREE.DoubleSide} transparent opacity={0.8} />
          </mesh>
          
          <mesh position={[0, 2.5, 0]}>
            <cylinderGeometry args={[1.2, 1.2, 5.0, 16, 1, true]} />
            <meshBasicMaterial color="#22d3ee" transparent opacity={0.15} side={THREE.DoubleSide} />
          </mesh>

          <Billboard position={[0, 1.8, 0]}>
            <Html center pointerEvents="none">
              <div className="flex flex-col items-center justify-center whitespace-nowrap font-kanit">
                <span className="text-xl md:text-2xl animate-bounce">🌀</span>
                <span className="bg-cyan-950/95 text-cyan-400 font-extrabold text-[11px] md:text-xs px-2.5 py-1 rounded-full border border-cyan-500/50 uppercase tracking-widest text-glow-cyan shadow-xl animate-pulse mt-1.5">
                  ประตูวาร์ปจบเกม / WARP PORTAL
                </span>
                <span className="text-[9px] text-zinc-400 font-semibold mt-0.5">
                  เดินเข้าไปเพื่อดูฉากจบแบบแฮปปี้เอนดิ้ง!
                </span>
              </div>
            </Html>
          </Billboard>

          <WarpTrigger setIsWon={setIsWon} />
        </group>
      )}

      {/* 2. THE MAIN BOSS GRAPHIC AND FLOATING HP BAR */}
      {bossState !== 'DEFEATED' && (
        <group position={[bossPos.current.x, bossPos.current.y, bossPos.current.z]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -1.0, 0]}>
            <ringGeometry args={[1.0, 1.15, 16]} />
            <meshBasicMaterial 
              color={bossState.startsWith('LUNGE') ? '#dc2626' : '#f59e0b'} 
              side={THREE.DoubleSide} 
              transparent 
              opacity={0.6} 
            />
          </mesh>

          <Billboard>
            <mesh scale={[visualScale, visualScale, 1]}>
              <planeGeometry args={[1, 1]} />
              {bossTexture && (
                <meshBasicMaterial 
                  map={bossTexture} 
                  transparent 
                  side={THREE.DoubleSide}
                  depthWrite={false}
                  color={bossInvincibleTimer.current > 0 ? '#ff5555' : '#ffffff'}
                />
              )}
            </mesh>

            <Html position={[0, 1.4, 0]} center pointerEvents="none">
              <div className="flex flex-col items-center select-none font-kanit w-[160px] md:w-[190px] bg-black/85 p-2 rounded-xl border border-red-500/30 shadow-2xl">
                <span className="text-[10px] md:text-xs font-black text-red-500 tracking-wider uppercase flex items-center gap-1">
                  👹 บอสพญาไทโขง <span className="text-[9px] text-zinc-500">(BOSS)</span>
                </span>
                
                <div className="flex gap-1 w-full mt-1.5 h-2">
                  {[...Array(8)].map((_, i) => {
                    const isLeft = i < bossHp;
                    return (
                      <div 
                        key={i} 
                        className={`flex-1 rounded-sm h-full transition-all duration-300 ${
                          isLeft 
                            ? 'bg-gradient-to-t from-red-600 to-yellow-500 shadow-[0_0_4px_#ef4444]' 
                            : 'bg-zinc-800'
                        }`}
                      />
                    );
                  })}
                </div>
                
                <span className="text-[8px] text-zinc-400 font-bold tracking-wider mt-1 uppercase">
                  {bossState === 'SPAWNING' ? 'บอสกำลังลงมา...' : bossState === 'SHOOT_PREP' ? '⚠️ กำลังชาร์จลูกไฟ!' : bossState === 'LUNGE' ? '⚡ พุ่งชน!' : 'กำลังบินลอยตัว...'}
                </span>
              </div>
            </Html>
          </Billboard>
        </group>
      )}

      {/* 3. FIREBALL WARNING CIRCLES & FLAMING METEOR PROJECTILES */}
      {fireballs.map(fb => {
        const circleRadius = 1.4;
        const progressScale = THREE.MathUtils.clamp(fb.progress, 0, 1);
        
        return (
          <group key={fb.id}>
            <mesh position={[fb.targetPos.x, 0.04, fb.targetPos.z]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.01, circleRadius, 24]} />
              <meshBasicMaterial color="#ef4444" side={THREE.DoubleSide} transparent opacity={0.15 + progressScale * 0.35} />
            </mesh>
            <mesh position={[fb.targetPos.x, 0.05, fb.targetPos.z]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[circleRadius * (1 - progressScale), circleRadius * (1 - progressScale) + 0.1, 24]} />
              <meshBasicMaterial color="#eab308" side={THREE.DoubleSide} transparent opacity={0.8} />
            </mesh>

            <Billboard position={[fb.pos.x, fb.pos.y, fb.pos.z]}>
              <Html center pointerEvents="none">
                <div 
                  className="text-3xl filter drop-shadow-[0_2px_10px_rgba(239,68,68,0.9)] select-none animate-bounce"
                  style={{ textShadow: '0 0 12px #f97316' }}
                >
                  🔥
                </div>
              </Html>
            </Billboard>
          </group>
        );
      })}
    </group>
  );
}

// Warp trigger checker
function WarpTrigger({ setIsWon }: { setIsWon?: React.Dispatch<React.SetStateAction<boolean>> }) {
  useFrame(() => {
    const playerPos = globalGameState.playerPos;
    const portalPos = new THREE.Vector3(0, 0, 0);
    const dist = playerPos.distanceTo(portalPos);
    
    if (dist < 1.3 && setIsWon) {
      setIsWon(true);
      audioManager.playLevelUp(); // victory sound!
    }
  });
  return null;
}

// 2D Billboard Player character component
function Player({
  keyBindings,
  isPaused,
  isDead,
  hp,
  setHp,
  dashCooldown,
  setDashCooldown,
  setIsDead,
  setDistance,
}: {
  keyBindings: KeyBindings;
  isPaused: boolean;
  isDead: boolean;
  hp: number;
  setHp: React.Dispatch<React.SetStateAction<number>>;
  dashCooldown: number;
  setDashCooldown: React.Dispatch<React.SetStateAction<number>>;
  setIsDead: React.Dispatch<React.SetStateAction<boolean>>;
  setDistance: React.Dispatch<React.SetStateAction<number>>;
}) {
  const playerTexture = useTexture('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439981/player_mask_fmn9yv.png');
  const meshRef = useRef<THREE.Mesh>(null);

  // Keyboard monitoring
  const keysPressed = useRef<{ [key: string]: boolean }>({});

  // Movement & animation states
  const [position, setPosition] = useState<[number, number, number]>([0, 0, 0]);
  const [rowIndex, setRowIndex] = useState(0); // 0: Idle, 1: Walk, 2: Attack, 3: Dance
  const [colIndex, setColIndex] = useState(0);
  const [facingLeft, setFacingLeft] = useState(false);

  // Physical parameters
  const velocityY = useRef(0);
  const isGrounded = useRef(true);
  const jumpCount = useRef(0);
  const dashTimer = useRef(0);
  const dashCooldownTimer = useRef(0);
  const animFrameTimer = useRef(0);
  const isAttacking = useRef(false);
  const isDancing = useRef(false);
  const damageFlashTimer = useRef(0);
  const [isDamaged, setIsDamaged] = useState(false);

  // Setup texture rendering options
  useEffect(() => {
    if (playerTexture) {
      playerTexture.minFilter = THREE.NearestFilter;
      playerTexture.magFilter = THREE.NearestFilter;
      playerTexture.wrapS = THREE.RepeatWrapping;
      playerTexture.wrapT = THREE.RepeatWrapping;
      playerTexture.repeat.set(0.25, 0.25);
    }
  }, [playerTexture]);

  // Key Event Listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isDead || isPaused) return;

      const code = e.code;
      keysPressed.current[code] = true;

      // Handle JUMP (Allows double jumping)
      if (code === keyBindings.jump || code === 'ArrowUp') {
        if (isGrounded.current) {
          velocityY.current = 10.0;
          isGrounded.current = false;
          jumpCount.current = 1;
          audioManager.playJump();
          globalGameState.triggerParticles(globalGameState.playerPos, '#ef4444', 8);
        } else if (jumpCount.current < 2) {
          velocityY.current = 8.5;
          jumpCount.current = 2;
          audioManager.playJump();
          globalGameState.triggerParticles(globalGameState.playerPos, '#fbbf24', 8);
        }
      }

      // Handle DASH (Spacebar)
      if (code === keyBindings.dash || code === 'Space') {
        if (dashCooldownTimer.current <= 0 && dashTimer.current <= 0) {
          dashTimer.current = 0.25; // 0.25s dash duration
          globalGameState.invincibleTimer = 0.45;
          dashCooldownTimer.current = 2.5; // 2.5s cooldown
          audioManager.playDash();
          globalGameState.isDashing = true;
          globalGameState.triggerParticles(globalGameState.playerPos, '#fbbf24', 15);
        }
      }

      // Handle ATTACK (P key)
      if (code === 'KeyP') {
        if (!isAttacking.current && !isDancing.current) {
          isAttacking.current = true;
          setRowIndex(2); // Attack Animation
          setColIndex(0);
          animFrameTimer.current = 0;
          audioManager.playHit();
          globalGameState.playerState = 'ATTACK';
          
          // Attack Shockwave particle burst
          const offsetPos = globalGameState.playerPos.clone().add(
            new THREE.Vector3(facingLeft ? -1.0 : 1.0, 0.2, 0)
          );
          globalGameState.triggerParticles(offsetPos, '#ef4444', 12);
        }
      }

      // Handle DANCE (O key) - hold down or press to trigger skill aura
      if (code === 'KeyO') {
        if (!isAttacking.current) {
          isDancing.current = true;
          setRowIndex(3); // Dance Animation
          globalGameState.playerState = 'DANCE';
          globalGameState.danceActive = true;
          audioManager.playLevelUp(); // Mystical aura chime
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      keysPressed.current[code] = false;

      if (code === 'KeyO') {
        isDancing.current = false;
        globalGameState.danceActive = false;
        if (globalGameState.playerState === 'DANCE') {
          globalGameState.playerState = 'IDLE';
          setRowIndex(0);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [keyBindings, isDead, isPaused, facingLeft]);

  // Handle damage flashing
  useEffect(() => {
    globalGameState.triggerDamageFlash = () => {
      setIsDamaged(true);
      damageFlashTimer.current = 0.35; // flash red for 0.35 seconds
    };
  }, []);

  useFrame((state, delta) => {
    if (isDead || isPaused) return;

    // Tick cooldown timers
    if (dashCooldownTimer.current > 0) {
      dashCooldownTimer.current = Math.max(0, dashCooldownTimer.current - delta);
      setDashCooldown(Math.round((2.5 - dashCooldownTimer.current) / 2.5 * 100));
    } else {
      setDashCooldown(100);
    }

    if (dashTimer.current > 0) {
      dashTimer.current = Math.max(0, dashTimer.current - delta);
      if (dashTimer.current <= 0) {
        globalGameState.isDashing = false;
      }
    }

    if (globalGameState.invincibleTimer > 0) {
      globalGameState.invincibleTimer = Math.max(0, globalGameState.invincibleTimer - delta);
    }

    if (damageFlashTimer.current > 0) {
      damageFlashTimer.current = Math.max(0, damageFlashTimer.current - delta);
      if (damageFlashTimer.current <= 0) {
        setIsDamaged(false);
      }
    }

    // 1. Gather WASD / Arrow Key inputs
    let dx = 0;
    let dz = 0;

    if (keysPressed.current['KeyA'] || keysPressed.current['ArrowLeft'] || keysPressed.current[keyBindings.moveLeft]) {
      dx = -1.0;
    }
    if (keysPressed.current['KeyD'] || keysPressed.current['ArrowRight'] || keysPressed.current[keyBindings.moveRight]) {
      dx = 1.0;
    }
    if (keysPressed.current['KeyW'] || keysPressed.current['ArrowUp']) {
      dz = -1.0;
    }
    if (keysPressed.current['KeyS'] || keysPressed.current['ArrowDown']) {
      dz = 1.0;
    }

    // Facing Direction
    if (dx < 0) {
      setFacingLeft(true);
      globalGameState.facingLeft = true;
    } else if (dx > 0) {
      setFacingLeft(false);
      globalGameState.facingLeft = false;
    }

    // 2. Physics & Speed Calculation
    const moveVector = new THREE.Vector3(dx, 0, dz);
    if (moveVector.lengthSq() > 0) {
      moveVector.normalize();
    }

    // Speed boosts for Dashing vs Normal Walk
    const currentSpeed = globalGameState.isDashing ? 24.0 : 8.5;
    const nextX = position[0] + moveVector.x * currentSpeed * delta;
    const nextZ = position[2] + moveVector.z * currentSpeed * delta;

    // Apply gravity
    if (!isGrounded.current) {
      velocityY.current -= 25.0 * delta; // Gravity rate
    }
    let nextY = position[1] + velocityY.current * delta;

    // Ground collision
    if (nextY <= 0) {
      nextY = 0;
      velocityY.current = 0;
      isGrounded.current = true;
      jumpCount.current = 0;
    }

    // Keep within plane borders
    const clampedX = THREE.MathUtils.clamp(nextX, -24, 24);
    const clampedZ = THREE.MathUtils.clamp(nextZ, -24, 24);

    setPosition([clampedX, nextY, clampedZ]);

    // Save position to global state
    globalGameState.playerPos.set(clampedX, nextY, clampedZ);

    // Increase score based on movement explore range
    if (moveVector.lengthSq() > 0) {
      setDistance(d => d + 1);
    }

    // 3. Animation State determination
    if (!isAttacking.current && !isDancing.current) {
      if (moveVector.lengthSq() > 0) {
        setRowIndex(1); // Walk Animation
        globalGameState.playerState = 'WALK';
      } else {
        setRowIndex(0); // Idle Animation
        globalGameState.playerState = 'IDLE';
      }
    }

    // Heal slowly during dance
    if (isDancing.current) {
      setHp(h => Math.min(100, h + 0.08)); // passive healing
      // Spawn dancing aura sparks rising
      if (Math.random() < 0.3) {
        globalGameState.triggerParticles(
          globalGameState.playerPos.clone().add(new THREE.Vector3((Math.random()-0.5)*2, 0.1, (Math.random()-0.5)*2)),
          '#10b981',
          2
        );
      }
    }

    // 4. Sprite Sheet Frame advancing logic
    animFrameTimer.current += delta;
    const frameDuration = isAttacking.current ? 0.08 : 0.14; // attack anim is faster!

    if (animFrameTimer.current >= frameDuration) {
      animFrameTimer.current = 0;
      if (isAttacking.current) {
        // Attack is single-play anim
        if (colIndex < 3) {
          setColIndex(prev => prev + 1);
        } else {
          isAttacking.current = false;
          globalGameState.playerState = 'IDLE';
          setRowIndex(0);
          setColIndex(0);
        }
      } else {
        // Loop idle, walk, dance animations
        setColIndex(prev => (prev + 1) % 4);
      }
    }

    // Update texture offset on each frame
    if (playerTexture) {
      playerTexture.offset.set(colIndex * 0.25, (3 - rowIndex) * 0.25);
    }

    // Check Death
    if (hp <= 0) {
      setIsDead(true);
    }
  });

  return (
    <group position={position}>
      {/* Mystical custom player shadows / glow rings */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[0.4, 0.45, 16]} />
        <meshBasicMaterial 
          color={isDamaged ? '#ef4444' : globalGameState.isDashing ? '#eab308' : '#dc2626'} 
          side={THREE.DoubleSide} 
          transparent 
          opacity={0.8} 
        />
      </mesh>

      {/* Dancing Aura Expanding Ring */}
      {isDancing.current && (
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[1.5, 1.6, 32]} />
          <meshBasicMaterial color="#10b981" side={THREE.DoubleSide} transparent opacity={0.6} />
        </mesh>
      )}

      {/* Player Lantern Light source */}
      <pointLight position={[0, 1.2, 0]} distance={10} intensity={2.5} color={isDancing.current ? '#10b981' : '#fca5a5'} />

      {/* Main player character billboard */}
      <Billboard>
        <mesh 
          ref={meshRef}
          scale={[facingLeft ? -1.8 : 1.8, 1.8, 1]}
          position={[0, 0.9, 0]}
        >
          <planeGeometry args={[1, 1]} />
          {playerTexture && (
            <meshBasicMaterial
              map={playerTexture}
              transparent
              side={THREE.DoubleSide}
              depthWrite={false}
              color={isDamaged ? '#ff8888' : '#ffffff'}
            />
          )}
        </mesh>
      </Billboard>
    </group>
  );
}

// Camera Tracker that follows the player smoothly
function CameraTracker() {
  const { camera } = useThree();

  useFrame((state, delta) => {
    const playerPos = globalGameState.playerPos;

    // Oblique camera offset
    const targetX = playerPos.x;
    const targetY = playerPos.y + 7.5;
    const targetZ = playerPos.z + 8.5;

    // Smoothen movement with interpolation
    camera.position.x += (targetX - camera.position.x) * 4.5 * delta;
    camera.position.y += (targetY - camera.position.y) * 4.5 * delta;
    camera.position.z += (targetZ - camera.position.z) * 4.5 * delta;

    camera.lookAt(playerPos.x, playerPos.y + 0.8, playerPos.z);
  });

  return null;
}

export default function GameScene3D({
  keyBindings,
  isPaused,
  isDead,
  isWon,
  setIsWon,
  hp,
  setHp,
  score,
  setScore,
  distance,
  setDistance,
  dashCooldown,
  setDashCooldown,
  collectedMasks,
  setCollectedMasks,
  collectedBells,
  setCollectedBells,
  collectedRice,
  setCollectedRice,
  setIsDead,
}: GameScene3DProps) {
  return (
    <div className="w-full h-[500px] relative select-none overflow-hidden rounded-2xl bg-zinc-950 border border-red-950/40">
      <Canvas shadows camera={{ position: [0, 8, 9], fov: 60 }}>
        {/* Lights */}
        <ambientLight color="#110505" intensity={1.5} />
        <directionalLight 
          position={[10, 20, 10]} 
          intensity={1.8} 
          color="#fef08a" 
          castShadow 
          shadow-mapSize-width={1024} 
          shadow-mapSize-height={1024}
        />
        
        {/* Suspense allows textures to load cleanly before rendering */}
        <Suspense fallback={<GameLoading3D />}>
          <Ground />
          <Environment />
          <CollectiblesManager 
            score={score}
            setScore={setScore}
            collectedMasks={collectedMasks}
            setCollectedMasks={setCollectedMasks}
            collectedBells={collectedBells}
            setCollectedBells={setCollectedBells}
            collectedRice={collectedRice}
            setCollectedRice={setCollectedRice}
            hp={hp}
            setHp={setHp}
          />
          <GhostsManager 
            hp={hp}
            setHp={setHp}
            setScore={setScore}
            setCollectedMasks={setCollectedMasks}
            isDead={isDead}
          />
          <BossManager 
            hp={hp}
            setHp={setHp}
            setScore={setScore}
            setCollectedMasks={setCollectedMasks}
            isDead={isDead}
            isWon={isWon}
            setIsWon={setIsWon}
          />
          <Player 
            keyBindings={keyBindings}
            isPaused={isPaused}
            isDead={isDead}
            hp={hp}
            setHp={setHp}
            dashCooldown={dashCooldown}
            setDashCooldown={setDashCooldown}
            setIsDead={setIsDead}
            setDistance={setDistance}
          />
          <ParticleSystem />
          <CameraTracker />
        </Suspense>
      </Canvas>
      
      {/* Canvas bottom right version label */}
      <div className="absolute bottom-3 right-3 bg-black/60 px-2.5 py-1 rounded text-[9px] font-mono border border-white/5 uppercase tracking-widest text-zinc-500 z-20 pointer-events-none">
        ThreeJS Fiber render
      </div>
    </div>
  );
}
