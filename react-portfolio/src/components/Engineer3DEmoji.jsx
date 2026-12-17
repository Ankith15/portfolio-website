import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Sparkles, Heart } from 'lucide-react';

export default function Engineer3DEmoji() {
  const containerRef = useRef(null);
  const [isWavingFast, setIsWavingFast] = useState(false);

  // Mouse coordinates normalized from -1 to 1
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  // Framer Motion fluid spring physics for 3D rotation
  const springConfig = { stiffness: 220, damping: 22, mass: 0.5 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  // 3D rotation based on cursor
  const rotateY = useTransform(smoothX, [-1, 1], [-26, 26]);
  const rotateX = useTransform(smoothY, [-1, 1], [18, -18]);

  // Parallax offsets for floating emojis at different depth layers
  const depth40X = useTransform(smoothX, [-1, 1], [-22, 22]);
  const depth40Y = useTransform(smoothY, [-1, 1], [-18, 18]);

  const depth60X = useTransform(smoothX, [-1, 1], [-35, 35]);
  const depth60Y = useTransform(smoothY, [-1, 1], [-28, 28]);

  const depth50X = useTransform(smoothX, [-1, 1], [-28, 28]);
  const depth50Y = useTransform(smoothY, [-1, 1], [-22, 22]);

  const depth70X = useTransform(smoothX, [-1, 1], [-42, 42]);
  const depth70Y = useTransform(smoothY, [-1, 1], [-34, 34]);

  // Shadow displacement on 3D floor
  const shadowX = useTransform(smoothX, [-1, 1], [-20, 20]);
  const shadowY = useTransform(smoothY, [-1, 1], [10, 30]);

  const handlePointerMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left - rect.width / 2) / (rect.width / 2)) * 1.1;
    const y = ((e.clientY - rect.top - rect.height / 2) / (rect.height / 2)) * 1.1;

    mouseX.set(Math.max(-1, Math.min(1, x)));
    mouseY.set(Math.max(-1, Math.min(1, y)));
  };

  const handlePointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const handleTap = () => {
    setIsWavingFast(true);
    setTimeout(() => setIsWavingFast(false), 1600);
  };

  // 3D Extruded text shadow style (gives physical 3D extrusion depth)
  const extrudedStyle = {
    textShadow: `
      1px 1px 0 #1B4630, 
      2px 2px 0 #1B4630, 
      3px 3px 0 #1B4630, 
      4px 4px 0 #12301F, 
      5px 5px 0 #12301F, 
      6px 6px 0 #12301F, 
      7px 7px 0 #12301F, 
      8px 8px 0 #12301F, 
      9px 9px 0 #12301F, 
      10px 10px 0 #12301F, 
      0 26px 20px rgba(18, 48, 31, 0.38)
    `,
  };

  const emoExtrudedStyle = {
    textShadow: `
      1px 1px 0 #1B4630, 
      2px 2px 0 #1B4630, 
      3px 3px 0 #12301F, 
      4px 4px 0 #12301F, 
      5px 5px 0 #12301F, 
      6px 6px 0 #12301F, 
      0 18px 14px rgba(18, 48, 31, 0.35)
    `,
  };

  return (
    <div className="relative w-full max-w-[460px] mx-auto flex flex-col items-center select-none">
      {/* 3D Scene Container */}
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={handleTap}
        className="relative w-full h-[470px] sm:h-[510px] flex items-center justify-center cursor-pointer"
        style={{ perspective: 1100 }}
      >
        {/* Ambient Stage Pedestal Platform (3D perspective floor base) */}
        <motion.div
          style={{
            x: shadowX,
            y: shadowY,
            transformStyle: 'preserve-3d',
            transform: 'rotateX(62deg) translateZ(-40px)',
          }}
          className="absolute bottom-10 w-[290px] sm:w-[330px] h-[78px] rounded-full bg-[#12301F]/80 opacity-90 shadow-[0_32px_45px_-10px_rgba(18,48,31,0.5)] pointer-events-none"
        />

        {/* Central 3D Software Engineer with Laptop */}
        <motion.div
          style={{
            rotateX,
            rotateY,
            transformStyle: 'preserve-3d',
          }}
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.95 }}
          className="relative flex items-center justify-center will-change-transform"
        >
          {/* Floating "Hi, Hello!" Speech Bubble Badge */}
          <motion.div
            style={{
              transform: 'translateZ(55px)',
            }}
            animate={{
              y: [0, -6, 0],
            }}
            transition={{
              duration: 2.8,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="absolute -top-8 -left-4 z-20 px-3.5 py-1.5 rounded-2xl bg-white border-2 border-[#12301F] shadow-lg shadow-[#12301F]/15 flex items-center gap-1.5 font-bold text-xs text-[#12301F] pointer-events-none"
          >
            <span>Hi, Hello!</span>
            <span className="text-sm">✨</span>
          </motion.div>

          {/* Bobbing Body Motion */}
          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
            className="relative"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* 3D Software Engineer with Laptop Emoji */}
            <span
              role="img"
              aria-label="Software engineer working with laptop"
              style={extrudedStyle}
              className="block text-[10.5rem] sm:text-[12.5rem] leading-none filter drop-shadow-xl select-none"
            >
              🧑‍💻
            </span>

            {/* 3D Waving Hand (Animated waving continuous cycle + rapid wave on click) */}
            <motion.span
              role="img"
              aria-label="Waving hand saying hi hello"
              style={{
                ...extrudedStyle,
                transformOrigin: '70% 80%',
                transform: 'translateZ(38px)',
              }}
              animate={
                isWavingFast
                  ? { rotate: [0, 38, -28, 38, -28, 32, 0] }
                  : { rotate: [0, 24, -14, 24, -14, 18, 0, 0, 0, 0] }
              }
              transition={
                isWavingFast
                  ? { duration: 0.7, repeat: 2, ease: 'easeInOut' }
                  : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }
              }
              className="absolute -top-[5%] -right-[18%] sm:-right-[22%] text-[3.8rem] sm:text-[4.6rem] leading-none select-none cursor-pointer"
            >
              👋
            </motion.span>
          </motion.div>

          {/* 3D Floating "AI Engineer" Status Pill */}
          <motion.div
            style={{ transform: 'translateZ(45px)' }}
            className="absolute -bottom-2 px-4 py-1.5 rounded-full bg-[#12301F] text-white flex items-center gap-2 shadow-lg shadow-black/20 pointer-events-none"
          >
            <span className="w-2 h-2 rounded-full bg-[#00F5A0] shadow-[0_0_8px_#00F5A0] animate-pulse" />
            <span className="text-xs font-semibold tracking-wide">Coding &amp; Waving</span>
          </motion.div>
        </motion.div>

        {/* Floating 3D Emojis with Real Parallax Depth */}

        {/* 1. Neural Brain Emoji (Top Left) */}
        <motion.div
          style={{
            x: depth40X,
            y: depth40Y,
            transformStyle: 'preserve-3d',
            transform: 'translateZ(50px)',
          }}
          className="absolute top-[4%] left-[4%] pointer-events-none"
        >
          <motion.span
            role="img"
            aria-label="Neural AI Brain"
            style={emoExtrudedStyle}
            animate={{ y: [0, -14, 0], rotateY: [-24, 24, -24] }}
            transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
            className="block text-[3.2rem] sm:text-[3.8rem] leading-none"
          >
            🧠
          </motion.span>
        </motion.div>

        {/* 2. Agentic Robot Emoji (Top Right) */}
        <motion.div
          style={{
            x: depth60X,
            y: depth60Y,
            transformStyle: 'preserve-3d',
            transform: 'translateZ(65px)',
          }}
          className="absolute top-[8%] right-[2%] pointer-events-none"
        >
          <motion.span
            role="img"
            aria-label="Agentic AI Robot"
            style={emoExtrudedStyle}
            animate={{ y: [0, -16, 0], rotateY: [24, -24, 24] }}
            transition={{ duration: 5.4, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
            className="block text-[3.2rem] sm:text-[3.8rem] leading-none"
          >
            🤖
          </motion.span>
        </motion.div>

        {/* 3. Code Laptop Emoji (Bottom Left) */}
        <motion.div
          style={{
            x: depth50X,
            y: depth50Y,
            transformStyle: 'preserve-3d',
            transform: 'translateZ(55px)',
          }}
          className="absolute bottom-[16%] left-[1%] pointer-events-none"
        >
          <motion.span
            role="img"
            aria-label="Laptop Code"
            style={emoExtrudedStyle}
            animate={{ y: [0, -12, 0], rotateY: [-20, 20, -20] }}
            transition={{ duration: 5.1, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
            className="block text-[3rem] sm:text-[3.5rem] leading-none"
          >
            💻
          </motion.span>
        </motion.div>

        {/* 4. Rocket Deployment Emoji (Bottom Right) */}
        <motion.div
          style={{
            x: depth70X,
            y: depth70Y,
            transformStyle: 'preserve-3d',
            transform: 'translateZ(75px)',
          }}
          className="absolute bottom-[6%] right-[3%] pointer-events-none"
        >
          <motion.span
            role="img"
            aria-label="Rocket Cloud Launch"
            style={emoExtrudedStyle}
            animate={{ y: [0, -18, 0], rotateZ: [-6, 6, -6] }}
            transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut', delay: 0.9 }}
            className="block text-[3.2rem] sm:text-[3.8rem] leading-none"
          >
            🚀
          </motion.span>
        </motion.div>
      </div>

      {/* Interactive Micro-Interaction Hint */}
      <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#E8DFCB]/90 border border-[#D9CFB8] text-xs font-medium text-[#35604A] mt-2 shadow-2xs">
        <Sparkles className="w-3.5 h-3.5 text-[#12301F]" />
        <span>Move mouse to tilt in 3D • Tap to wave hi hello!</span>
      </div>
    </div>
  );
}
