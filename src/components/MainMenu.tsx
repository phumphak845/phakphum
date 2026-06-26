import React, { useState, useEffect } from 'react';
import { Play, Settings, BookOpen, Sparkles, Volume2, VolumeX, Trophy, Key, Activity } from 'lucide-react';
import { audioManager } from '../utils/audio';

interface MainMenuProps {
  onStartGame: () => void;
  onOpenOptions: () => void;
  onOpenHowToPlay: () => void;
  highScore: number;
}

export default function MainMenu({
  onStartGame,
  onOpenOptions,
  onOpenHowToPlay,
  highScore
}: MainMenuProps) {
  const [bgmActive, setBgmActive] = useState(false);

  useEffect(() => {
    // Attempt auto play BGM on interaction or standard state
    const timer = setTimeout(() => {
      if (!bgmActive) {
        // Just warm up
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [bgmActive]);

  const handleToggleBgm = () => {
    if (bgmActive) {
      audioManager.stopBgm();
      setBgmActive(false);
    } else {
      audioManager.startBgm();
      setBgmActive(true);
    }
    audioManager.playClick();
  };

  const handleStart = () => {
    audioManager.playClick();
    if (!bgmActive) {
      audioManager.startBgm();
      setBgmActive(true);
    }
    onStartGame();
  };

  const handleOptions = () => {
    audioManager.playClick();
    onOpenOptions();
  };

  const handleHowToPlay = () => {
    audioManager.playClick();
    onOpenHowToPlay();
  };

  return (
    <div className="flex flex-col md:flex-row items-center justify-between min-h-[550px] w-full max-w-4xl bg-black/90 border border-red-950/40 rounded-3xl p-6 md:p-12 shadow-2xl relative overflow-hidden backdrop-blur-md">
      {/* Immersive Atmospheric background glow overlays */}
      <div className="absolute inset-0 bg-gradient-radial from-[#1e0505] to-[#030202] opacity-90 -z-10"></div>
      <div className="absolute -top-24 -left-24 w-[400px] h-[400px] bg-red-900/15 blur-[100px] rounded-full pointer-events-none -z-10"></div>
      <div className="absolute -bottom-24 -right-24 w-[500px] h-[500px] bg-yellow-900/10 blur-[120px] rounded-full pointer-events-none -z-10"></div>
      
      {/* Music Control Overlay Trigger */}
      <button
        onClick={handleToggleBgm}
        className="absolute top-4 right-4 p-2.5 rounded-xl bg-white/5 hover:bg-red-950/30 border border-white/10 hover:border-red-600/30 text-zinc-400 hover:text-zinc-100 transition-all cursor-pointer z-20 flex items-center gap-2 text-xs font-mono uppercase font-bold"
        title="เปิด/ปิด เสียงเพลงประกอบ (Toggle Music)"
      >
        <span>BGM</span>
        {bgmActive ? (
          <Volume2 className="w-4 h-4 text-green-500 animate-pulse" />
        ) : (
          <VolumeX className="w-4 h-4 text-zinc-500" />
        )}
      </button>

      {/* Left Column: Title & Animated Menu List */}
      <div className="w-full md:w-1/2 flex flex-col items-start gap-8 z-10 text-left pr-0 md:pr-6">
        <div className="flex flex-col gap-3">
          {/* Logo */}
          <div className="relative group animate-float self-start">
            <div className="absolute inset-0 bg-red-600/10 rounded-full blur-md opacity-50 group-hover:opacity-80 transition-opacity"></div>
            <img
              src="https://res.cloudinary.com/dsucg33fv/image/upload/v1782439979/logo_fj2ctz.png"
              alt="Dan Sai Adventure Logo"
              className="w-24 h-24 object-contain relative z-10 drop-shadow-[0_0_15px_rgba(239,68,68,0.4)] transition-transform duration-300 group-hover:scale-105"
              referrerPolicy="no-referrer"
            />
          </div>

          {/* Epic Game Title with Kanit Font */}
          <div className="mt-2 select-none">
            <h1 className="font-kanit text-5xl md:text-6xl font-extrabold italic tracking-tighter leading-none uppercase text-transparent bg-clip-text bg-gradient-to-r from-zinc-100 via-zinc-200 to-zinc-400">
              Dan Sai
            </h1>
            <h1 className="font-kanit text-5xl md:text-6xl font-extrabold italic tracking-tighter leading-none uppercase text-red-600 text-glow">
              Adventure
            </h1>
            <p className="text-gray-400 font-kanit tracking-widest uppercase text-xs mt-2 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-yellow-500" />
              <span>Experience the Spirit of Phi Ta Khon</span>
            </p>
          </div>
        </div>

        {/* Custom Immersive Style Menu Buttons */}
        <nav className="flex flex-col gap-3.5 w-full max-w-sm font-kanit text-xl">
          {/* START GAME */}
          <button
            onClick={handleStart}
            className="w-full py-3.5 px-5 text-left font-bold tracking-wide transition-all duration-200 border-l-4 bg-red-600/10 border-red-600 hover:bg-red-600/20 hover:pl-8 text-zinc-100 cursor-pointer flex items-center gap-3 group"
          >
            <Play className="w-4 h-4 fill-current text-red-500 transition-transform group-hover:scale-110" />
            <span>เข้าเริ่มเกม (START)</span>
          </button>

          {/* CONTROLS OPTIONS */}
          <button
            onClick={handleOptions}
            className="w-full py-3.5 px-5 text-left font-bold tracking-wide transition-all duration-200 border-l-4 border-transparent hover:border-red-600 hover:bg-red-600/20 hover:pl-8 text-zinc-300 hover:text-zinc-100 cursor-pointer flex items-center gap-3 group"
          >
            <Settings className="w-4 h-4 text-zinc-500 group-hover:text-red-500 transition-transform group-hover:rotate-45" />
            <span>ตั้งค่าปุ่มและเสียง (OPTIONS)</span>
          </button>

          {/* GUIDE / HOW TO PLAY */}
          <button
            onClick={handleHowToPlay}
            className="w-full py-3.5 px-5 text-left font-bold tracking-wide transition-all duration-200 border-l-4 border-transparent hover:border-red-600 hover:bg-red-600/20 hover:pl-8 text-zinc-300 hover:text-zinc-100 cursor-pointer flex items-center gap-3 group"
          >
            <BookOpen className="w-4 h-4 text-zinc-500 group-hover:text-red-500 transition-transform group-hover:translate-x-1" />
            <span>วิธีเล่นกติกา (HOW TO PLAY)</span>
          </button>
        </nav>
      </div>

      {/* Right Column: Interactive Glass Panel with Control Preview & High Score */}
      <div className="w-full md:w-1/2 flex flex-col gap-6 mt-8 md:mt-0 z-10 pl-0 md:pl-6">
        <div className="glass-panel rounded-2xl p-6 md:p-8 glow-red text-left relative overflow-hidden">
          {/* Decorative faint grid backdrops */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none"></div>

          <div className="flex justify-between items-center mb-6 relative z-10">
            <h2 className="font-kanit text-lg font-bold uppercase text-red-500 tracking-wider flex items-center gap-2">
              <Activity className="w-4 h-4 text-red-500 animate-pulse" />
              <span>ภาพรวมผู้เล่น / Play Status</span>
            </h2>
            <span className="px-3 py-1 bg-white/10 border border-white/5 rounded text-[10px] font-mono uppercase tracking-widest text-zinc-300">
              Active Profile
            </span>
          </div>

          <div className="space-y-4 relative z-10">
            {/* High Score Panel integrated inside Glass Panel */}
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center">
                  <Trophy className="w-5 h-5 text-yellow-500 text-glow-yellow animate-pulse" />
                </div>
                <div>
                  <h4 className="font-kanit text-sm font-semibold text-zinc-200">สถิติคะแนนสูงสุด</h4>
                  <p className="text-[10px] text-zinc-400 font-mono">DAN SAI HIGHSCORE RECORD</p>
                </div>
              </div>
              <div className="text-right">
                <span className="font-mono text-2xl font-black text-yellow-500 text-glow-yellow">
                  {highScore}
                </span>
                <span className="text-[10px] text-zinc-500 block">PTS</span>
              </div>
            </div>

            {/* Micro Quick Guide Preview inside Glass Panel */}
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
              <h4 className="font-kanit text-xs font-bold text-red-400 tracking-wider flex items-center gap-1.5 uppercase">
                <Key className="w-3.5 h-3.5" />
                <span>การควบคุมเบื้องต้น (Quick Controls)</span>
              </h4>
              
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex justify-between items-center py-1.5 border-b border-white/5">
                  <span className="text-zinc-400 font-kanit">เดินซ้าย / ขวา</span>
                  <span className="px-2 py-0.5 bg-white/10 rounded font-mono font-bold text-zinc-200">Arrows / Keys</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-white/5">
                  <span className="text-zinc-400 font-kanit">กระโดด (Jump)</span>
                  <span className="px-2 py-0.5 bg-white/10 rounded font-mono font-bold text-zinc-200">Up Arrow</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-white/5 col-span-2">
                  <span className="text-zinc-400 font-kanit">สกิลพุ่งตัว (Sprint Dash)</span>
                  <span className="px-2 py-0.5 bg-white/10 rounded font-mono font-bold text-zinc-200">Spacebar</span>
                </div>
              </div>

              <p className="text-[10px] text-zinc-500 font-kanit leading-relaxed pt-1">
                * หลบหลีกสิ่งกีดขวางในผืนป่าด่านซ้าย พร้อมเก็บหน้ากากและข้าวเหนียว เพื่อรักษาระดับพลังชีวิตของคุณให้นานที่สุด!
              </p>
            </div>
          </div>
        </div>

        {/* Build version info perfectly aligned with bottom right */}
        <div className="flex items-center gap-4 px-4 text-zinc-600 text-[10px] font-mono tracking-widest uppercase">
          <span>BUILD: v1.0.4-ALPHA</span>
          <span className="w-1.5 h-1.5 bg-red-900/40 rounded-full"></span>
          <span>DAN SAI DEV TEAM 2026</span>
        </div>
      </div>

      {/* Decorative Bottom Line Accent */}
      <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-red-600 to-transparent opacity-40"></div>
    </div>
  );
}
