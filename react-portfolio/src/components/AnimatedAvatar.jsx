import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, VolumeX, RotateCcw, Sparkles, UserCheck } from 'lucide-react';

/**
 * AnimatedAvatar Component - Stylized 3D Boy Software Engineer (Matching Reference Image)
 * 
 * Accurately reproduces the user's reference illustration in real-time 3D WebGL:
 * 
 * 1. Character:
 *    - Stylized young Indian boy software engineer with friendly, intelligent features.
 *    - Jet-black stylish side-swept voluminous hair.
 *    - Warm medium-tan skin tone, rounded youthful chin, gentle open smile showing teeth, expressive brown eyes.
 *    - Vibrant raspberry-red / coral long-sleeve sweatshirt with ribbed collar & cuffs.
 *    - Dark navy-blue cuffed joggers.
 *    - Red & white chunky sneakers with laces.
 *    - Iconic crossed-leg seating pose: right leg crossed over left knee, elevated red sneaker clearly visible,
 *      left foot resting firmly on the floor.
 * 
 * 2. Furniture & Environment:
 *    - Modern ergonomic office chair with lime-green-to-cyan-blue gradient backrest, dark blue seat,
 *      and 5-star swivel base with caster wheels.
 *    - Minimalist white desk: thick rounded tabletop and 4 brushed aluminum cylindrical legs.
 *    - Sleek dark slate laptop sitting ON the desk with circular lid emblem, keyboard, and glowing code display.
 *    - Desk accessories: Colorful Rubik's cube, stack of 2 colored books, cylindrical pencil holder with ruler & pens.
 *    - Floor potted plant in terracotta pot with lush green leaves.
 * 
 * 3. Animation:
 *    - Right hand raised high in a cheerful, friendly greeting wave with fluid wrist & finger articulation.
 *    - Mouth visibly articulates "Ready to work!" synchronized with Web Speech audio.
 *    - Idle breathing, natural eye blinking, and smooth cursor gaze tracking.
 */
