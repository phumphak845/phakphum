import React, { useState, useEffect } from 'react';
import { Settings, Volume2, VolumeX, RefreshCw, Key, ShieldAlert, ArrowLeft } from 'lucide-react';
import { KeyBindings } from '../types';
import { audioManager } from '../utils/audio';

interface OptionsMenuProps {
  keyBindings: KeyBindings;
  onUpdateKeyBindings: (bindings: KeyBindings) => void;
  sfxVolume: number;
  bgmVolume: number;
  onUpdateVolumes: (sfx: number, bgm: number) => void;
  onBack: () => void;
}

export default function OptionsMenu({
  keyBindings,
  onUpdateKeyBindings,
  sfxVolume,
  bgmVolume,
  onUpdateVolumes,
  onBack
}: OptionsMenuProps) {
  const [activeBinding, setActiveBinding] = useState<keyof KeyBindings | null>(null);
  const [localSfx, setLocalSfx] = useState(sfxVolume);
  const [localBgm, setLocalBgm] = useState(bgmVolume);

  // Default keybindings for reference
  const defaultBindings: KeyBindings = {
    moveLeft: 'ArrowLeft',
    moveRight: 'ArrowRight',
    jump: 'ArrowUp',
    dash: 'Space'
  };

  useEffect(() => {
    // Listen for keypress when binding is active
    if (!activeBinding) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      
      if (e.key === 'Escape') {
        setActiveBinding(null);
        audioManager.playClick();
        return;
      }

      const newKey = e.code || e.key;
      
      const updated = {
        ...keyBindings,
        [activeBinding]: newKey
      };

      onUpdateKeyBindings(updated);
      setActiveBinding(null);
      audioManager.playCollect(); // Confirm sound
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeBinding, keyBindings, onUpdateKeyBindings]);

  const handleResetBindings = () => {
    onUpdateKeyBindings(defaultBindings);
    audioManager.playClick();
  };

  const handleSfxChange = (val: number) => {
    setLocalSfx(val);
    onUpdateVolumes(val, localBgm);
    audioManager.setVolumes(val, localBgm);
    audioManager.playClick();
  };

  const handleBgmChange = (val: number) => {
    setLocalBgm(val);
    onUpdateVolumes(localSfx, val);
    audioManager.setVolumes(localSfx, val);
  };

  const getFriendlyKeyName = (key: string) => {
    if (key.startsWith('Arrow')) {
      if (key === 'ArrowUp') return '↑ ปุมลูกศรบน (UP)';
      if (key === 'ArrowDown') return '↓ ปุ่มลูกศรล่าง (DOWN)';
      if (key === 'ArrowLeft') return '← ปุ่มลูกศรซ้าย (LEFT)';
      if (key === 'ArrowRight') return '→ ปุ่มลูกศรขวา (RIGHT)';
    }
    if (key === 'Space') return 'SPACEBAR (ปุ่มยาว)';
    if (key.startsWith('Key')) return `ปุ่ม ${key.replace('Key', '')}`;
    return `ปุ่ม ${key.toUpperCase()}`;
  };

  const handleBack = () => {
    audioManager.playClick();
    onBack();
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[500px] w-full max-w-2xl bg-black/95 border border-red-950/40 rounded-3xl p-6 md:p-10 shadow-2xl relative overflow-hidden backdrop-blur-md">
      {/* Immersive Atmospheric background glow overlays */}
      <div className="absolute inset-0 bg-gradient-radial from-[#1e0505] to-[#030202] opacity-90 -z-10"></div>
      <div className="absolute -top-16 -right-16 w-32 h-32 bg-red-600/10 rounded-full blur-2xl"></div>
      <div className="absolute -bottom-16 -left-16 w-32 h-32 bg-yellow-600/10 rounded-full blur-2xl"></div>

      {/* Decorative top strip */}
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-red-600 to-transparent"></div>

      {/* Header */}
      <div className="flex items-center gap-3 mb-6 z-10">
        <Settings className="w-7 h-7 text-red-500 animate-spin-slow text-glow" />
        <h2 className="text-2xl md:text-3xl font-bold font-kanit text-zinc-100 tracking-wider">
          ตัวเลือกการปรับแต่ง / OPTIONS
        </h2>
      </div>

      <div className="w-full space-y-6 font-kanit z-10">
        {/* SECTION 1: KEY BINDINGS */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2 text-zinc-200">
              <Key className="w-5 h-5 text-red-500" />
              <h3 className="font-bold text-base md:text-lg text-zinc-200 uppercase tracking-wide">ปุ่มการบังคับ</h3>
            </div>
            <button
              onClick={handleResetBindings}
              className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-red-400 transition-colors bg-white/5 px-3 py-1 rounded-lg border border-white/10 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              คืนค่าเดิม (Reset)
            </button>
          </div>

          {activeBinding && (
            <div className="bg-red-950/30 border border-red-900/40 text-red-400 text-xs py-2 px-3 rounded-xl text-center animate-pulse flex items-center justify-center gap-2">
              <ShieldAlert className="w-4 h-4" />
              <span>กำลังรอปุ่มที่คุณต้องการกด... (หรือกด Escape เพื่อยกเลิก)</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-sm">
            {/* MOVE LEFT */}
            <div className="flex items-center justify-between bg-white/5 p-3 rounded-xl border border-white/5 hover:border-red-600/20 transition-colors">
              <div className="flex flex-col text-left">
                <span className="font-semibold text-zinc-200">เดินซ้าย / Move Left</span>
                <span className="text-[11px] text-zinc-400 font-light">ไปทางซ้าย</span>
              </div>
              <button
                onClick={() => {
                  audioManager.playClick();
                  setActiveBinding('moveLeft');
                }}
                disabled={activeBinding !== null}
                className={`min-w-[120px] py-1.5 px-3 rounded-lg text-center font-mono text-xs font-bold transition-all border cursor-pointer ${
                  activeBinding === 'moveLeft'
                    ? 'bg-red-600 text-white border-red-500'
                    : 'bg-zinc-950 text-red-400 border-white/10 hover:border-red-600/30 hover:bg-red-950/20'
                }`}
              >
                {activeBinding === 'moveLeft' ? 'กดปุ่ม...' : getFriendlyKeyName(keyBindings.moveLeft)}
              </button>
            </div>

            {/* MOVE RIGHT */}
            <div className="flex items-center justify-between bg-white/5 p-3 rounded-xl border border-white/5 hover:border-red-600/20 transition-colors">
              <div className="flex flex-col text-left">
                <span className="font-semibold text-zinc-200">เดินขวา / Move Right</span>
                <span className="text-[11px] text-zinc-400 font-light">ไปทางขวา</span>
              </div>
              <button
                onClick={() => {
                  audioManager.playClick();
                  setActiveBinding('moveRight');
                }}
                disabled={activeBinding !== null}
                className={`min-w-[120px] py-1.5 px-3 rounded-lg text-center font-mono text-xs font-bold transition-all border cursor-pointer ${
                  activeBinding === 'moveRight'
                    ? 'bg-red-600 text-white border-red-500'
                    : 'bg-zinc-950 text-red-400 border-white/10 hover:border-red-600/30 hover:bg-red-950/20'
                }`}
              >
                {activeBinding === 'moveRight' ? 'กดปุ่ม...' : getFriendlyKeyName(keyBindings.moveRight)}
              </button>
            </div>

            {/* JUMP */}
            <div className="flex items-center justify-between bg-white/5 p-3 rounded-xl border border-white/5 hover:border-red-600/20 transition-colors">
              <div className="flex flex-col text-left">
                <span className="font-semibold text-zinc-200">กระโดด / Jump</span>
                <span className="text-[11px] text-zinc-400 font-light">กดซ้ำเพื่อกระโดดสองชั้นได้</span>
              </div>
              <button
                onClick={() => {
                  audioManager.playClick();
                  setActiveBinding('jump');
                }}
                disabled={activeBinding !== null}
                className={`min-w-[120px] py-1.5 px-3 rounded-lg text-center font-mono text-xs font-bold transition-all border cursor-pointer ${
                  activeBinding === 'jump'
                    ? 'bg-red-600 text-white border-red-500'
                    : 'bg-zinc-950 text-red-400 border-white/10 hover:border-red-600/30 hover:bg-red-950/20'
                }`}
              >
                {activeBinding === 'jump' ? 'กดปุ่ม...' : getFriendlyKeyName(keyBindings.jump)}
              </button>
            </div>

            {/* DASH */}
            <div className="flex items-center justify-between bg-white/5 p-3 rounded-xl border border-white/5 hover:border-red-600/20 transition-colors">
              <div className="flex flex-col text-left">
                <span className="font-semibold text-zinc-200">พุ่งตัว / Dash</span>
                <span className="text-[11px] text-zinc-400 font-light">พุ่งตัวหลบการโจมตี</span>
              </div>
              <button
                onClick={() => {
                  audioManager.playClick();
                  setActiveBinding('dash');
                }}
                disabled={activeBinding !== null}
                className={`min-w-[120px] py-1.5 px-3 rounded-lg text-center font-mono text-xs font-bold transition-all border cursor-pointer ${
                  activeBinding === 'dash'
                    ? 'bg-red-600 text-white border-red-500'
                    : 'bg-zinc-950 text-red-400 border-white/10 hover:border-red-600/30 hover:bg-red-950/20'
                }`}
              >
                {activeBinding === 'dash' ? 'กดปุ่ม...' : getFriendlyKeyName(keyBindings.dash)}
              </button>
            </div>
          </div>
        </div>

        {/* SECTION 2: AUDIO SETTINGS */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-5">
          <div className="flex items-center gap-2 text-zinc-200 border-b border-white/10 pb-2.5">
            <Volume2 className="w-5 h-5 text-red-500" />
            <h3 className="font-bold text-base md:text-lg text-zinc-200 uppercase tracking-wide">ระดับเสียงเกม</h3>
          </div>

          <div className="space-y-4">
            {/* SFX VOLUME */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-sm">
                <span className="text-zinc-300 font-medium">เสียงเอฟเฟกต์ (Sound Effects)</span>
                <span className="text-red-400 font-mono text-xs font-bold">{Math.round(localSfx * 100)}%</span>
              </div>
              <div className="flex items-center gap-3 bg-zinc-950/50 p-3 rounded-xl border border-white/5">
                <VolumeX className="w-4 h-4 text-zinc-500" />
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={localSfx}
                  onChange={(e) => handleSfxChange(parseFloat(e.target.value))}
                  className="w-full accent-red-600 cursor-pointer h-1.5 bg-zinc-800 rounded-lg appearance-none"
                />
                <Volume2 className="w-4 h-4 text-zinc-300" />
              </div>
            </div>

            {/* BGM VOLUME */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-sm">
                <span className="text-zinc-300 font-medium">เพลงประกอบฉาก (Background Music Loop)</span>
                <span className="text-red-400 font-mono text-xs font-bold">{Math.round(localBgm * 100)}%</span>
              </div>
              <div className="flex items-center gap-3 bg-zinc-950/50 p-3 rounded-xl border border-white/5">
                <VolumeX className="w-4 h-4 text-zinc-500" />
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={localBgm}
                  onChange={(e) => handleBgmChange(parseFloat(e.target.value))}
                  className="w-full accent-red-600 cursor-pointer h-1.5 bg-zinc-800 rounded-lg appearance-none"
                />
                <Volume2 className="w-4 h-4 text-zinc-300" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Back Button */}
      <button
        onClick={handleBack}
        className="mt-6 flex items-center gap-2 bg-zinc-950 hover:bg-red-950/20 hover:text-red-400 text-zinc-300 font-kanit font-bold px-6 py-2.5 rounded-xl border border-white/10 hover:border-red-600/40 transition-all shadow-md group cursor-pointer z-10"
      >
        <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
        บันทึก & กลับ / Save & Back
      </button>
    </div>
  );
}
