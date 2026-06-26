import React, { useEffect, useState } from 'react';
import { Heart, Zap, RefreshCw, Home, Play, Pause, Award } from 'lucide-react';
import { motion } from 'motion/react';
import { KeyBindings } from '../types';
import { audioManager } from '../utils/audio';
import GameScene3D from './GameScene3D';

interface GameCanvasProps {
  keyBindings: KeyBindings;
  onGameOver: (score: number) => void;
  onBackToMenu: () => void;
  highScore: number;
  onUpdateHighScore: (score: number) => void;
}

const DIALOGUE_DATA = [
  {
    speaker: 'npc',
    name: 'ผู้เฒ่าปราชญ์ชุมชน',
    text: 'โอ้! ท่านผู้กล้าผีตาโขน! ท่านทำสำเร็จแล้ว! พลังปีศาจสลายไปจากเทือกเขาด่านซ้ายแล้ว!',
    emotion: 'happy'
  },
  {
    speaker: 'player',
    name: 'ผู้กล้าผีตาโขน (คุณ)',
    text: 'พวกเราทำสำเร็จครับคุณตา! ด้วยพลังหน้ากากศักดิ์สิทธิ์และท่วงท่าร่ายรำที่สืบทอดกันมา เมืองเราปลอดภัยแล้วครับ!',
    emotion: 'dance'
  },
  {
    speaker: 'npc',
    name: 'ผู้เฒ่าปราชญ์ชุมชน',
    text: 'สุดยอดจริงๆ! ข้าเห็นท่วงท่าการเต้นสยบมารของเจ้า... มันช่างงดงามและเปี่ยมด้วยพลังศักดิ์สิทธิ์ยิ่งนัก!',
    emotion: 'impressed'
  },
  {
    speaker: 'player',
    name: 'ผู้กล้าผีตาโขน (คุณ)',
    text: 'กระดิ่งทอง 🔔 และข้าวเหนียวร้อนๆ 🍚 ที่ชาวบ้านช่วยกันเตรียมมา ช่วยฟื้นฟูพลังกายของผมได้ดีมากเลยครับ!',
    emotion: 'happy'
  },
  {
    speaker: 'npc',
    name: 'ผู้เฒ่าปราชญ์ชุมชน',
    text: 'แถมเจ้ายังสยบสมุนผีร้ายไปตั้งมากมาย ก่อนจะประชันหน้ากับ "พญาไทโขง" ราชาหน้ากากปีศาจลงได้ด้วย!',
    emotion: 'excited'
  },
  {
    speaker: 'player',
    name: 'ผู้กล้าผีตาโขน (คุณ)',
    text: 'ชัยชนะครั้งนี้เป็นของชาวด่านซ้ายทุกคนครับ ต่อจากนี้ประเพณีผีตาโขนจะกลับมามีรอยยิ้มและร่มเย็นอีกครั้ง!',
    emotion: 'determined'
  },
  {
    speaker: 'npc',
    name: 'ผู้เฒ่าปราชญ์ชุมชน',
    text: 'เพื่อเป็นการยกย่องความกล้าหาญ... พวกเราได้จารึกชื่อของเจ้าไว้ในตำนานของอำเภอด่านซ้ายตลอดกาล!',
    emotion: 'proud'
  },
  {
    speaker: 'player',
    name: 'ผู้กล้าผีตาโขน (คุณ)',
    text: 'ขอบคุณครับคุณตา! ผมพร้อมแล้วที่จะพาความสุขและเสียงหัวเราะกลับคืนสู่ทุกคนในงานเทศกาลครับ!',
    emotion: 'celebrate'
  }
];

