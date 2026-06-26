import React from 'react';
import { BookOpen, Key, Award, ArrowLeft, Heart, Zap, Sparkles } from 'lucide-react';
import { KeyBindings } from '../types';
import { audioManager } from '../utils/audio';

interface HowToPlayProps {
  onBack: () => void;
  keyBindings: KeyBindings;
}

export default function HowToPlay({ onBack, keyBindings }: HowToPlayProps) {
  const handleBack = () => {
    audioManager.playClick();
    onBack();
  };

  const getFriendlyKeyName = (key: string) => {
    if (key.startsWith('Arrow')) return key.replace('Arrow', '↑ ');
    if (key === ' ') return 'SPACEBAR';
    if (key.startsWith('Key')) return key.replace('Key', '');
    return key.toUpperCase();
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[500px] w-full max-w-2xl bg-black/95 border border-red-950/40 rounded-3xl p-6 md:p-10 shadow-2xl relative overflow-hidden backdrop-blur-md">
      {/* Immersive Atmospheric background glow overlays */}
      <div className="absolute inset-0 bg-gradient-radial from-[#1e0505] to-[#030202] opacity-90 -z-10"></div>
      <div className="absolute -top-16 -left-16 w-32 h-32 bg-red-600/10 rounded-full blur-2xl"></div>
      <div className="absolute -bottom-16 -right-16 w-32 h-32 bg-yellow-600/10 rounded-full blur-2xl"></div>

      {/* Decorative Top Accent Line */}
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-red-600 to-transparent"></div>

      {/* Header */}
      <div className="flex items-center gap-3 mb-6 z-10">
        <BookOpen className="w-7 h-7 text-red-500 text-glow animate-pulse" />
        <h2 className="text-2xl md:text-3xl font-bold font-kanit text-zinc-100 tracking-wider">
          วิธีเล่น / HOW TO PLAY
        </h2>
      </div>

      <div className="w-full space-y-6 text-zinc-300 font-kanit z-10">
        {/* Cultural Lore Card inside Glass Panel */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-2 text-left">
          <div className="flex items-center gap-2 text-red-500">
            <Sparkles className="w-4 h-4 text-red-500 animate-pulse" />
            <h3 className="font-bold text-base md:text-lg text-zinc-100 uppercase tracking-wide">ตำนานด่านซ้าย & ผีตาโขน</h3>
          </div>
          <p className="text-sm leading-relaxed text-zinc-400">
            ในเทศกาล <span className="text-red-500 font-semibold">"ผีตาโขน"</span> ณ อำเภอด่านซ้าย จังหวัดเลย เหล่าผู้คนสวมใส่หน้ากากหลากสีสัน เต้นรำร้องรำทำเพลงเสียงดังกังวาน! 
            ในเกมนี้ คุณคือหนุ่มน้อยสวมหน้ากากผีตาโขนออกผจญภัย เพื่อเก็บรวบรวมหน้ากากศักดิ์สิทธิ์และกระดิ่งคอวัวที่สาบสูญไปในผืนป่าแห่งด่านซ้าย พร้อมทั้งหลบหลีกเหล่าอุปสรรคและจิตวิญญาณแห่งขุนเขา!
          </p>
        </div>

        {/* Current Custom Controls & Items Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Controls Panel */}
          <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-3 text-left">
            <div className="flex items-center gap-2 text-red-500">
              <Key className="w-4 h-4" />
              <h3 className="font-bold text-sm md:text-base text-zinc-200 uppercase tracking-wider">การบังคับ (Controls)</h3>
            </div>
            
            <div className="space-y-2 text-xs md:text-sm">
              <div className="flex justify-between items-center bg-zinc-950/60 px-3 py-2 rounded-xl border border-white/5">
                <span className="text-zinc-400">ซ้าย / Left</span>
                <span className="font-mono bg-red-950/40 text-red-400 px-2.5 py-0.5 rounded-lg border border-red-900/30 font-bold">
                  {getFriendlyKeyName(keyBindings.moveLeft)}
                </span>
              </div>
              <div className="flex justify-between items-center bg-zinc-950/60 px-3 py-2 rounded-xl border border-white/5">
                <span className="text-zinc-400">ขวา / Right</span>
                <span className="font-mono bg-red-950/40 text-red-400 px-2.5 py-0.5 rounded-lg border border-red-900/30 font-bold">
                  {getFriendlyKeyName(keyBindings.moveRight)}
                </span>
              </div>
              <div className="flex justify-between items-center bg-zinc-950/60 px-3 py-2 rounded-xl border border-white/5">
                <span className="text-zinc-400">กระโดด / Jump</span>
                <span className="font-mono bg-red-950/40 text-red-400 px-2.5 py-0.5 rounded-lg border border-red-900/30 font-bold">
                  {getFriendlyKeyName(keyBindings.jump)}
                </span>
              </div>
              <div className="flex justify-between items-center bg-zinc-950/60 px-3 py-2 rounded-xl border border-white/5">
                <span className="text-zinc-400">พุ่งตัว / Dash</span>
                <span className="font-mono bg-red-950/40 text-red-400 px-2.5 py-0.5 rounded-lg border border-red-900/30 font-bold">
                  {getFriendlyKeyName(keyBindings.dash)}
                </span>
              </div>
            </div>
          </div>

          {/* Gameplay Score / Powerups */}
          <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-3 text-left">
            <div className="flex items-center gap-2 text-red-500">
              <Award className="w-4 h-4" />
              <h3 className="font-bold text-sm md:text-base text-zinc-200 uppercase tracking-wider">การเก็บแต้ม (Items)</h3>
            </div>

            <div className="space-y-3 text-xs md:text-sm">
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-sm shadow-md">👹</div>
                <div>
                  <div className="font-semibold text-zinc-200">หน้ากาก / Mask</div>
                  <div className="text-red-400 text-xs font-mono">+100 PTS (คะแนน)</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-sm shadow-md">🔔</div>
                <div>
                  <div className="font-semibold text-zinc-200">กระดิ่งคอวัว / Bell</div>
                  <div className="text-red-400 text-xs font-mono">+50 PTS (คะแนน)</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-sm shadow-md">🍚</div>
                <div>
                  <div className="font-semibold text-zinc-200">ข้าวเหนียว / Sticky Rice</div>
                  <div className="text-green-400 text-xs font-mono">+10 HP (ฟื้นฟูพลังชีวิต)</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Tips Inside Glass Overlay */}
        <div className="glass-panel p-4 rounded-2xl border border-white/5 text-center text-xs md:text-sm space-y-1">
          <div className="text-red-400 font-bold flex justify-center items-center gap-1.5">
            <Zap className="w-4 h-4 animate-pulse text-red-500" /> เคล็ดลับการพุ่งตัว (Dash Technique)
          </div>
          <p className="text-zinc-400 leading-relaxed">
            ใช้ปุ่มพุ่งตัว (<span className="text-zinc-200 font-semibold">{getFriendlyKeyName(keyBindings.dash)}</span>) ในการทะยานผ่านสิ่งกีดขวางและศัตรูอย่างรวดเร็ว! 
            และสามารถไปที่หน้า <span className="text-red-400 underline cursor-pointer">Options</span> เพื่อปรับแต่งปุ่มควบคุมได้ตามความถนัดของคุณ
          </p>
        </div>
      </div>

      {/* Back Button */}
      <button
        onClick={handleBack}
        className="mt-6 flex items-center gap-2 bg-zinc-950 hover:bg-red-950/20 hover:text-red-400 text-zinc-300 font-kanit font-bold px-6 py-2.5 rounded-xl border border-white/10 hover:border-red-600/40 transition-all shadow-md group cursor-pointer z-10"
      >
        <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
        กลับหน้าหลัก / Back to Menu
      </button>
    </div>
  );
}
