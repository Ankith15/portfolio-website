import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCw, Sparkles, Move3d, Eye, ShieldCheck } from 'lucide-react';
import photoSrc from '../assets/ankith_image.jpeg';

export default function Photo3DModel() {
  const mountRef = useRef(null);
  const controlsRef = useRef(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [viewSide, setViewSide] = useState('orbit'); // 'front' | 'back' | 'orbit'

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    // 1. Scene
    const scene = new THREE.Scene();

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.2, 5.2);

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // 4. OrbitControls (Full 360-degree rotation in all directions)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 2.2;
    controls.minDistance = 3.2;
    controls.maxDistance = 7.5;
    controls.maxPolarAngle = Math.PI * 0.85; // Prevent camera from going completely underground
    controls.minPolarAngle = Math.PI * 0.15;
    controlsRef.current = controls;

    // 5. Lighting Setup (Studio PBR Lighting)
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(ambientLight);

    // Key Light (warm white directional)
    const keyLight = new THREE.DirectionalLight(0xfff5e6, 2.5);
    keyLight.position.set(3, 4, 4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    scene.add(keyLight);

    // Mint Green Rim Light (Backlight creating dramatic 3D contour)
    const rimLight = new THREE.DirectionalLight(0x00f5a0, 3.2);
    rimLight.position.set(-3, -2, -3);
    scene.add(rimLight);

    // Subtle Fill Light
    const fillLight = new THREE.PointLight(0x35604a, 1.5, 10);
    fillLight.position.set(-3, 2, 2);
    scene.add(fillLight);

    // 6. Textures
    const textureLoader = new THREE.TextureLoader();
    const frontTexture = textureLoader.load(photoSrc);
    frontTexture.colorSpace = THREE.SRGBColorSpace;
    frontTexture.generateMipmaps = true;

    // Create Back Texture (Engraved 3D AI Engineer Insignia)
    const backCanvas = document.createElement('canvas');
    backCanvas.width = 1024;
    backCanvas.height = 1024;
    const ctx = backCanvas.getContext('2d');
    if (ctx) {
      // Brushed Titanium Dark Emerald Canvas
      const bgGrad = ctx.createLinearGradient(0, 0, 1024, 1024);
      bgGrad.addColorStop(0, '#0a1a12');
      bgGrad.addColorStop(0.5, '#132d20');
      bgGrad.addColorStop(1, '#08140e');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 1024, 1024);

      // Cybernetic Grid
      ctx.strokeStyle = 'rgba(0, 245, 160, 0.08)';
      ctx.lineWidth = 2;
      for (let x = 0; x < 1024; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 1024);
        ctx.stroke();
      }
      for (let y = 0; y < 1024; y += 48) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(1024, y);
        ctx.stroke();
      }

      // Outer Decorative Border
      ctx.strokeStyle = '#00F5A0';
      ctx.lineWidth = 8;
      ctx.strokeRect(60, 60, 904, 904);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 2;
      ctx.strokeRect(80, 80, 864, 864);

      // Glowing Neural Core Icon
      ctx.fillStyle = '#00F5A0';
      ctx.beginPath();
      ctx.arc(512, 260, 50, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(512, 260, 75, 0, Math.PI * 2);
      ctx.stroke();

      // Heading Text
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 54px Poppins, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ANKITH R BHANDARY', 512, 410);

      ctx.fillStyle = '#00F5A0';
      ctx.font = 'bold 36px monospace';
      ctx.fillText('AI ENGINEER • ZEROGRAM', 512, 475);

      // Horizontal Divider
      ctx.strokeStyle = '#00F5A0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(250, 520);
      ctx.lineTo(774, 520);
      ctx.stroke();

      // Engineering Specs Rows
      ctx.fillStyle = '#E8DFCB';
      ctx.font = '500 32px Poppins, sans-serif';
      ctx.fillText('⚡ Agentic AI & RAG Pipelines', 512, 600);
      ctx.fillText('🎯 98% ML Accuracy (Bosch India)', 512, 670);
      ctx.fillText('🚀 FastAPI & Azure DevOps CI/CD', 512, 740);
      ctx.fillText('🎓 MSc Data Science (Jain University)', 512, 810);

      // Authenticity Badge
      ctx.fillStyle = 'rgba(0, 245, 160, 0.15)';
      ctx.fillRect(312, 870, 400, 65);
      ctx.strokeStyle = '#00F5A0';
      ctx.lineWidth = 2;
      ctx.strokeRect(312, 870, 400, 65);

      ctx.fillStyle = '#00F5A0';
      ctx.font = 'bold 24px monospace';
      ctx.fillText('AUTHENTICATED 3D PROFILE', 512, 912);
    }

    const backTexture = new THREE.CanvasTexture(backCanvas);
    backTexture.colorSpace = THREE.SRGBColorSpace;

    // 7. Physical 3D Model Materials & Geometry
    const slabWidth = 2.2;
    const slabHeight = 2.9;
    const slabThickness = 0.22;

    const slabGeometry = new THREE.BoxGeometry(slabWidth, slabHeight, slabThickness, 4, 4, 4);

    const edgeMaterial = new THREE.MeshStandardMaterial({
      color: 0x143422,
      metalness: 0.85,
      roughness: 0.25,
    });

    const frontMaterial = new THREE.MeshStandardMaterial({
      map: frontTexture,
      roughness: 0.18,
      metalness: 0.1,
    });

    const backMaterial = new THREE.MeshStandardMaterial({
      map: backTexture,
      roughness: 0.3,
      metalness: 0.65,
    });

    // Box materials order: [right, left, top, bottom, front, back]
    const materials = [
      edgeMaterial,
      edgeMaterial,
      edgeMaterial,
      edgeMaterial,
      frontMaterial,
      backMaterial,
    ];

    const modelGroup = new THREE.Group();

    // The Main 3D Plinth Slab
    const mainSlab = new THREE.Mesh(slabGeometry, materials);
    mainSlab.castShadow = true;
    mainSlab.receiveShadow = true;
    modelGroup.add(mainSlab);

    // Outer Radiant Mint Bezel (Gives physical luxury 3D rim)
    const bezelGeometry = new THREE.BoxGeometry(slabWidth + 0.05, slabHeight + 0.05, slabThickness * 0.7);
    const bezelMaterial = new THREE.MeshStandardMaterial({
      color: 0x00f5a0,
      metalness: 0.95,
      roughness: 0.15,
      emissive: 0x00f5a0,
      emissiveIntensity: 0.15,
    });
    const bezelMesh = new THREE.Mesh(bezelGeometry, bezelMaterial);
    modelGroup.add(bezelMesh);

    // 8. 3D Gyroscopic Orbital Rings (Spinning in 3D around the model)
    const ring1Geometry = new THREE.TorusGeometry(2.35, 0.02, 16, 100);
    const ringMaterial1 = new THREE.MeshStandardMaterial({
      color: 0x00f5a0,
      emissive: 0x00f5a0,
      emissiveIntensity: 0.35,
      metalness: 0.9,
      roughness: 0.1,
    });
    const ring1 = new THREE.Mesh(ring1Geometry, ringMaterial1);
    ring1.rotation.x = Math.PI * 0.35;
    ring1.rotation.y = Math.PI * 0.15;
    modelGroup.add(ring1);

    const ring2Geometry = new THREE.TorusGeometry(2.55, 0.015, 16, 100);
    const ringMaterial2 = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x35604a,
      emissiveIntensity: 0.25,
      metalness: 0.8,
      roughness: 0.2,
    });
    const ring2 = new THREE.Mesh(ring2Geometry, ringMaterial2);
    ring2.rotation.x = -Math.PI * 0.25;
    ring2.rotation.z = Math.PI * 0.3;
    modelGroup.add(ring2);

    // 9. 3D Floating Particle Sparkles
    const particleCount = 45;
    const particleGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i += 3) {
      positions[i] = (Math.random() - 0.5) * 5.5;
      positions[i + 1] = (Math.random() - 0.5) * 5.5;
      positions[i + 2] = (Math.random() - 0.5) * 3.5;
    }
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMaterial = new THREE.PointsMaterial({
      color: 0x00f5a0,
      size: 0.045,
      transparent: true,
      opacity: 0.75,
    });
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    // 10. Floor Pedestal (Shadow receiver in 3D space)
    const pedestalGeometry = new THREE.CylinderGeometry(1.9, 2.05, 0.12, 48);
    const pedestalMaterial = new THREE.MeshStandardMaterial({
      color: 0x12301f,
      roughness: 0.6,
      metalness: 0.4,
    });
    const pedestal = new THREE.Mesh(pedestalGeometry, pedestalMaterial);
    pedestal.position.y = -1.75;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    // Add Model to Scene
    scene.add(modelGroup);

    // 11. Animation Loop
    let animId;
    let clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Controls update (auto-rotate)
      controls.update();

      // Gentle floating bob
      modelGroup.position.y = Math.sin(elapsed * 1.5) * 0.08;

      // Gyroscopic rings independent 3D rotation
      ring1.rotation.z = elapsed * 0.4;
      ring2.rotation.y = elapsed * -0.3;

      // Sparkles floating
      particles.rotation.y = elapsed * 0.08;

      renderer.render(scene, camera);
    };

    animate();

    // 12. Handle Resize
    const handleResize = () => {
      if (!container) return;
      const newW = container.clientWidth;
      const newH = container.clientHeight;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    };

    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animId);
      controls.dispose();
      renderer.dispose();
      if (container && renderer.domElement) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update controls auto-rotate state
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  // Snap to specific 360 view angles
  const snapToView = (side) => {
    if (!controlsRef.current) return;
    setViewSide(side);
    setAutoRotate(false);

    if (side === 'front') {
      controlsRef.current.object.position.set(0, 0.2, 5.2);
    } else if (side === 'back') {
      controlsRef.current.object.position.set(0, 0.2, -5.2);
    } else if (side === 'orbit') {
      setAutoRotate(true);
    }
    controlsRef.current.target.set(0, 0, 0);
    controlsRef.current.update();
  };

  return (
    <div className="relative w-full max-w-[460px] mx-auto flex flex-col items-center">
      {/* 3D WebGL Canvas Container */}
      <div
        ref={mountRef}
        className="relative w-full h-[480px] sm:h-[530px] rounded-3xl cursor-grab active:cursor-grabbing overflow-hidden"
      >
        {/* Real-time 3D Badge on Top Left */}
        <div className="absolute top-4 left-4 z-10 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#12301F]/85 backdrop-blur-md border border-[#00F5A0]/30 text-white text-xs font-semibold shadow-lg">
          <span className="w-2 h-2 rounded-full bg-[#00F5A0] shadow-[0_0_8px_#00F5A0] animate-pulse" />
          <span>Real 360° 3D Model</span>
        </div>

        {/* 360 Rotation Control Toolbar Overlay */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 p-1.5 rounded-full bg-[#12301F]/90 backdrop-blur-md border border-white/20 shadow-xl">
          <button
            onClick={() => snapToView('front')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
              viewSide === 'front' ? 'bg-[#00F5A0] text-[#0A1A12]' : 'text-white hover:bg-white/10'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Front</span>
          </button>

          <button
            onClick={() => snapToView('back')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
              viewSide === 'back' ? 'bg-[#00F5A0] text-[#0A1A12]' : 'text-white hover:bg-white/10'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Back (Specs)</span>
          </button>

          <button
            onClick={() => {
              setAutoRotate(!autoRotate);
              setViewSide('orbit');
            }}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
              autoRotate ? 'bg-[#00F5A0] text-[#0A1A12]' : 'text-white hover:bg-white/10'
            }`}
          >
            <RotateCw className={`w-3.5 h-3.5 ${autoRotate ? 'animate-spin' : ''}`} style={{ animationDuration: '6s' }} />
            <span>{autoRotate ? '360° Spinning' : 'Auto-Spin'}</span>
          </button>
        </div>
      </div>

      {/* Interactive Helper Hint */}
      <div className="flex items-center gap-2 text-xs font-medium text-[#35604A] mt-2 bg-[#E8DFCB]/80 px-4 py-1.5 rounded-full border border-[#D9CFB8]">
        <Move3d className="w-3.5 h-3.5 text-[#12301F]" />
        <span>Click and drag anywhere to orbit 360° in full 3D</span>
      </div>
    </div>
  );
}