export default function GameCanvas({
  keyBindings,
  onGameOver,
  onBackToMenu,
  highScore,
  onUpdateHighScore
}: GameCanvasProps) {
  // Game states synchronized with 3D canvas
  const [isPaused, setIsPaused] = useState(false);
  const [score, setScore] = useState(0);
  const [distance, setDistance] = useState(0);
  const [hp, setHp] = useState(100);
  const [dashCooldown, setDashCooldown] = useState(0); // 0 to 100%
  const [isDead, setIsDead] = useState(false);
  const [isWon, setIsWon] = useState(false);

  // RPG Dialogue States for Victory Screen
  const [dialogueActive, setDialogueActive] = useState(true);
  const [dialogueStep, setDialogueStep] = useState(0);

  // Animation frames for RPG dialogue portraits
  const [playerFrame, setPlayerFrame] = useState(0);
  const [npcFrame, setNpcFrame] = useState(0);

  useEffect(() => {
    if (!isWon) return;

    // Cycle player idle/dance animation frames (0 to 3)
    const playerInterval = setInterval(() => {
      setPlayerFrame(f => (f + 1) % 4);
    }, 180);

    // Cycle NPC walking/idle animation frames (0 to 3 in a 2x2 grid)
    const npcInterval = setInterval(() => {
      setNpcFrame(f => (f + 1) % 4);
    }, 150);

    return () => {
      clearInterval(playerInterval);
      clearInterval(npcInterval);
    };
  }, [isWon]);

  // Local collection counts
  const [collectedMasks, setCollectedMasks] = useState(0);
  const [collectedBells, setCollectedBells] = useState(0);
  const [collectedRice, setCollectedRice] = useState(0);

  // Auto-play ambient audio/BGM when playing starts
  useEffect(() => {
    audioManager.startBgm();
    return () => {
      audioManager.stopBgm();
    };
  }, []);

  // Sync death/win state with highscore
  useEffect(() => {
    if (isDead || isWon) {
      audioManager.stopBgm();
      if (score > highScore) {
        onUpdateHighScore(score);
      }
    }
  }, [isDead, isWon, score, highScore, onUpdateHighScore]);

  // Listen to Escape key to pause/resume the game
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDead && !isWon) {
        e.preventDefault();
        audioManager.playClick();
        setIsPaused(p => !p);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDead, isWon]);

  const handlePause = () => {
    audioManager.playClick();
    setIsPaused(!isPaused);
  };

  const handleRestart = () => {
    audioManager.playClick();
    setIsDead(false);
    setIsWon(false);
    setIsPaused(false);
    setScore(0);
    setDistance(0);
    setHp(100);
    setDashCooldown(0);
    setCollectedMasks(0);
    setCollectedBells(0);
    setCollectedRice(0);
    setDialogueActive(true);
    setDialogueStep(0);
    audioManager.startBgm();
  };

  const getFriendlyKeyName = (key: string) => {
    if (key.startsWith('Arrow')) return key.replace('Arrow', '↑ ');
    if (key === 'Space') return 'SPACEBAR';
    if (key.startsWith('Key')) return key.replace('Key', '');
    return key.toUpperCase();
  };

  return (
    <div className="flex flex-col items-center w-full max-w-4xl bg-black/90 p-4 md:p-6 rounded-3xl border border-red-950/40 shadow-3xl text-zinc-100 font-kanit backdrop-blur-md relative overflow-hidden">
      {/* Immersive Atmospheric background glow overlays */}
      <div className="absolute inset-0 bg-gradient-radial from-[#1e0505] to-[#030202] opacity-90 -z-10"></div>
      
      {/* Header bar / Stats overlays */}
      <div className="w-full flex flex-wrap gap-4 items-center justify-between glass-panel border border-white/5 p-4 rounded-2xl mb-4 relative z-10">
        
        {/* HP Bar */}
        <div className="flex items-center gap-2.5 min-w-[170px]">
          <Heart className="w-5 h-5 text-red-500 fill-current animate-pulse text-glow" />
          <div className="flex-1">
            <div className="flex justify-between text-xs font-bold text-zinc-400 mb-0.5">
              <span>พลังชีวิต / HEALTH</span>
              <span className="font-mono text-red-500 font-bold">{Math.max(0, Math.round(hp / 20))} / 5 LIVES</span>
            </div>
            <div className="w-full h-2.5 bg-zinc-950 rounded-full overflow-hidden border border-white/5 mb-1">
              <div
                className={`h-full transition-all duration-150 rounded-full ${
                  hp > 50 ? 'bg-gradient-to-r from-red-600 to-red-500' : hp > 25 ? 'bg-yellow-500' : 'bg-red-600 animate-pulse'
                }`}
                style={{ width: `${hp}%` }}
              ></div>
            </div>
            {/* 5 hearts grid represent the 5 hits/lives */}
            <div className="flex gap-1 justify-start">
              {[...Array(5)].map((_, i) => {
                const heartValue = (i + 1) * 20;
                const isFilled = hp >= heartValue;
                const isPartiallyFilled = hp > heartValue - 20 && hp < heartValue;
                return (
                  <Heart
                    key={i}
                    className={`w-3.5 h-3.5 transition-all duration-300 ${
                      isFilled
                        ? 'text-red-500 fill-red-500 scale-100 drop-shadow-[0_0_4px_rgba(239,68,68,0.5)]'
                        : isPartiallyFilled
                        ? 'text-red-400 fill-red-400/50 scale-95 animate-pulse'
                        : 'text-zinc-800 scale-90 opacity-30'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Dash Ready Cooldown */}
        <div className="flex items-center gap-2 min-w-[120px]">
          <Zap className={`w-5 h-5 ${dashCooldown === 100 ? 'text-yellow-400 fill-current text-glow-yellow animate-bounce' : 'text-zinc-600'}`} />
          <div className="flex-1">
            <div className="flex justify-between text-xs font-bold text-zinc-400 mb-0.5">
              <span>พุ่งตัว / DASH</span>
              <span className="font-mono text-[10px] text-red-500">{dashCooldown === 100 ? 'READY!' : 'CD'}</span>
            </div>
            <div className="w-full h-2 bg-zinc-950 rounded-full overflow-hidden border border-white/5">
              <div
                className={`h-full transition-all duration-150 rounded-full ${
                  dashCooldown === 100 ? 'bg-yellow-400' : 'bg-zinc-800'
                }`}
                style={{ width: `${dashCooldown}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Scores & Meters */}
        <div className="flex items-center gap-6">
          <div className="text-center">
            <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">ระยะทาง / Distance</div>
            <div className="font-mono text-zinc-100 font-bold text-lg">{distance}m</div>
          </div>
          <div className="text-center">
            <div className="text-[10px] text-red-400 font-bold uppercase tracking-wider">คะแนนรวม / SCORE</div>
            <div className="font-mono text-red-500 text-glow font-bold text-2xl">{score}</div>
          </div>
        </div>

        {/* Action button controls */}
        <div className="flex gap-2">
          <button
            onClick={handlePause}
            className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl cursor-pointer text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            {isPaused ? <Play className="w-5 h-5 text-red-500" /> : <Pause className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Canvas Game Area Frame */}
      <div className="relative w-full overflow-hidden border border-red-950/40 rounded-2xl bg-[#09090b] shadow-inner z-10">
        
        {/* ThreeJS R3F 3D Canvas */}
        <GameScene3D 
          keyBindings={keyBindings}
          isPaused={isPaused}
          isDead={isDead}
          isWon={isWon}
          setIsWon={setIsWon}
          hp={hp}
          setHp={setHp}
          score={score}
          setScore={setScore}
          distance={distance}
          setDistance={setDistance}
          dashCooldown={dashCooldown}
          setDashCooldown={setDashCooldown}
          collectedMasks={collectedMasks}
          setCollectedMasks={setCollectedMasks}
          collectedBells={collectedBells}
          setCollectedBells={setCollectedBells}
          collectedRice={collectedRice}
          setCollectedRice={setCollectedRice}
          setIsDead={setIsDead}
        />

        {/* PAUSE OVERLAY */}
        {isPaused && !isDead && !isWon && (
          <div className="absolute inset-0 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center text-center p-4 z-30">
            <h3 className="text-3xl font-extrabold text-red-500 text-glow mb-2 uppercase tracking-wide">เกมหยุดชั่วคราว</h3>
            <p className="text-zinc-400 text-xs max-w-xs mb-6">
              พักให้หายเหนื่อย แล้วกลับเข้าไปวิ่งต่อในด่านซ้าย แอดเวนเจอร์!
            </p>
            <div className="flex gap-4">
              <button
                onClick={handlePause}
                className="px-5 py-2.5 bg-gradient-to-r from-red-700 via-red-600 to-yellow-600 hover:brightness-110 rounded-xl font-bold text-white transition-all cursor-pointer shadow-lg shadow-red-950/50"
              >
                เล่นต่อ (Resume)
              </button>
              <button
                onClick={onBackToMenu}
                className="px-5 py-2.5 bg-zinc-950 hover:bg-zinc-900 border border-white/10 rounded-xl text-zinc-300 transition-all cursor-pointer"
              >
                หน้าเมนูหลัก (Menu)
              </button>
            </div>
          </div>
        )}

        {/* GAME WON / RPG DIALOGUE OVERLAY */}
        {isWon && dialogueActive && (
          <div className="absolute inset-0 bg-black/95 backdrop-blur-md flex flex-col justify-between p-4 md:p-6 z-30 animate-fade-in border-4 border-yellow-500/30 rounded-2xl overflow-hidden select-none">
            {/* Cinematic Title */}
            <div className="text-center pt-2">
              <span className="text-[10px] md:text-xs font-bold text-yellow-500 tracking-widest bg-yellow-950/40 px-3 py-1 rounded-full border border-yellow-500/20 uppercase">
                ฉากจบแบบสมบูรณ์ • PEACE RESTORED ENDING
              </span>
            </div>

            {/* Stage: Characters Standing */}
            <div className="flex-1 flex items-end justify-between px-4 md:px-12 pb-6 relative min-h-[160px] md:min-h-[220px]">
              {/* Decorative Floor */}
              <div className="absolute bottom-2 left-4 right-4 h-4 bg-gradient-to-t from-zinc-800 to-zinc-900 border-t border-zinc-700/50 rounded-full shadow-[0_4px_20px_rgba(0,0,0,0.8)] opacity-60"></div>

              {/* Left Character: Player Hero */}
              <motion.div 
                className="flex flex-col items-center relative z-10"
                animate={DIALOGUE_DATA[dialogueStep].speaker === 'player' ? {
                  y: [0, -10, 0],
                  scale: [1, 1.05, 1],
                } : { y: 0, scale: 0.95 }}
                transition={DIALOGUE_DATA[dialogueStep].speaker === 'player' ? {
                  repeat: Infinity,
                  duration: 0.8,
                  ease: "easeInOut"
                } : { duration: 0.3 }}
              >
                {DIALOGUE_DATA[dialogueStep].speaker === 'player' && (
                  <div className="absolute -inset-4 bg-red-600/15 blur-xl rounded-full animate-pulse -z-10"></div>
                )}
                <div 
                  className={`w-24 h-24 md:w-32 md:h-32 bg-no-repeat transition-all ${DIALOGUE_DATA[dialogueStep].speaker === 'player' ? 'brightness-110 filter drop-shadow-[0_0_8px_rgba(239,68,68,0.4)]' : 'brightness-75'}`}
                  style={{
                    backgroundImage: "url('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439981/player_mask_fmn9yv.png')",
                    backgroundSize: "400% 400%",
                    // Speaking uses dancing (row 2), listening uses idle (row 0)
                    backgroundPosition: `${(playerFrame * 100) / 3}% ${(DIALOGUE_DATA[dialogueStep].speaker === 'player' ? 2 : 0) * 33.33}%`
                  }}
                />
                <span className={`text-[10px] md:text-xs font-bold px-2 py-0.5 rounded border mt-2 ${
                  DIALOGUE_DATA[dialogueStep].speaker === 'player' 
                    ? 'bg-red-950/60 border-red-500/40 text-red-400' 
                    : 'bg-zinc-900/60 border-zinc-800 text-zinc-500'
                }`}>
                  ผู้กล้าผีตาโขน (คุณ)
                </span>
              </motion.div>

              {/* Right Character: Village Elder NPC with walking spring entrance */}
              <motion.div 
                className="flex flex-col items-center relative z-10"
                initial={{ x: 180, opacity: 0 }}
                animate={
                  DIALOGUE_DATA[dialogueStep].speaker === 'npc' ? {
                    x: 0,
                    opacity: 1,
                    y: [0, -8, 0],
                    scale: [1, 1.05, 1],
                  } : { x: 0, opacity: 1, y: 0, scale: 0.95 }
                }
                transition={
                  DIALOGUE_DATA[dialogueStep].speaker === 'npc' ? {
                    x: { type: "spring", stiffness: 40, damping: 12 },
                    opacity: { duration: 0.6 },
                    y: { repeat: Infinity, duration: 1.0, ease: "easeInOut" }
                  } : { x: { type: "spring", stiffness: 40, damping: 12 }, opacity: { duration: 0.6 } }
                }
              >
                {DIALOGUE_DATA[dialogueStep].speaker === 'npc' && (
                  <div className="absolute -inset-4 bg-yellow-500/15 blur-xl rounded-full animate-pulse -z-10"></div>
                )}
                <div 
                  className={`w-24 h-24 md:w-32 md:h-32 bg-no-repeat transition-all ${DIALOGUE_DATA[dialogueStep].speaker === 'npc' ? 'brightness-110 filter drop-shadow-[0_0_8px_rgba(245,158,11,0.4)]' : 'brightness-75'}`}
                  style={{
                    backgroundImage: "url('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439980/npc1_pdraha.png')",
                    backgroundSize: "200% 200%",
                    backgroundPosition: `${(npcFrame % 2) * 100}% ${Math.floor(npcFrame / 2) * 100}%`
                  }}
                />
                <span className={`text-[10px] md:text-xs font-bold px-2 py-0.5 rounded border mt-2 ${
                  DIALOGUE_DATA[dialogueStep].speaker === 'npc' 
                    ? 'bg-yellow-950/60 border-yellow-500/40 text-yellow-400' 
                    : 'bg-zinc-900/60 border-zinc-800 text-zinc-500'
                }`}>
                  ผู้เฒ่าปราชญ์ชุมชน
                </span>
              </motion.div>
            </div>

            {/* Bottom RPG Dialogue Box */}
            <div 
              onClick={() => {
                audioManager.playClick();
                if (dialogueStep < DIALOGUE_DATA.length - 1) {
                  setDialogueStep(s => s + 1);
                } else {
                  setDialogueActive(false);
                }
              }}
              className="w-full glass-panel cursor-pointer border-2 border-yellow-500/40 p-4 md:p-5 rounded-2xl bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950 shadow-[0_4px_30px_rgba(0,0,0,0.9)] hover:border-yellow-400/50 transition-all text-left relative min-h-[110px]"
            >
              <div className="absolute -top-3 left-4 bg-yellow-500 text-zinc-950 font-black text-[10px] md:text-xs px-3 py-0.5 rounded border border-yellow-400 uppercase tracking-widest">
                {DIALOGUE_DATA[dialogueStep].name}
              </div>

              <p className="text-zinc-100 text-sm md:text-base leading-relaxed mt-2.5 pr-8 select-none font-kanit">
                {DIALOGUE_DATA[dialogueStep].text}
              </p>

              <div className="absolute bottom-2.5 right-4 flex items-center gap-1.5 text-[10px] font-bold text-yellow-500 animate-pulse">
                <span>คลิกเพื่อถัดไป</span>
                <span className="animate-bounce">➡️</span>
              </div>
            </div>
          </div>
        )}

        {/* GAME WON / FINISH OVERLAY (After reading dialogue) */}
        {isWon && !dialogueActive && (
          <div className="absolute inset-0 bg-black/95 backdrop-blur-md flex flex-col items-center justify-center text-center p-6 z-30 animate-fade-in border-4 border-yellow-500/30 rounded-2xl overflow-y-auto">
            <div className="animate-bounce text-5xl mb-2">⭐ 🎭 ⭐</div>
            <h3 className="text-4xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-300 text-glow-yellow mb-1 tracking-widest uppercase animate-pulse">
              FINISH !
            </h3>
            <p className="text-yellow-500 text-xs font-bold tracking-widest uppercase mb-4">
              Dan Sai Peace Restored! - VICTORY ENDING
            </p>
            <p className="text-zinc-300 text-xs md:text-sm max-w-md mb-6 leading-relaxed">
              คุณผ่านการทดสอบอันยิ่งใหญ่ของเมืองด่านซ้ายแล้ว! ประเพณีผีตาโขนกลับมารุ่งโรจน์และร่มเย็นอีกครั้งด้วยฝีมือคุณปราบราชากลุ่มหน้ากากปีศาจลงได้!
            </p>

            {/* Stats Summary Panel */}
            <div className="glass-panel p-5 rounded-2xl w-full max-w-sm mb-6 space-y-3 border border-yellow-500/20 bg-gradient-to-b from-amber-950/20 to-black/80 shadow-2xl">
              <div className="text-xs font-bold text-yellow-500/90 tracking-wider uppercase border-b border-white/5 pb-1.5 text-center">
                บันทึกตำนานการผจญภัย
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-zinc-400">ระยะทางสำรวจทั้งหมด:</span>
                <span className="font-mono text-zinc-100 font-bold">{distance} เมตร</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-zinc-400">เก็บหน้ากากแดง 👹:</span>
                <span className="font-mono text-red-400 font-bold">{collectedMasks} อัน</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-zinc-400">เก็บกระดิ่งทอง 🔔:</span>
                <span className="font-mono text-yellow-400 font-bold">{collectedBells} ใบ</span>
              </div>
              <div className="flex justify-between items-center text-sm border-b border-white/10 pb-2">
                <span className="text-zinc-400">เก็บข้าวเหนียวกล่อง 🍚:</span>
                <span className="font-mono text-emerald-400 font-bold">{collectedRice} กล่อง</span>
              </div>
              <div className="flex justify-between items-center text-sm pt-1">
                <span className="text-yellow-400 font-bold">คะแนนรวมทั้งสิ้น:</span>
                <span className="font-mono text-yellow-400 text-glow font-extrabold text-2xl">{score}</span>
              </div>
            </div>

            {/* High score beat alert */}
            {score >= highScore && score > 0 && (
              <div className="mb-5 bg-yellow-950/50 border border-yellow-500/40 px-4 py-1.5 rounded-full flex items-center gap-1.5 text-xs text-yellow-400 font-bold animate-pulse">
                🏆 สุดยอดฝีมือ! คุณได้สร้างสถิติสูงสุดใหม่ระดับตำนาน!
              </div>
            )}

            <div className="flex flex-wrap gap-3.5 justify-center">
              <button
                onClick={handleRestart}
                className="px-6 py-3 bg-gradient-to-r from-yellow-500 via-amber-500 to-orange-500 hover:brightness-110 active:scale-95 rounded-xl font-extrabold text-zinc-950 transition-all cursor-pointer shadow-lg shadow-amber-950/60 flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4 text-zinc-950 stroke-[3]" />
                เล่นอีกรอบ (Play Again)
              </button>
              <button
                onClick={onBackToMenu}
                className="px-6 py-3 bg-zinc-950 hover:bg-zinc-900 active:scale-95 border border-white/10 rounded-xl text-zinc-300 transition-all cursor-pointer flex items-center gap-2"
              >
                <Home className="w-4 h-4" />
                กลับหน้าเมนูหลัก (Title)
              </button>
            </div>
          </div>
        )}

        {/* DEAD / GAME OVER OVERLAY */}
        {isDead && (
          <div className="absolute inset-0 bg-black/95 backdrop-blur-md flex flex-col items-center justify-center text-center p-6 z-30 animate-fade-in">
            <div className="animate-bounce text-4xl mb-2">👻</div>
            <h3 className="text-3xl md:text-4xl font-extrabold text-red-600 text-glow mb-1">
              สิ้นสุดการผจญภัย!
            </h3>
            <p className="text-zinc-500 text-xs mb-4">
              พลังงานหมดลงกลางป่าเขาลึกลับด่านซ้าย
            </p>

            {/* Score Breakdowns */}
            <div className="glass-panel p-4 rounded-2xl w-full max-w-sm mb-6 space-y-3.5 border border-white/5">
              <div className="flex justify-between items-center text-sm">
                <span className="text-zinc-400 font-medium">ระยะทางที่ไปได้:</span>
                <span className="font-mono text-zinc-200 font-semibold">{distance} เมตร</span>
              </div>
              <div className="flex justify-between items-center text-sm border-b border-white/10 pb-2">
                <span className="text-zinc-400 font-medium">คะแนนสุดท้าย:</span>
                <span className="font-mono text-red-500 text-glow font-bold text-xl">{score}</span>
              </div>
              
              {/* Items collected summary */}
              <div className="grid grid-cols-3 gap-2 text-center pt-1">
                <div className="bg-zinc-950/60 p-2 rounded-xl border border-white/5">
                  <div className="text-lg">👹</div>
                  <div className="text-zinc-300 font-bold font-mono">{collectedMasks}</div>
                  <div className="text-[9px] text-zinc-500">หน้ากาก</div>
                </div>
                <div className="bg-zinc-950/60 p-2 rounded-xl border border-white/5">
                  <div className="text-lg">🔔</div>
                  <div className="text-zinc-300 font-bold font-mono">{collectedBells}</div>
                  <div className="text-[9px] text-zinc-500">กระดิ่ง</div>
                </div>
                <div className="bg-zinc-950/60 p-2 rounded-xl border border-white/5">
                  <div className="text-lg">🍚</div>
                  <div className="text-zinc-300 font-bold font-mono">{collectedRice}</div>
                  <div className="text-[9px] text-zinc-500">ข้าวเหนียว</div>
                </div>
              </div>
            </div>

            {/* High score beat alert */}
            {score >= highScore && score > 0 && (
              <div className="mb-4 bg-red-950/40 border border-red-600/30 px-4 py-1.5 rounded-full flex items-center gap-1.5 text-xs text-red-500 font-semibold animate-pulse">
                ยินดีด้วย! คุณทำคะแนนสถิติใหม่สูงสุดแล้ว!
              </div>
            )}

            <div className="flex flex-wrap gap-3.5 justify-center">
              <button
                onClick={handleRestart}
                className="px-6 py-2.5 bg-gradient-to-r from-red-700 via-red-600 to-yellow-600 hover:brightness-110 rounded-xl font-bold text-white transition-all cursor-pointer shadow-lg shadow-red-950/50 flex items-center gap-1.5"
              >
                <RefreshCw className="w-4 h-4" />
                เล่นอีกครั้ง (Play Again)
              </button>
              <button
                onClick={onBackToMenu}
                className="px-6 py-2.5 bg-zinc-950 hover:bg-zinc-900 border border-white/10 rounded-xl text-zinc-300 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Home className="w-4 h-4" />
                กลับเมนูหลัก (Menu)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Guide controls under player during active gameplay */}
      {!isDead && !isPaused && (
        <div className="w-full flex flex-wrap gap-2.5 justify-between items-center text-xs text-zinc-500 mt-4 px-2 select-none z-10">
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <div>
              <span className="text-zinc-400 font-bold">เดิน (Move):</span>{' '}
              <kbd className="font-mono bg-zinc-950 px-1.5 py-0.5 rounded border border-white/5 text-zinc-300">W</kbd>{' '}
              <kbd className="font-mono bg-zinc-950 px-1.5 py-0.5 rounded border border-white/5 text-zinc-300">A</kbd>{' '}
              <kbd className="font-mono bg-zinc-950 px-1.5 py-0.5 rounded border border-white/5 text-zinc-300">S</kbd>{' '}
              <kbd className="font-mono bg-zinc-950 px-1.5 py-0.5 rounded border border-white/5 text-zinc-300">D</kbd>{' '}
              /{' '}
              <span className="text-zinc-400">ปุ่มลูกศร (Arrows)</span>
            </div>
            <div>
              <span className="text-zinc-400 font-bold">โจมตี (Attack):</span>{' '}
              <kbd className="font-mono bg-zinc-950 px-1.5 py-0.5 rounded border border-white/5 text-zinc-300">P</kbd>
            </div>
            <div>
              <span className="text-zinc-400 font-bold">เต้น/สกิล (Dance Skill):</span>{' '}
              <kbd className="font-mono bg-zinc-950 px-1.5 py-0.5 rounded border border-white/5 text-zinc-300">O</kbd>
            </div>
            <div>
              <span className="text-zinc-400 font-bold">พุ่งตัว (Dash):</span>{' '}
              <kbd className="font-mono bg-zinc-950 px-1.5 py-0.5 rounded border border-white/5 text-zinc-300">
                {getFriendlyKeyName(keyBindings.dash)}
              </kbd>
            </div>
          </div>
          <div>
            <span className="text-red-500 font-semibold">เคล็ดลับ:</span> เก็บ <span className="text-zinc-300">ข้าวเหนียว 🍚</span> เพื่อฟื้นเลือด! และกด <span className="text-zinc-300">O</span> เพื่อเต้นฟื้นพลังชีวิต!
          </div>
        </div>
      )}
    </div>
  );
}
