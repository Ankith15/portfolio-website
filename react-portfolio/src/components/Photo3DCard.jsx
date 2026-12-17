import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import photoSrc from '../assets/portfolio-chatbot.png';

export default function Photo3DCard() {
  const containerRef = useRef(null);
  const canvasMountRef = useRef(null);
  const [isHovered, setIsHovered] = useState(false);

  // Pointer position normalized between -1 and 1
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  // Framer Motion spring physics for ultra-smooth 3D tilt response
  const springConfig = { stiffness: 220, damping: 22, mass: 0.6 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  // 3D rotation angles derived from cursor coordinates
  const rotateY = useTransform(smoothX, [-1, 1], [-22, 22]);
  const rotateX = useTransform(smoothY, [-1, 1], [18, -18]);

  // Dynamic light glare position
  const glareX = useTransform(smoothX, [-1, 1], [20, 80]);
  const glareY = useTransform(smoothY, [-1, 1], [20, 80]);

  // 3D Shadow displacement on the floor below
  const shadowX = useTransform(smoothX, [-1, 1], [-20, 20]);
  const shadowY = useTransform(smoothY, [-1, 1], [18, 38]);

  // Refs for Three.js depth shader uniforms
  const shaderUniformsRef = useRef({
    uMouse: { value: new THREE.Vector2(0, 0) },
    uTexture: { value: null },
    uDepthMap: { value: null },
    uCanvasAspect: { value: 0.85 },
    uImageAspect: { value: 1024 / 946 },
  });

  // Track pointer for both Framer Motion and Three.js WebGL shader
  const handlePointerMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left - rect.width / 2) / (rect.width / 2)) * 1.05;
    const y = ((e.clientY - rect.top - rect.height / 2) / (rect.height / 2)) * 1.05;

    const clampedX = Math.max(-1, Math.min(1, x));
    const clampedY = Math.max(-1, Math.min(1, y));

    mouseX.set(clampedX);
    mouseY.set(clampedY);

    if (shaderUniformsRef.current) {
      shaderUniformsRef.current.uMouse.value.set(clampedX, -clampedY);
    }
  };

  const handlePointerEnter = () => {
    setIsHovered(true);
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    mouseX.set(0);
    mouseY.set(0);
    if (shaderUniformsRef.current) {
      shaderUniformsRef.current.uMouse.value.set(0, 0);
    }
  };

  // Three.js 2.5D Depth-Displacement WebGL Engine
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const width = mount.clientWidth || 330;
    const height = mount.clientHeight || 395;
    shaderUniformsRef.current.uCanvasAspect.value = width / height;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    // Synthesize Depth Map matching the 3D cartoon waving character
    const depthCanvas = document.createElement('canvas');
    depthCanvas.width = 512;
    depthCanvas.height = 512;
    const dctx = depthCanvas.getContext('2d');

    dctx.fillStyle = '#222222';
    dctx.fillRect(0, 0, 512, 512);
    dctx.filter = 'blur(18px)';

    // Torso / Green hoodie body
    dctx.fillStyle = '#CCCCCC';
    dctx.beginPath();
    dctx.ellipse(275, 405, 155, 130, 0, 0, Math.PI * 2);
    dctx.fill();

    // Waving hand on left
    dctx.fillStyle = '#F2F2F2';
    dctx.beginPath();
    dctx.ellipse(115, 290, 52, 85, -0.15, 0, Math.PI * 2);
    dctx.fill();

    // Head / Face
    dctx.fillStyle = '#FFFFFF';
    dctx.beginPath();
    dctx.ellipse(280, 225, 80, 95, 0, 0, Math.PI * 2);
    dctx.fill();

    const depthTexture = new THREE.CanvasTexture(depthCanvas);
    depthTexture.minFilter = THREE.LinearFilter;
    depthTexture.magFilter = THREE.LinearFilter;

    const textureLoader = new THREE.TextureLoader();
    textureLoader.load(photoSrc, (loadedTexture) => {
      loadedTexture.minFilter = THREE.LinearFilter;
      loadedTexture.magFilter = THREE.LinearFilter;
      loadedTexture.colorSpace = THREE.SRGBColorSpace;

      if (loadedTexture.image && loadedTexture.image.width && loadedTexture.image.height) {
        shaderUniformsRef.current.uImageAspect.value =
          loadedTexture.image.width / loadedTexture.image.height;
      }
      shaderUniformsRef.current.uTexture.value = loadedTexture;
      shaderUniformsRef.current.uDepthMap.value = depthTexture;

      const material = new THREE.ShaderMaterial({
        transparent: true,
        uniforms: shaderUniformsRef.current,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D uTexture;
          uniform sampler2D uDepthMap;
          uniform vec2 uMouse;
          uniform float uCanvasAspect;
          uniform float uImageAspect;
          varying vec2 vUv;

          void main() {
            // Preserve character aspect ratio and anchor neatly at the bottom edge
            float widthScale = 1.02;
            float targetHeight = widthScale * (uCanvasAspect / uImageAspect);

            vec2 imgUv;
            imgUv.x = (vUv.x - 0.5) / widthScale + 0.5;
            imgUv.y = (vUv.y / targetHeight) + 0.015;

            if (imgUv.x < 0.0 || imgUv.x > 1.0 || imgUv.y < 0.0 || imgUv.y > 1.0) {
              gl_FragColor = vec4(0.0);
              return;
            }

            float depth = texture2D(uDepthMap, vUv).r;
            vec2 parallax = uMouse * (depth - 0.45) * 0.036;
            vec2 displacedUv = imgUv + parallax;

            if (displacedUv.x < 0.0 || displacedUv.x > 1.0 || displacedUv.y < 0.0 || displacedUv.y > 1.0) {
              gl_FragColor = vec4(0.0);
              return;
            }

            vec4 color = texture2D(uTexture, displacedUv);
            if (color.a < 0.01) {
              gl_FragColor = vec4(0.0);
              return;
            }

            float depthRight = texture2D(uDepthMap, clamp(vUv + vec2(0.008, 0.0), 0.0, 1.0)).r;
            float depthUp = texture2D(uDepthMap, clamp(vUv + vec2(0.0, 0.008), 0.0, 1.0)).r;
            vec3 normal = normalize(vec3((depth - depthRight) * 6.0, (depth - depthUp) * 6.0, 1.0));

            vec3 lightDir = normalize(vec3(-uMouse.x * 1.6, uMouse.y * 1.6, 1.7));
            float diffuse = max(dot(normal, lightDir), 0.0) * 0.18;

            vec3 viewDir = vec3(0.0, 0.0, 1.0);
            vec3 reflectDir = reflect(-lightDir, normal);
            float spec = pow(max(dot(viewDir, reflectDir), 0.0), 18.0) * 0.08;

            gl_FragColor = vec4(color.rgb * (0.97 + diffuse) + spec, color.a);
          }
        `,
      });

      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
      scene.add(quad);
    });

    let animationFrameId;
    const targetMouse = new THREE.Vector2(0, 0);

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      if (shaderUniformsRef.current && shaderUniformsRef.current.uMouse) {
        targetMouse.lerp(shaderUniformsRef.current.uMouse.value, 0.08);
      }
      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!mount) return;
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      if (w > 0 && h > 0) {
        shaderUniformsRef.current.uCanvasAspect.value = w / h;
        renderer.setSize(w, h);
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      if (mount && renderer.domElement) {
        mount.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative w-full max-w-[420px] mx-auto flex flex-col items-center select-none">
      {/* 3D Perspective Scene */}
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        className="relative w-full h-[360px] sm:h-[410px] flex items-center justify-center cursor-grab active:cursor-grabbing"
        style={{ perspective: 1200 }}
      >
        {/* Dynamic 3D Floor Shadow */}
        <motion.div
          style={{
            x: shadowX,
            y: shadowY,
            transformStyle: 'preserve-3d',
            transform: 'rotateX(72deg) translateZ(-45px)',
          }}
          className="absolute bottom-4 w-[290px] sm:w-[340px] h-[64px] rounded-full bg-[#091810]/70 blur-xl pointer-events-none"
        />

        {/* 3D Model Card */}
        <motion.div
          style={{
            rotateX,
            rotateY,
            transformStyle: 'preserve-3d',
          }}
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{
            scale: 1,
            opacity: 1,
            y: isHovered ? -4 : [0, -8, 0],
          }}
          transition={{
            y: {
              duration: 4.2,
              repeat: Infinity,
              ease: 'easeInOut',
            },
            scale: { duration: 0.8, ease: [0.16, 1, 0.3, 1] },
            opacity: { duration: 0.8 },
          }}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          className="relative w-[315px] sm:w-[385px] h-[305px] sm:h-[365px] rounded-3xl will-change-transform"
        >
          {/* Deep back edge plate (Layer -14px) */}
          <div
            style={{ transform: 'translateZ(-14px)' }}
            className="absolute inset-0 rounded-3xl bg-[#0B1C12] shadow-[0_30px_60px_-12px_rgba(0,0,0,0.6)] border border-[#234731]"
          />

          {/* Mid bevel edge plate (Layer -7px) */}
          <div
            style={{ transform: 'translateZ(-7px)' }}
            className="absolute inset-0 rounded-3xl bg-[#132E1F] border border-[#2D5A3F]"
          />

          {/* Front Face: Studio Forest-Emerald Card Body (Layer 0px) */}
          <div
            style={{ transform: 'translateZ(0px)' }}
            className="absolute inset-0 rounded-3xl bg-gradient-to-b from-[#234E36] via-[#173625] to-[#0D2116] p-3 sm:p-3.5 shadow-2xl border border-[#4ADE80]/30 flex flex-col items-center justify-center overflow-hidden"
          >
            {/* Ambient studio spotlight glow behind character */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_52%_42%,rgba(163,184,153,0.22)_0%,rgba(13,33,22,0.85)_100%)] pointer-events-none" />

            {/* Inner Frame */}
            <div className="relative w-full h-full rounded-2xl overflow-hidden bg-gradient-to-b from-[#1E442F] via-[#132C1E] to-[#0A1B12] border border-[#A3B899]/35 shadow-inner flex items-center justify-center">
              {/* Three.js 2.5D WebGL Depth-Displacement Canvas */}
              <div ref={canvasMountRef} className="w-full h-full" />

              {/* Dynamic 3D Specular Light Glare Sheen */}
              <motion.div
                style={{
                  transform: 'translateZ(20px)',
                  background: useTransform(
                    [glareX, glareY],
                    ([gx, gy]) =>
                      `radial-gradient(circle at ${gx}% ${gy}%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 38%, transparent 68%)`
                  ),
                }}
                className="absolute inset-0 pointer-events-none mix-blend-overlay"
              />

              {/* Subtle Glass Edge Highlight */}
              <div
                style={{ transform: 'translateZ(10px)' }}
                className="absolute inset-0 rounded-2xl border border-white/15 pointer-events-none"
              />
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