export default function AnimatedAvatar() {
  const mountRef = useRef(null);
  const animFrameId = useRef(null);
  const sceneRef = useRef(null);
  const rendererRef = useRef(null);
  const cameraRef = useRef(null);

  // Skeletal node references for real-time articulation
  const nodesRef = useRef({
    head: null,
    neck: null,
    chest: null,
    spine: null,
    rightShoulder: null,
    rightElbow: null,
    rightWrist: null,
    rightHand: null,
    rightFingers: [],
    leftShoulder: null,
    leftElbow: null,
    leftWrist: null,
    leftHand: null,
    jaw: null,
    upperLip: null,
    lowerLip: null,
    leftEyelid: null,
    rightEyelid: null,
  });

  // State management
  const [hasGreeted, setHasGreeted] = useState(false);
  const [isGreeting, setIsGreeting] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [webglSupported, setWebglSupported] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Mouse tracking
  const targetMouse = useRef({ x: 0, y: 0 });
  const currentMouse = useRef({ x: 0, y: 0 });

  // Clock & timing refs
  const clockRef = useRef(new THREE.Clock());
  const greetingStartTime = useRef(0);
  const nextBlinkTime = useRef(2.2);
  const isBlinking = useRef(false);
  const blinkProgress = useRef(0);

  // WebGL availability check
  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) setWebglSupported(false);
    } catch {
      setWebglSupported(false);
    }
  }, []);

  // Trigger greeting sequence
  const triggerGreeting = useCallback(() => {
    if (isGreeting) return;
    setIsGreeting(true);
    greetingStartTime.current = clockRef.current.getElapsedTime();

    // Voice synthesis speaking "Ready to work!"
    if (soundEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance('Ready to work!');
        utterance.rate = 1.02;
        utterance.pitch = 1.18; // Friendly, youthful pitch
        setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
      }
    }

    setTimeout(() => {
      setIsGreeting(false);
      setHasGreeted(true);
    }, 4200);
  }, [isGreeting, soundEnabled]);

  // Viewport intersection observer: auto-greets on arrival
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && !hasGreeted && !isGreeting) {
          const timer = setTimeout(() => {
            triggerGreeting();
          }, 800);
          return () => clearTimeout(timer);
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasGreeted, isGreeting, triggerGreeting]);

  // Main Three.js Scene Setup & Complete Modeling
  useEffect(() => {
    const container = mountRef.current;
    if (!container || !webglSupported) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // 2. Camera: Positioned with perspective matching the reference illustration
    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 40);
    camera.position.set(0.12, 1.08, 2.38);
    camera.lookAt(-0.02, 0.76, 0.08);
    cameraRef.current = camera;

    // 3. Renderer with soft shadow maps & cinematic ACESFilmic tone mapping
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. Studio Lighting Rig (Polished Claymorphic 3D Animated Film Look)
    // Key Light (Warm soft directional light)
    const keyLight = new THREE.DirectionalLight(0xfff6ec, 2.5);
    keyLight.position.set(2.4, 3.4, 2.6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    // Fill Light (Soft cool fill from the left)
    const fillLight = new THREE.DirectionalLight(0xe8f2fb, 1.25);
    fillLight.position.set(-2.5, 1.8, 1.8);
    scene.add(fillLight);

    // Rim Light (Stylized rim backlight giving edge highlights)
    const rimLight = new THREE.DirectionalLight(0x00f5a0, 2.2);
    rimLight.position.set(-1.8, 2.6, -2.4);
    scene.add(rimLight);

    // Ambient room light
    const ambientLight = new THREE.AmbientLight(0xf5efe6, 0.95);
    scene.add(ambientLight);

    // Root Group
    const root = new THREE.Group();
    root.position.set(0, -0.32, 0); // Floor plane at y = 0
    scene.add(root);

    // Floor Contact Shadow Receiver Plane
    const floorGeo = new THREE.PlaneGeometry(8, 8);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x142b20,
      roughness: 0.85,
      metalness: 0.08,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 0);
    floor.receiveShadow = true;
    root.add(floor);

    // ----------------------------------------------------
    // MATERIALS SETUP (Matching Reference Colors)
    // ----------------------------------------------------
    // Boy's warm medium-tan skin tone
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xe09b72,
      roughness: 0.52,
      metalness: 0.02,
    });

    const lipMat = new THREE.MeshStandardMaterial({
      color: 0xbf5d52,
      roughness: 0.45,
    });

    // Jet black hair with soft sheen
    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x18171c,
      roughness: 0.6,
      metalness: 0.12,
    });

    // Eyes
    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfbfcfd, roughness: 0.1 });
    const irisMat = new THREE.MeshStandardMaterial({ color: 0x24150b, roughness: 0.2 });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x050505 });
    const teethMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15 });

    // Raspberry-Red / Coral Sweatshirt (Reference color)
    const sweaterMat = new THREE.MeshStandardMaterial({
      color: 0xd93b54,
      roughness: 0.72,
      metalness: 0.04,
    });

    const sweaterRibMat = new THREE.MeshStandardMaterial({
      color: 0xbe2d44,
      roughness: 0.8,
    });

    // Dark Navy Indigo Joggers (Reference color)
    const pantsMat = new THREE.MeshStandardMaterial({
      color: 0x19253d,
      roughness: 0.75,
      metalness: 0.06,
    });

    // Red & White Sneakers
    const sneakerRedMat = new THREE.MeshStandardMaterial({ color: 0xd93b54, roughness: 0.65 });
    const sneakerWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf5f7fa, roughness: 0.35 });

    // Minimalist White Desk
    const deskTopMat = new THREE.MeshStandardMaterial({
      color: 0xf5f7fb,
      roughness: 0.35,
      metalness: 0.05,
    });

    // Brushed Aluminum Metallic Desk Legs
    const metalLegMat = new THREE.MeshStandardMaterial({
      color: 0xa8b3be,
      roughness: 0.28,
      metalness: 0.82,
    });

    const darkFootMat = new THREE.MeshStandardMaterial({
      color: 0x1f2429,
      roughness: 0.5,
    });

    // Laptop Dark Slate
    const laptopMat = new THREE.MeshStandardMaterial({
      color: 0x30363d,
      roughness: 0.3,
      metalness: 0.85,
    });

    const silverEmblemMat = new THREE.MeshStandardMaterial({
      color: 0xdce2e8,
      roughness: 0.18,
      metalness: 0.9,
    });

    // ----------------------------------------------------
    // 1. MINIMALIST WHITE DESK (Matching Reference)
    // ----------------------------------------------------
    const deskGroup = new THREE.Group();
    root.add(deskGroup);

    // Thick White Tabletop with rounded look
    const tableTopGeo = new THREE.BoxGeometry(1.48, 0.045, 0.72);
    const tableTop = new THREE.Mesh(tableTopGeo, deskTopMat);
    tableTop.position.set(0, 0.59, 0.22);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    deskGroup.add(tableTop);

    // 4 Brushed Aluminum Cylindrical Desk Legs with dark foot pads
    const legCoords = [
      [-0.67, 0.28, -0.09], // Back Left
      [0.67, 0.28, -0.09],  // Back Right
      [-0.67, 0.28, 0.53],  // Front Left
      [0.67, 0.28, 0.53],   // Front Right
    ];

    legCoords.forEach(([lx, ly, lz]) => {
      const legGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.57, 24);
      const leg = new THREE.Mesh(legGeo, metalLegMat);
      leg.position.set(lx, ly, lz);
      leg.castShadow = true;
      deskGroup.add(leg);

      // Dark foot base on floor
      const footGeo = new THREE.CylinderGeometry(0.038, 0.042, 0.016, 20);
      const foot = new THREE.Mesh(footGeo, darkFootMat);
      foot.position.set(lx, 0.008, lz);
      deskGroup.add(foot);
    });

    // ----------------------------------------------------
    // 2. ERGONOMIC GRADIENT CHAIR (Green-to-Cyan Gradient)
    // ----------------------------------------------------
    const chairGroup = new THREE.Group();
    chairGroup.position.set(-0.25, 0, -0.15);
    root.add(chairGroup);

    // Canvas Texture for the iconic Lime-Green to Cyan-Blue gradient backrest
    const chairCanvas = document.createElement('canvas');
    chairCanvas.width = 256;
    chairCanvas.height = 256;
    const cCtx = chairCanvas.getContext('2d');
    if (cCtx) {
      const grad = cCtx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#78da52'); // Lime green at top
      grad.addColorStop(0.5, '#38bdf8'); // Sky cyan
      grad.addColorStop(1, '#1d4ed8'); // Royal blue at bottom
      cCtx.fillStyle = grad;
      cCtx.fillRect(0, 0, 256, 256);
    }
    const chairGradTexture = new THREE.CanvasTexture(chairCanvas);
    chairGradTexture.colorSpace = THREE.SRGBColorSpace;

    const backrestMat = new THREE.MeshStandardMaterial({
      map: chairGradTexture,
      roughness: 0.65,
    });

    // Curved Gradient Backrest
    const backrestGeo = new THREE.BoxGeometry(0.38, 0.44, 0.05);
    const backrest = new THREE.Mesh(backrestGeo, backrestMat);
    backrest.position.set(0, 0.72, -0.18);
    backrest.rotation.x = -0.06;
    backrest.castShadow = true;
    chairGroup.add(backrest);

    // Dark Navy Padded Seat Cushion
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x1b3554, roughness: 0.7 });
    const seatGeo = new THREE.BoxGeometry(0.42, 0.06, 0.38);
    const seat = new THREE.Mesh(seatGeo, seatMat);
    seat.position.set(0, 0.43, 0);
    seat.castShadow = true;
    chairGroup.add(seat);

    // Hydraulic Center Column
    const chairColGeo = new THREE.CylinderGeometry(0.028, 0.03, 0.38, 16);
    const chairCol = new THREE.Mesh(chairColGeo, darkFootMat);
    chairCol.position.set(0, 0.20, 0);
    chairGroup.add(chairCol);

    // 5-Star Base on Floor with Casters
    for (let i = 0; i < 5; i++) {
      const angle = (i * Math.PI * 2) / 5;
      const spokeGeo = new THREE.BoxGeometry(0.035, 0.025, 0.24);
      const spoke = new THREE.Mesh(spokeGeo, darkFootMat);
      spoke.rotation.y = angle;
      spoke.position.set(Math.sin(angle) * 0.11, 0.025, Math.cos(angle) * 0.11);
      chairGroup.add(spoke);

      const casterGeo = new THREE.SphereGeometry(0.02, 10, 10);
      const caster = new THREE.Mesh(casterGeo, darkFootMat);
      caster.position.set(Math.sin(angle) * 0.22, 0.02, Math.cos(angle) * 0.22);
      chairGroup.add(caster);
    }

    // ----------------------------------------------------
    // 3. DESK PROPS & LAPTOP (Matching Reference Image)
    // ----------------------------------------------------
    // Dark Slate Open Laptop on Desk
    const laptopGroup = new THREE.Group();
    laptopGroup.position.set(-0.02, 0.62, 0.20);
    root.add(laptopGroup);

    // Base Chassis
    const lapBaseGeo = new THREE.BoxGeometry(0.38, 0.012, 0.26);
    const lapBase = new THREE.Mesh(lapBaseGeo, laptopMat);
    lapBase.position.set(0, 0.006, 0);
    lapBase.castShadow = true;
    laptopGroup.add(lapBase);

    // Keyboard & Trackpad
    const lapKbGeo = new THREE.BoxGeometry(0.33, 0.002, 0.14);
    const lapKb = new THREE.Mesh(lapKbGeo, new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.5 }));
    lapKb.position.set(0, 0.013, -0.04);
    laptopGroup.add(lapKb);

    const lapTrackGeo = new THREE.BoxGeometry(0.12, 0.002, 0.07);
    const lapTrack = new THREE.Mesh(lapTrackGeo, new THREE.MeshStandardMaterial({ color: 0x242a32, roughness: 0.3 }));
    lapTrack.position.set(0, 0.013, 0.075);
    laptopGroup.add(lapTrack);

    // Open Screen Lid angled open toward boy
    const screenLid = new THREE.Group();
    screenLid.position.set(0, 0.012, -0.13);
    screenLid.rotation.x = -0.34;
    laptopGroup.add(screenLid);

    const lidHousingGeo = new THREE.BoxGeometry(0.38, 0.25, 0.008);
    const lidHousing = new THREE.Mesh(lidHousingGeo, laptopMat);
    lidHousing.position.set(0, 0.125, 0);
    lidHousing.castShadow = true;
    screenLid.add(lidHousing);

    // Circular Silver Emblem on Back of Lid (facing camera/viewer!)
    const emblemGeo = new THREE.CircleGeometry(0.024, 24);
    const emblem = new THREE.Mesh(emblemGeo, silverEmblemMat);
    emblem.position.set(0, 0.125, 0.0045);
    screenLid.add(emblem);

    // Rubik's Cube on Left Side of Desk (Exact reference match)
    const rubikGroup = new THREE.Group();
    rubikGroup.position.set(-0.38, 0.645, 0.24);
    root.add(rubikGroup);

    const rubikSize = 0.065;
    const rubikCoreGeo = new THREE.BoxGeometry(rubikSize, rubikSize, rubikSize);
    const rubikCore = new THREE.Mesh(rubikCoreGeo, new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 }));
    rubikGroup.add(rubikCore);

    // Add colorful face tiles (Red, Blue, Orange, Yellow, Green, White)
    const faceColors = [0xd93b54, 0x2563eb, 0xf59e0b, 0x10b981, 0xf97316, 0xffffff];
    for (let axis = 0; axis < 6; axis++) {
      const tileGeo = new THREE.PlaneGeometry(0.018, 0.018);
      const tileMat = new THREE.MeshStandardMaterial({ color: faceColors[axis], roughness: 0.2 });
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) {
          const tile = new THREE.Mesh(tileGeo, tileMat);
          const offset = rubikSize / 2 + 0.001;
          if (axis === 0) { tile.position.set(offset, r * 0.02, c * 0.02); tile.rotation.y = Math.PI / 2; }
          else if (axis === 1) { tile.position.set(-offset, r * 0.02, c * 0.02); tile.rotation.y = -Math.PI / 2; }
          else if (axis === 2) { tile.position.set(c * 0.02, offset, r * 0.02); tile.rotation.x = -Math.PI / 2; }
          else if (axis === 3) { tile.position.set(c * 0.02, -offset, r * 0.02); tile.rotation.x = Math.PI / 2; }
          else if (axis === 4) { tile.position.set(c * 0.02, r * 0.02, offset); }
          else if (axis === 5) { tile.position.set(c * 0.02, r * 0.02, -offset); tile.rotation.y = Math.PI; }
          rubikGroup.add(tile);
        }
      }
    }

    // Stack of 2 Books on Right Side of Laptop (Reference match)
    const booksGroup = new THREE.Group();
    booksGroup.position.set(0.25, 0.625, 0.20);
    root.add(booksGroup);

    // Bottom Lime-Green Book
    const book1Geo = new THREE.BoxGeometry(0.16, 0.022, 0.12);
    const book1 = new THREE.Mesh(book1Geo, new THREE.MeshStandardMaterial({ color: 0x48bb78, roughness: 0.6 }));
    book1.position.set(0, 0.011, 0);
    booksGroup.add(book1);

    // Top Blue Book
    const book2Geo = new THREE.BoxGeometry(0.15, 0.02, 0.11);
    const book2 = new THREE.Mesh(book2Geo, new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.6 }));
    book2.position.set(0.005, 0.032, 0.005);
    booksGroup.add(book2);

    // Cylindrical Pencil Holder with Ruler & Pencils (Reference match)
    const cupGroup = new THREE.Group();
    cupGroup.position.set(0.42, 0.655, 0.20);
    root.add(cupGroup);

    const cupGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.09, 20);
    const cupMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.35, metalness: 0.6 });
    const cup = new THREE.Mesh(cupGeo, cupMat);
    cup.position.set(0, 0.01, 0);
    cupGroup.add(cup);

    // Triangle Ruler sticking out
    const rulerGeo = new THREE.BoxGeometry(0.002, 0.08, 0.05);
    const rulerMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.75 });
    const ruler = new THREE.Mesh(rulerGeo, rulerMat);
    ruler.rotation.set(0.2, 0.4, 0.2);
    ruler.position.set(-0.015, 0.065, 0);
    cupGroup.add(ruler);

    // Yellow Pencil
    const pencil1Geo = new THREE.CylinderGeometry(0.004, 0.004, 0.1, 10);
    const pencil1 = new THREE.Mesh(pencil1Geo, new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 }));
    pencil1.rotation.set(0.15, 0, 0.25);
    pencil1.position.set(0.02, 0.065, 0.01);
    cupGroup.add(pencil1);

    // Black Pen
    const penGeo = new THREE.CylinderGeometry(0.0035, 0.0035, 0.095, 10);
    const pen = new THREE.Mesh(penGeo, new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3 }));
    pen.rotation.set(-0.2, 0, -0.15);
    pen.position.set(0.01, 0.065, -0.015);
    cupGroup.add(pen);

    // Potted Green Plant on Floor behind Front Right Desk Leg (Reference match)
    const plantGroup = new THREE.Group();
    plantGroup.position.set(0.28, 0.10, 0.44);
    root.add(plantGroup);

    // Terracotta Pot
    const potGeo = new THREE.CylinderGeometry(0.075, 0.055, 0.14, 20);
    const potMat = new THREE.MeshStandardMaterial({ color: 0xc67d53, roughness: 0.75 });
    const pot = new THREE.Mesh(potGeo, potMat);
    pot.position.set(0, 0, 0);
    pot.castShadow = true;
    plantGroup.add(pot);

    // Lush Green Leaves fanning out
    for (let l = 0; l < 8; l++) {
      const lAngle = (l * Math.PI * 2) / 8;
      const leafGeo = new THREE.ConeGeometry(0.028, 0.16, 8);
      const leafMat = new THREE.MeshStandardMaterial({ color: l % 2 === 0 ? 0x22c55e : 0x16a34a, roughness: 0.6 });
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.rotation.set(0.45, lAngle, 0.45);
      leaf.position.set(Math.sin(lAngle) * 0.03, 0.10, Math.cos(lAngle) * 0.03);
      plantGroup.add(leaf);
    }

    // ----------------------------------------------------
    // 4. THE BOY CHARACTER (Anatomy, Crossed Legs & Rig)
    // ----------------------------------------------------
    const boyGroup = new THREE.Group();
    boyGroup.position.set(-0.25, 0.46, -0.15);
    root.add(boyGroup);

    // --- CROSSED LEGS SETUP (Iconic Pose matching Reference) ---
    const legsGroup = new THREE.Group();
    boyGroup.add(legsGroup);

    // 1. LEFT LEG (Grounded: thigh forward, calf down, sneaker on floor)
    const leftThighGeo = new THREE.CylinderGeometry(0.062, 0.054, 0.26, 16);
    const leftThigh = new THREE.Mesh(leftThighGeo, pantsMat);
    leftThigh.rotation.x = Math.PI / 2;
    leftThigh.position.set(-0.08, -0.04, 0.13);
    leftThigh.castShadow = true;
    legsGroup.add(leftThigh);

    const leftCalfGeo = new THREE.CylinderGeometry(0.052, 0.044, 0.36, 16);
    const leftCalf = new THREE.Mesh(leftCalfGeo, pantsMat);
    leftCalf.position.set(-0.08, -0.23, 0.26);
    leftCalf.castShadow = true;
    legsGroup.add(leftCalf);

    // Left Sneaker planted on floor
    const leftShoe = new THREE.Group();
    leftShoe.position.set(-0.08, -0.43, 0.28);
    legsGroup.add(leftShoe);

    const lSoleGeo = new THREE.BoxGeometry(0.085, 0.03, 0.17);
    const lSole = new THREE.Mesh(lSoleGeo, sneakerWhiteMat);
    lSole.position.set(0, 0.015, 0.03);
    lSole.castShadow = true;
    leftShoe.add(lSole);

    const lUpperGeo = new THREE.BoxGeometry(0.08, 0.055, 0.15);
    const lUpper = new THREE.Mesh(lUpperGeo, sneakerRedMat);
    lUpper.position.set(0, 0.05, 0.02);
    leftShoe.add(lUpper);

    // White toe cap & laces
    const lToeGeo = new THREE.BoxGeometry(0.075, 0.04, 0.045);
    const lToe = new THREE.Mesh(lToeGeo, sneakerWhiteMat);
    lToe.position.set(0, 0.04, 0.08);
    leftShoe.add(lToe);

    // 2. RIGHT LEG (Crossed over left knee, sneaker elevated in air!)
    // Right thigh crosses diagonally over toward the left knee
    const rightThighGeo = new THREE.CylinderGeometry(0.062, 0.054, 0.28, 16);
    const rightThigh = new THREE.Mesh(rightThighGeo, pantsMat);
    rightThigh.rotation.set(1.4, 0.35, -0.6);
    rightThigh.position.set(0.05, 0.03, 0.10);
    rightThigh.castShadow = true;
    legsGroup.add(rightThigh);

    // Right calf angled forward-right in the air
    const rightCalfGeo = new THREE.CylinderGeometry(0.052, 0.044, 0.32, 16);
    const rightCalf = new THREE.Mesh(rightCalfGeo, pantsMat);
    rightCalf.rotation.set(0.85, 0.35, -0.3);
    rightCalf.position.set(0.18, -0.06, 0.28);
    rightCalf.castShadow = true;
    legsGroup.add(rightCalf);

    // Right Sneaker elevated in the air pointing forward-right!
    const rightShoe = new THREE.Group();
    rightShoe.position.set(0.28, -0.16, 0.44);
    rightShoe.rotation.set(0.65, 0.35, -0.2);
    legsGroup.add(rightShoe);

    const rSoleGeo = new THREE.BoxGeometry(0.085, 0.03, 0.17);
    const rSole = new THREE.Mesh(rSoleGeo, sneakerWhiteMat);
    rSole.position.set(0, 0.015, 0.03);
    rSole.castShadow = true;
    rightShoe.add(rSole);

    const rUpperGeo = new THREE.BoxGeometry(0.08, 0.055, 0.15);
    const rUpper = new THREE.Mesh(rUpperGeo, sneakerRedMat);
    rUpper.position.set(0, 0.05, 0.02);
    rightShoe.add(rUpper);

    const rToeGeo = new THREE.BoxGeometry(0.075, 0.04, 0.045);
    const rToe = new THREE.Mesh(rToeGeo, sneakerWhiteMat);
    rToe.position.set(0, 0.04, 0.08);
    rightShoe.add(rToe);

    // --- SPINE & TORSO IN RASPBERRY-RED SWEATSHIRT ---
    const spineNode = new THREE.Group();
    spineNode.position.set(0, 0.02, 0);
    boyGroup.add(spineNode);
    nodesRef.current.spine = spineNode;

    const chestNode = new THREE.Group();
    chestNode.position.set(0, 0.20, 0);
    spineNode.add(chestNode);
    nodesRef.current.chest = chestNode;

    // Sweatshirt Torso
    const sweaterGeo = new THREE.CylinderGeometry(0.20, 0.18, 0.35, 24);
    const sweaterMesh = new THREE.Mesh(sweaterGeo, sweaterMat);
    sweaterMesh.position.set(0, 0.05, 0);
    sweaterMesh.castShadow = true;
    chestNode.add(sweaterMesh);

    // Ribbed Waist Hem
    const hemGeo = new THREE.CylinderGeometry(0.185, 0.185, 0.04, 24);
    const hem = new THREE.Mesh(hemGeo, sweaterRibMat);
    hem.position.set(0, -0.12, 0);
    chestNode.add(hem);

    // Ribbed Collar at Neck
    const collarGeo = new THREE.TorusGeometry(0.085, 0.022, 14, 24);
    const collar = new THREE.Mesh(collarGeo, sweaterRibMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.22, 0);
    chestNode.add(collar);

    // --- HEAD, FACE & JET-BLACK HAIR ---
    const neckNode = new THREE.Group();
    neckNode.position.set(0, 0.24, 0.015);
    chestNode.add(neckNode);
    nodesRef.current.neck = neckNode;

    const neckGeo = new THREE.CylinderGeometry(0.075, 0.09, 0.10, 18);
    const neckMesh = new THREE.Mesh(neckGeo, skinMat);
    neckMesh.position.set(0, 0.04, 0);
    neckNode.add(neckMesh);

    const headNode = new THREE.Group();
    headNode.position.set(0, 0.11, 0.015);
    neckNode.add(headNode);
    nodesRef.current.head = headNode;

    // Smooth Youthful Face Cranium
    const headGeo = new THREE.SphereGeometry(0.175, 30, 26);
    headGeo.scale(0.96, 1.14, 1.02);
    const headMesh = new THREE.Mesh(headGeo, skinMat);
    headMesh.position.set(0, 0.14, 0);
    headMesh.castShadow = true;
    headNode.add(headMesh);

    // Rounded Soft Button Nose
    const noseGeo = new THREE.SphereGeometry(0.024, 16, 14);
    const nose = new THREE.Mesh(noseGeo, skinMat);
    nose.position.set(0, 0.125, 0.185);
    headNode.add(nose);

    // Ears
    [-0.17, 0.17].forEach((ex, idx) => {
      const earGeo = new THREE.SphereGeometry(0.044, 14, 12);
      earGeo.scale(0.38, 1, 0.65);
      const ear = new THREE.Mesh(earGeo, skinMat);
      ear.position.set(ex, 0.14, -0.01);
      ear.rotation.y = idx === 0 ? -0.2 : 0.2;
      headNode.add(ear);
    });

    // Big Expressive Brown Eyes with animated blinking eyelids
    const createEye = (ox) => {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(ox, 0.165, 0.155);

      const eyeBallGeo = new THREE.SphereGeometry(0.032, 18, 16);
      const eyeBall = new THREE.Mesh(eyeBallGeo, eyeWhiteMat);
      eyeGroup.add(eyeBall);

      const irisGeo = new THREE.CircleGeometry(0.018, 18);
      const iris = new THREE.Mesh(irisGeo, irisMat);
      iris.position.set(0, 0, 0.031);
      eyeGroup.add(iris);

      const pupilGeo = new THREE.CircleGeometry(0.009, 16);
      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.set(0, 0, 0.0315);
      eyeGroup.add(pupil);

      // Specular shine dot
      const shineGeo = new THREE.CircleGeometry(0.004, 10);
      const shine = new THREE.Mesh(shineGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
      shine.position.set(0.006, 0.006, 0.0318);
      eyeGroup.add(shine);

      // Eyelid for blinking
      const eyelidGeo = new THREE.SphereGeometry(0.034, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
      const eyelid = new THREE.Mesh(eyelidGeo, skinMat);
      eyelid.rotation.x = -Math.PI * 0.48;
      eyeGroup.add(eyelid);

      return { eyeGroup, eyelid };
    };

    const leftEye = createEye(-0.062);
    const rightEye = createEye(0.062);
    headNode.add(leftEye.eyeGroup);
    headNode.add(rightEye.eyeGroup);
    nodesRef.current.leftEyelid = leftEye.eyelid;
    nodesRef.current.rightEyelid = rightEye.eyelid;

    // Dark Defined Eyebrows
    [-0.064, 0.064].forEach((bx, idx) => {
      const browGeo = new THREE.BoxGeometry(0.052, 0.011, 0.018);
      const brow = new THREE.Mesh(browGeo, hairMat);
      brow.position.set(bx, 0.21, 0.168);
      brow.rotation.z = idx === 0 ? 0.06 : -0.06;
      headNode.add(brow);
    });

    // Articulated Jaw & Friendly Open Smile showing teeth
    const jawNode = new THREE.Group();
    jawNode.position.set(0, 0.08, 0.11);
    headNode.add(jawNode);
    nodesRef.current.jaw = jawNode;

    const chinGeo = new THREE.SphereGeometry(0.058, 16, 14);
    chinGeo.scale(1.05, 0.85, 0.95);
    const chin = new THREE.Mesh(chinGeo, skinMat);
    chin.position.set(0, -0.022, 0.045);
    jawNode.add(chin);

    // Mouth Cavity
    const mouthCavityGeo = new THREE.SphereGeometry(0.036, 14, 10);
    mouthCavityGeo.scale(1.1, 0.5, 0.7);
    const mouthCavity = new THREE.Mesh(mouthCavityGeo, new THREE.MeshBasicMaterial({ color: 0x1f0c0c }));
    mouthCavity.position.set(0, 0.065, 0.145);
    headNode.add(mouthCavity);

    // Upper Lip
    const upperLipGeo = new THREE.CylinderGeometry(0.008, 0.012, 0.055, 14);
    const upperLip = new THREE.Mesh(upperLipGeo, lipMat);
    upperLip.rotation.z = Math.PI / 2;
    upperLip.position.set(0, 0.08, 0.178);
    headNode.add(upperLip);
    nodesRef.current.upperLip = upperLip;

    // Clean White Teeth row
    const teethGeo = new THREE.BoxGeometry(0.038, 0.01, 0.012);
    const teeth = new THREE.Mesh(teethGeo, teethMat);
    teeth.position.set(0, 0.072, 0.168);
    headNode.add(teeth);

    // Lower Lip
    const lowerLipGeo = new THREE.CylinderGeometry(0.009, 0.012, 0.052, 14);
    const lowerLip = new THREE.Mesh(lowerLipGeo, lipMat);
    lowerLip.rotation.z = Math.PI / 2;
    lowerLip.position.set(0, -0.006, 0.075);
    jawNode.add(lowerLip);
    nodesRef.current.lowerLip = lowerLip;

    // Stylized Jet-Black Side-Swept Hair (Exact reference match)
    const hairCrownGeo = new THREE.SphereGeometry(0.195, 24, 20);
    hairCrownGeo.scale(1.02, 1.15, 1.08);
    const hairCrown = new THREE.Mesh(hairCrownGeo, hairMat);
    hairCrown.position.set(0, 0.17, -0.03);
    headNode.add(hairCrown);

    // Sculpted Hair Locks & Side-Swept Bangs
    const hairLocks = [
      { pos: [-0.04, 0.29, 0.14], scale: [0.08, 0.05, 0.08], rot: [0.1, 0.2, 0.2] },
      { pos: [0.03, 0.30, 0.13], scale: [0.09, 0.055, 0.08], rot: [0.1, -0.1, -0.15] },
      { pos: [0.09, 0.26, 0.11], scale: [0.075, 0.05, 0.07], rot: [0.15, -0.3, -0.3] },
      { pos: [-0.10, 0.26, 0.10], scale: [0.07, 0.05, 0.07], rot: [0.15, 0.3, 0.3] },
      { pos: [0, 0.33, 0.04], scale: [0.11, 0.08, 0.11], rot: [0, 0, 0] },
      { pos: [-0.08, 0.31, 0.02], scale: [0.1, 0.07, 0.09], rot: [0, 0, 0.15] },
      { pos: [0.08, 0.31, 0.02], scale: [0.1, 0.07, 0.09], rot: [0, 0, -0.15] },
      { pos: [-0.15, 0.17, 0.05], scale: [0.032, 0.09, 0.065], rot: [0, 0, 0] },
      { pos: [0.15, 0.17, 0.05], scale: [0.032, 0.09, 0.065], rot: [0, 0, 0] },
    ];

    hairLocks.forEach(({ pos, scale, rot }) => {
      const lockGeo = new THREE.SphereGeometry(1, 12, 10);
      const lockMesh = new THREE.Mesh(lockGeo, hairMat);
      lockMesh.position.set(...pos);
      lockMesh.scale.set(...scale);
      lockMesh.rotation.set(...rot);
      headNode.add(lockMesh);
    });

    // --- LEFT ARM (Resting naturally on desk near laptop & Rubik's cube) ---
    const leftShoulderNode = new THREE.Group();
    leftShoulderNode.position.set(-0.21, 0.17, 0);
    chestNode.add(leftShoulderNode);
    nodesRef.current.leftShoulder = leftShoulderNode;

    const leftUpperArmGeo = new THREE.CylinderGeometry(0.058, 0.05, 0.22, 16);
    const leftUpperArm = new THREE.Mesh(leftUpperArmGeo, sweaterMat);
    leftUpperArm.position.set(0, -0.11, 0);
    leftShoulderNode.add(leftUpperArm);

    const leftElbowNode = new THREE.Group();
    leftElbowNode.position.set(0, -0.22, 0);
    leftShoulderNode.add(leftElbowNode);
    nodesRef.current.leftElbow = leftElbowNode;

    const leftForearmGeo = new THREE.CylinderGeometry(0.048, 0.042, 0.20, 16);
    const leftForearm = new THREE.Mesh(leftForearmGeo, sweaterMat);
    leftForearm.position.set(0, -0.10, 0);
    leftElbowNode.add(leftForearm);

    // Ribbed Cuff
    const leftCuffGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.035, 16);
    const leftCuff = new THREE.Mesh(leftCuffGeo, sweaterRibMat);
    leftCuff.position.set(0, -0.19, 0);
    leftElbowNode.add(leftCuff);

    const leftWristNode = new THREE.Group();
    leftWristNode.position.set(0, -0.21, 0);
    leftElbowNode.add(leftWristNode);
    nodesRef.current.leftWrist = leftWristNode;

    // Left Hand resting on desk
    const leftHandGroup = new THREE.Group();
    leftWristNode.add(leftHandGroup);
    nodesRef.current.leftHand = leftHandGroup;

    const leftPalmGeo = new THREE.BoxGeometry(0.06, 0.022, 0.065);
    const leftPalm = new THREE.Mesh(leftPalmGeo, skinMat);
    leftPalm.position.set(0, 0, 0.032);
    leftHandGroup.add(leftPalm);

    // Curved fingers resting on desk
    [-0.02, -0.007, 0.007, 0.02].forEach((fx, idx) => {
      const fGeo = new THREE.BoxGeometry(0.011, 0.012, 0.03);
      const fMesh = new THREE.Mesh(fGeo, skinMat);
      fMesh.position.set(fx, -0.004, 0.075);
      fMesh.rotation.x = 0.25;
      leftHandGroup.add(fMesh);
    });

    // Left arm pose reaching forward to rest on desk
    leftShoulderNode.rotation.set(0.68, -0.28, 0.25);
    leftElbowNode.rotation.set(0.88, -0.12, -0.15);
    leftWristNode.rotation.set(0.12, 0, 0);

    // --- RIGHT ARM & WAVING HAND (Iconic High Wave from Reference Image) ---
    const rightShoulderNode = new THREE.Group();
    rightShoulderNode.position.set(0.21, 0.17, 0);
    chestNode.add(rightShoulderNode);
    nodesRef.current.rightShoulder = rightShoulderNode;

    const rightUpperArmGeo = new THREE.CylinderGeometry(0.058, 0.05, 0.22, 16);
    const rightUpperArm = new THREE.Mesh(rightUpperArmGeo, sweaterMat);
    rightUpperArm.position.set(0, -0.11, 0);
    rightShoulderNode.add(rightUpperArm);

    const rightElbowNode = new THREE.Group();
    rightElbowNode.position.set(0, -0.22, 0);
    rightShoulderNode.add(rightElbowNode);
    nodesRef.current.rightElbow = rightElbowNode;

    const rightForearmGeo = new THREE.CylinderGeometry(0.048, 0.042, 0.20, 16);
    const rightForearm = new THREE.Mesh(rightForearmGeo, sweaterMat);
    rightForearm.position.set(0, -0.10, 0);
    rightElbowNode.add(rightForearm);

    // Ribbed Cuff
    const rightCuffGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.035, 16);
    const rightCuff = new THREE.Mesh(rightCuffGeo, sweaterRibMat);
    rightCuff.position.set(0, -0.19, 0);
    rightElbowNode.add(rightCuff);

    const rightWristNode = new THREE.Group();
    rightWristNode.position.set(0, -0.21, 0);
    rightElbowNode.add(rightWristNode);
    nodesRef.current.rightWrist = rightWristNode;

    // Right Waving Hand (Palm facing viewer, all 5 fingers open and clearly separated!)
    const rightHandGroup = new THREE.Group();
    rightWristNode.add(rightHandGroup);
    nodesRef.current.rightHand = rightHandGroup;

    const rightPalmGeo = new THREE.BoxGeometry(0.065, 0.075, 0.022);
    const rightPalm = new THREE.Mesh(rightPalmGeo, skinMat);
    rightPalm.position.set(0, -0.038, 0);
    rightHandGroup.add(rightPalm);

    // 5 Separate Articulated Fingers (Thumb, Index, Middle, Ring, Pinky)
    const rFingers = [];
    const rFingerOffsets = [
      { x: -0.022, y: -0.075, len: 0.034 }, // Index
      { x: -0.007, y: -0.078, len: 0.038 }, // Middle
      { x: 0.008, y: -0.076, len: 0.035 },  // Ring
      { x: 0.022, y: -0.072, len: 0.028 },  // Pinky
    ];

    rFingerOffsets.forEach(({ x, y, len }) => {
      const fRoot = new THREE.Group();
      fRoot.position.set(x, y, 0);
      rightHandGroup.add(fRoot);

      const fGeo = new THREE.BoxGeometry(0.012, len, 0.014);
      const fMesh = new THREE.Mesh(fGeo, skinMat);
      fMesh.position.set(0, -len / 2, 0);
      fRoot.add(fMesh);
      rFingers.push(fRoot);
    });

    // Thumb pointing outward-left
    const thumbRoot = new THREE.Group();
    thumbRoot.position.set(-0.036, -0.025, 0.005);
    thumbRoot.rotation.z = 0.45;
    rightHandGroup.add(thumbRoot);

    const thumbGeo = new THREE.BoxGeometry(0.014, 0.028, 0.014);
    const thumb = new THREE.Mesh(thumbGeo, skinMat);
    thumb.position.set(0, -0.014, 0);
    thumbRoot.add(thumb);
    rFingers.push(thumbRoot);
    nodesRef.current.rightFingers = rFingers;

    // Resting Wave Pose for Right Arm (Raised up high, elbow bent, hand open facing viewer!)
    // Rotations calibrated so the hand is raised high in the air waving naturally
    const waveShoulderRot = { x: -0.28, y: 0.38, z: 1.45 };
    const waveElbowRot = { x: 1.55, y: -0.32, z: 0 };
    const waveWristRot = { x: 0, y: 0, z: 0 };

    rightShoulderNode.rotation.set(waveShoulderRot.x, waveShoulderRot.y, waveShoulderRot.z);
    rightElbowNode.rotation.set(waveElbowRot.x, waveElbowRot.y, waveElbowRot.z);
    rightWristNode.rotation.set(waveWristRot.x, waveWristRot.y, waveWristRot.z);

    // ----------------------------------------------------
    // ANIMATION LOOP (Waving, Blinking, Speech & Gaze)
    // ----------------------------------------------------
    const clock = clockRef.current;

    const animate = () => {
      animFrameId.current = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Soft spring damping for subtle gaze tracking
      currentMouse.current.x += (targetMouse.current.x - currentMouse.current.x) * 0.05;
      currentMouse.current.y += (targetMouse.current.y - currentMouse.current.y) * 0.05;

      const gazeYaw = currentMouse.current.x * 0.22;
      const gazePitch = -currentMouse.current.y * 0.14;

      // 1. Natural Idle Breathing & Micro-Movement
      if (!prefersReducedMotion) {
        const breath = Math.sin(elapsed * 1.8) * 0.012;
        chestNode.position.y = 0.20 + breath;
        chestNode.scale.set(1 + breath * 0.4, 1 + breath * 0.2, 1 + breath * 0.4);
      }

      // 2. Periodic Natural Blinking (Quick close, smooth ease-out open)
      if (elapsed > nextBlinkTime.current && !isBlinking.current) {
        isBlinking.current = true;
        blinkProgress.current = 0;
      }

      if (isBlinking.current) {
        blinkProgress.current += 0.075;
        if (blinkProgress.current < 0.5) {
          const t = blinkProgress.current / 0.5;
          const rot = THREE.MathUtils.lerp(-Math.PI * 0.48, 0.06, t);
          nodesRef.current.leftEyelid.rotation.x = rot;
          nodesRef.current.rightEyelid.rotation.x = rot;
        } else if (blinkProgress.current < 1.0) {
          const t = (blinkProgress.current - 0.5) / 0.5;
          const rot = THREE.MathUtils.lerp(0.06, -Math.PI * 0.48, t);
          nodesRef.current.leftEyelid.rotation.x = rot;
          nodesRef.current.rightEyelid.rotation.x = rot;
        } else {
          isBlinking.current = false;
          nodesRef.current.leftEyelid.rotation.x = -Math.PI * 0.48;
          nodesRef.current.rightEyelid.rotation.x = -Math.PI * 0.48;
          nextBlinkTime.current = elapsed + 3.0 + Math.random() * 2.5;
        }
      }

      // 3. Greeting State vs Idle Waving
      const greetingDuration = 4.0;
      const greetingTime = elapsed - greetingStartTime.current;

      if (greetingTime >= 0 && greetingTime < greetingDuration) {
        // ACTIVE GREETING ("Ready to work!")
        const waveT = greetingTime / greetingDuration;

        // Fluid, expressive hand wave arc (wrist flex + elbow micro-sway)
        const waveAngle = Math.sin(waveT * Math.PI * 9.0) * 0.48;
        rightShoulderNode.rotation.set(-0.28, 0.38, 1.45);
        rightElbowNode.rotation.set(1.55, -0.32, waveAngle * 0.18);
        rightWristNode.rotation.z = waveAngle;

        // Friendly finger spread
        nodesRef.current.rightFingers.forEach((f, idx) => {
          f.rotation.z = Math.sin(waveT * Math.PI * 8.0 + idx) * 0.08;
        });

        // Attentive friendly head nod & gaze toward visitor
        headNode.rotation.x = -0.04 + Math.sin(waveT * Math.PI * 4) * 0.03 + gazePitch;
        headNode.rotation.y = 0.08 + gazeYaw;

        // Speech visemes for "Ready to work!"
        const speechT = greetingTime;
        if (speechT < 0.8) {
          // "Rea-" (jaw opens, lips parted)
          const p = Math.sin((speechT / 0.8) * Math.PI);
          nodesRef.current.jaw.position.y = 0.08 - p * 0.03;
          nodesRef.current.jaw.rotation.x = p * 0.07;
          nodesRef.current.upperLip.scale.x = 1.0;
        } else if (speechT < 1.6) {
          // "-dy" (lips spread in smiling viseme)
          const p = Math.sin(((speechT - 0.8) / 0.8) * Math.PI);
          nodesRef.current.jaw.position.y = 0.08 - 0.01;
          nodesRef.current.jaw.rotation.x = 0.03;
          nodesRef.current.upperLip.scale.x = 1 + p * 0.28;
          nodesRef.current.lowerLip.scale.x = 1 + p * 0.28;
        } else if (speechT < 2.4) {
          // "to" (lips round into 'o' shape)
          const p = Math.sin(((speechT - 1.6) / 0.8) * Math.PI);
          nodesRef.current.jaw.position.y = 0.08 - p * 0.02;
          nodesRef.current.jaw.rotation.x = p * 0.05;
          nodesRef.current.upperLip.scale.x = 1 - p * 0.35;
          nodesRef.current.lowerLip.scale.x = 1 - p * 0.35;
        } else if (speechT < 3.4) {
          // "work!" (jaw opens on 'w-er', closes on 'k')
          const p = Math.sin(((speechT - 2.4) / 1.0) * Math.PI);
          nodesRef.current.jaw.position.y = 0.08 - p * 0.028;
          nodesRef.current.jaw.rotation.x = p * 0.07;
          nodesRef.current.upperLip.scale.x = 1 - p * 0.15;
          nodesRef.current.lowerLip.scale.x = 1 - p * 0.15;
        } else {
          // Return mouth to warm relaxed smile
          nodesRef.current.jaw.position.y = 0.08;
          nodesRef.current.jaw.rotation.x = 0;
          nodesRef.current.upperLip.scale.set(1, 1, 1);
          nodesRef.current.lowerLip.scale.set(1, 1, 1);
        }
      } else {
        // IDLE STATE (Gentle continuous friendly wave & head tracking)
        const idleWave = Math.sin(elapsed * 2.8) * 0.16;
        rightShoulderNode.rotation.set(waveShoulderRot.x, waveShoulderRot.y, waveShoulderRot.z);
        rightElbowNode.rotation.set(waveElbowRot.x, waveElbowRot.y, idleWave * 0.12);
        rightWristNode.rotation.z = idleWave;

        // Head smoothly follows cursor with gentle tilt
        headNode.rotation.x = gazePitch * 0.4;
        headNode.rotation.y = gazeYaw * 0.6;

        // Reset jaw in idle
        nodesRef.current.jaw.position.y = 0.08;
        nodesRef.current.jaw.rotation.x = 0;
        nodesRef.current.upperLip.scale.set(1, 1, 1);
        nodesRef.current.lowerLip.scale.set(1, 1, 1);
      }

      renderer.render(scene, camera);
    };

    animate();

    // Resize handler
    const handleResize = () => {
      if (!container || !renderer || !camera) return;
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
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
      if (renderer && renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [webglSupported]);

  // Pointer move handler for natural head tracking
  const handlePointerMove = (e) => {
    if (!mountRef.current) return;
    const rect = mountRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    targetMouse.current = {
      x: Math.max(-1, Math.min(1, x)),
      y: Math.max(-1, Math.min(1, y)),
    };
  };

  const handlePointerLeave = () => {
    targetMouse.current = { x: 0, y: 0 };
  };

  // Fallback for devices without WebGL
  if (!webglSupported) {
    return (
      <div className="w-full max-w-[500px] h-[520px] rounded-3xl bg-[#E8DFCB] border border-[#D9CFB8] p-6 flex flex-col items-center justify-center text-center">
        <UserCheck className="w-12 h-12 text-[#12301F] mb-3" />
        <h4 className="font-bold text-[#12301F] text-lg">3D Software Engineer Avatar</h4>
        <p className="text-xs text-[#35604A] mt-2 max-w-xs">
          Hardware WebGL acceleration is unavailable. Real-time 3D rendering has been gracefully deactivated.
        </p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="relative w-full max-w-[500px] mx-auto flex flex-col items-center select-none"
    >
      {/* 3D Canvas Viewport */}
      <div
        ref={mountRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={triggerGreeting}
        aria-label="3D Indian Boy Software Engineer seated at desk waving hello"
        className="relative w-full h-[500px] sm:h-[550px] rounded-3xl cursor-pointer overflow-hidden transition-all duration-300 shadow-xl shadow-[#12301F]/15 border border-[#D9CFB8]/80 bg-gradient-to-b from-[#F2EBDC]/50 via-[#E8DFCB]/40 to-[#D9CFB8]/30"
      >
        {/* Subtle Top Status Badge with Framer Motion spring entrance */}
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="absolute top-4 left-4 z-10 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#12301F]/90 backdrop-blur-md border border-[#00F5A0]/30 text-white text-xs font-semibold shadow-lg"
        >
          <span className="w-2 h-2 rounded-full bg-[#00F5A0] shadow-[0_0_8px_#00F5A0] animate-pulse" />
          <span>Software Engineer • Waving Hello</span>
        </motion.div>

        {/* Live Speech Indicator badge with AnimatePresence */}
        <AnimatePresence>
          {isSpeaking && (
            <motion.div
              initial={{ opacity: 0, scale: 0.7, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.7, y: -10 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className="absolute top-4 right-4 z-10 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#00F5A0] text-[#0A1A12] text-xs font-bold shadow-lg"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>"Ready to work!"</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Interactive Toolbar with Framer Motion */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 p-1.5 rounded-full bg-[#12301F]/90 backdrop-blur-md border border-white/20 shadow-xl"
        >
          {/* Greeting Trigger Button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.94 }}
            onClick={(e) => {
              e.stopPropagation();
              triggerGreeting();
            }}
            disabled={isGreeting}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
              isGreeting
                ? 'bg-[#00F5A0] text-[#0A1A12] shadow-sm'
                : 'bg-white/10 text-white hover:bg-white/20 active:scale-95'
            }`}
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isGreeting ? 'animate-spin' : ''}`} />
            <span>{isGreeting ? 'Greeting...' : 'Ready to work!'}</span>
          </motion.button>

          {/* Audio Mute/Unmute Toggle */}
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            onClick={(e) => {
              e.stopPropagation();
              setSoundEnabled(!soundEnabled);
            }}
            title={soundEnabled ? 'Speech audio active' : 'Speech audio muted'}
            className={`p-2 rounded-full text-xs font-semibold transition-all ${
              soundEnabled
                ? 'bg-[#00F5A0] text-[#0A1A12]'
                : 'text-white/80 hover:bg-white/10'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
          </motion.button>
        </motion.div>
      </div>

      {/* Subtle interaction helper hint */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="flex items-center gap-2 text-xs font-medium text-[#35604A] mt-2.5 bg-[#E8DFCB]/80 px-4 py-1.5 rounded-full border border-[#D9CFB8]"
      >
        <Sparkles className="w-3.5 h-3.5 text-[#12301F]" />
        <span>Hover to direct gaze • Tap character to greet</span>
      </motion.div>
    </motion.div>
  );
}
