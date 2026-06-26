import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import MainMenu from './components/MainMenu';
import OptionsMenu from './components/OptionsMenu';
import HowToPlay from './components/HowToPlay';
import GameCanvas from './components/GameCanvas';
import { GameView, KeyBindings } from './types';
import { audioManager } from './utils/audio';

export default function App() {
  const [currentView, setCurrentView] = useState<GameView>('MENU');
  
  // Custom Controls State (Load from LocalStorage or use defaults)
  const [keyBindings, setKeyBindings] = useState<KeyBindings>(() => {
    const saved = localStorage.getItem('dan_sai_controls');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // Fallback
      }
    }
    return {
      moveLeft: 'ArrowLeft',
      moveRight: 'ArrowRight',
      jump: 'ArrowUp',
      dash: 'Space'
    };
  });

  // Sound levels (Load from LocalStorage or use defaults)
  const [sfxVolume, setSfxVolume] = useState<number>(() => {
    const saved = localStorage.getItem('dan_sai_sfx_vol');
    return saved !== null ? parseFloat(saved) : 0.5;
  });

  const [bgmVolume, setBgmVolume] = useState<number>(() => {
    const saved = localStorage.getItem('dan_sai_bgm_vol');
    return saved !== null ? parseFloat(saved) : 0.35;
  });

  // High Score State (Load from LocalStorage or use defaults)
  const [highScore, setHighScore] = useState<number>(() => {
    const saved = localStorage.getItem('dan_sai_highscore');
    return saved ? parseInt(saved, 10) : 0;
  });

  // Sync initial volume values with audioManager on startup
  useEffect(() => {
    audioManager.setVolumes(sfxVolume, bgmVolume);
  }, [sfxVolume, bgmVolume]);

  const handleUpdateKeyBindings = (newBindings: KeyBindings) => {
    setKeyBindings(newBindings);
    localStorage.setItem('dan_sai_controls', JSON.stringify(newBindings));
  };

  const handleUpdateVolumes = (sfx: number, bgm: number) => {
    setSfxVolume(sfx);
    setBgmVolume(bgm);
    localStorage.setItem('dan_sai_sfx_vol', sfx.toString());
    localStorage.setItem('dan_sai_bgm_vol', bgm.toString());
  };

  const handleUpdateHighScore = (score: number) => {
    setHighScore(score);
    localStorage.setItem('dan_sai_highscore', score.toString());
  };

  // Safe wrapper to play sound effect when entering game scenes
  const handleStartGame = () => {
    setCurrentView('GAME');
  };

  return (
    <div className="min-h-screen w-full bg-gradient-radial from-[#150404] via-[#030101] to-[#000000] text-zinc-100 flex items-center justify-center p-4 relative overflow-hidden select-none retro-scanlines">
      {/* Mystical misty ambient backdrop lights */}
      <div className="absolute top-1/2 left-1/3 w-[350px] h-[350px] bg-red-800/10 rounded-full blur-[120px] pointer-events-none -translate-y-1/2"></div>
      <div className="absolute top-1/2 right-1/3 w-[300px] h-[300px] bg-yellow-600/10 rounded-full blur-[100px] pointer-events-none -translate-y-1/2"></div>
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 w-[400px] h-[150px] bg-green-800/5 rounded-full blur-[80px] pointer-events-none"></div>

      {/* Main Container Wrapper */}
      <div className="relative z-10 w-full max-w-4xl flex justify-center items-center">
        <AnimatePresence mode="wait">
          {currentView === 'MENU' && (
            <motion.div
              key="menu"
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -15 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="w-full flex justify-center"
            >
              <MainMenu
                onStartGame={handleStartGame}
                onOpenOptions={() => setCurrentView('OPTIONS')}
                onOpenHowToPlay={() => setCurrentView('HOW_TO_PLAY')}
                highScore={highScore}
              />
            </motion.div>
          )}

          {currentView === 'OPTIONS' && (
            <motion.div
              key="options"
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -15 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="w-full flex justify-center"
            >
              <OptionsMenu
                keyBindings={keyBindings}
                onUpdateKeyBindings={handleUpdateKeyBindings}
                sfxVolume={sfxVolume}
                bgmVolume={bgmVolume}
                onUpdateVolumes={handleUpdateVolumes}
                onBack={() => setCurrentView('MENU')}
              />
            </motion.div>
          )}

          {currentView === 'HOW_TO_PLAY' && (
            <motion.div
              key="how-to-play"
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -15 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="w-full flex justify-center"
            >
              <HowToPlay
                keyBindings={keyBindings}
                onBack={() => setCurrentView('MENU')}
              />
            </motion.div>
          )}

          {currentView === 'GAME' && (
            <motion.div
              key="game"
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -25 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className="w-full flex justify-center"
            >
              <GameCanvas
                keyBindings={keyBindings}
                onGameOver={(score) => {
                  // Game over handles score updates and sounds internally
                }}
                onBackToMenu={() => {
                  audioManager.stopBgm();
                  setCurrentView('MENU');
                }}
                highScore={highScore}
                onUpdateHighScore={handleUpdateHighScore}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Floating Traditional Loei Lantern shapes on background for atmosphere */}
      <div className="absolute top-12 left-12 w-6 h-10 border border-red-500/10 bg-red-600/5 rounded-t-lg rounded-b-xl pointer-events-none animate-pulse hidden md:block"></div>
      <div className="absolute top-24 right-16 w-8 h-12 border border-yellow-500/10 bg-yellow-600/5 rounded-t-lg rounded-b-xl pointer-events-none animate-pulse delay-700 hidden md:block"></div>
    </div>
  );
}
