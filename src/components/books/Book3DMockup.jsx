import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { Download, RotateCcw, Loader2, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const BOOK_W = 1.4;  // 8.5 ratio
const BOOK_H = 1.8;  // 11 ratio
const BOOK_D = 0.18; // spine thickness

export default function Book3DMockup({ frontUrl, backUrl, title }) {
  const mountRef = useRef(null);
  const rendererRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const bookGroupRef = useRef(null);
  const animFrameRef = useRef(null);
  const isDragging = useRef(false);
  const lastMouse = useRef({ x: 0, y: 0 });
  const rotationRef = useRef({ x: -0.2, y: 0.6 });

  const [loading, setLoading] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const autoRotateRef = useRef(true);

  useEffect(() => { autoRotateRef.current = autoRotate; }, [autoRotate]);

  const loadTexture = (url) => new Promise((resolve) => {
    if (!url) {
      const canvas = document.createElement('canvas');
      canvas.width = 256; canvas.height = 256;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No Cover', 128, 128);
      resolve(new THREE.CanvasTexture(canvas));
      return;
    }
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(url, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      resolve(tex);
    }, undefined, () => {
      const canvas = document.createElement('canvas');
      canvas.width = 256; canvas.height = 256;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 0, 256, 256);
      resolve(new THREE.CanvasTexture(canvas));
    });
  });

  const buildSpineTexture = useCallback((titleText) => {
    const canvas = document.createElement('canvas');
    canvas.width = 64; canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 64, 0);
    grad.addColorStop(0, '#6d28d9');
    grad.addColorStop(1, '#4f46e5');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 512);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(32, 490);
    ctx.rotate(-Math.PI / 2);
    const maxLen = 30;
    const label = (titleText || 'KDP Book').length > maxLen
      ? (titleText || 'KDP Book').substring(0, maxLen) + '…'
      : (titleText || 'KDP Book');
    ctx.fillText(label, 0, 0);
    ctx.restore();
    return new THREE.CanvasTexture(canvas);
  }, []);

  const buildPagesTex = useCallback(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64; canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f8f7f2';
    ctx.fillRect(0, 0, 64, 512);
    for (let y = 0; y < 512; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? '#e8e6df' : '#f8f7f2';
      ctx.fillRect(0, y, 64, 1);
    }
    return new THREE.CanvasTexture(canvas);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const W = container.clientWidth;
    const H = container.clientHeight;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf1f5f9);
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 100);
    camera.position.set(0, 0.3, 4.5);
    cameraRef.current = camera;

    // Lights
    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(3, 5, 5);
    dirLight.castShadow = true;
    scene.add(dirLight);
    const fillLight = new THREE.DirectionalLight(0xd4c5ff, 0.4);
    fillLight.position.set(-3, 2, -2);
    scene.add(fillLight);

    // Ground shadow plane
    const groundGeo = new THREE.PlaneGeometry(10, 10);
    const groundMat = new THREE.ShadowMaterial({ opacity: 0.15 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -BOOK_H / 2 - 0.01;
    ground.receiveShadow = true;
    scene.add(ground);

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Build book
    const group = new THREE.Group();
    bookGroupRef.current = group;
    scene.add(group);

    const init = async () => {
      const [frontTex, backTex] = await Promise.all([
        loadTexture(frontUrl),
        loadTexture(backUrl),
      ]);
      const spineTex = buildSpineTexture(title);
      const pagesTex = buildPagesTex();

      // Materials for each face: right, left, top, bottom, front, back
      const materials = [
        new THREE.MeshStandardMaterial({ map: spineTex, roughness: 0.6 }),   // right (spine)
        new THREE.MeshStandardMaterial({ map: pagesTex, roughness: 0.8 }),   // left (pages)
        new THREE.MeshStandardMaterial({ color: 0xf0ede6, roughness: 0.9 }), // top
        new THREE.MeshStandardMaterial({ color: 0xf0ede6, roughness: 0.9 }), // bottom
        new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.4, metalness: 0.05 }), // front
        new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.4, metalness: 0.05 }),  // back
      ];

      const geo = new THREE.BoxGeometry(BOOK_D, BOOK_H, BOOK_W);
      const mesh = new THREE.Mesh(geo, materials);
      mesh.castShadow = true;
      group.add(mesh);

      // Page edges detail
      const edgeGeo = new THREE.BoxGeometry(BOOK_D - 0.01, BOOK_H - 0.02, BOOK_W - 0.02);
      const edgeMat = new THREE.MeshStandardMaterial({ color: 0xf5f3ee, roughness: 1 });
      // Already covered by main box, just subtle inner look via UV — skip extra geo

      group.rotation.x = rotationRef.current.x;
      group.rotation.y = rotationRef.current.y;

      setLoading(false);
    };

    init();

    // Animation loop
    const animate = () => {
      animFrameRef.current = requestAnimationFrame(animate);
      if (autoRotateRef.current && bookGroupRef.current && !isDragging.current) {
        bookGroupRef.current.rotation.y += 0.005;
        rotationRef.current.y = bookGroupRef.current.rotation.y;
      }
      renderer.render(scene, camera);
    };
    animate();

    // Mouse drag
    const onMouseDown = (e) => {
      isDragging.current = true;
      setAutoRotate(false);
      autoRotateRef.current = false;
      lastMouse.current = { x: e.clientX, y: e.clientY };
    };
    const onMouseMove = (e) => {
      if (!isDragging.current || !bookGroupRef.current) return;
      const dx = e.clientX - lastMouse.current.x;
      const dy = e.clientY - lastMouse.current.y;
      bookGroupRef.current.rotation.y += dx * 0.012;
      bookGroupRef.current.rotation.x += dy * 0.008;
      bookGroupRef.current.rotation.x = Math.max(-0.8, Math.min(0.8, bookGroupRef.current.rotation.x));
      rotationRef.current = { x: bookGroupRef.current.rotation.x, y: bookGroupRef.current.rotation.y };
      lastMouse.current = { x: e.clientX, y: e.clientY };
    };
    const onMouseUp = () => { isDragging.current = false; };

    // Touch drag
    const onTouchStart = (e) => {
      isDragging.current = true;
      setAutoRotate(false);
      autoRotateRef.current = false;
      lastMouse.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onTouchMove = (e) => {
      if (!isDragging.current || !bookGroupRef.current) return;
      const dx = e.touches[0].clientX - lastMouse.current.x;
      const dy = e.touches[0].clientY - lastMouse.current.y;
      bookGroupRef.current.rotation.y += dx * 0.012;
      bookGroupRef.current.rotation.x += dy * 0.008;
      bookGroupRef.current.rotation.x = Math.max(-0.8, Math.min(0.8, bookGroupRef.current.rotation.x));
      rotationRef.current = { x: bookGroupRef.current.rotation.x, y: bookGroupRef.current.rotation.y };
      lastMouse.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };

    container.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    container.addEventListener('touchstart', onTouchStart);
    window.addEventListener('touchmove', onTouchMove);
    window.addEventListener('touchend', onMouseUp);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      container.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      container.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onMouseUp);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [frontUrl, backUrl, title]);

  const handleDownload = () => {
    if (!rendererRef.current) return;
    try {
      rendererRef.current.render(sceneRef.current, cameraRef.current);
      const dataUrl = rendererRef.current.domElement.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `mockup-3d-${(title || 'book').replace(/\s+/g, '-').toLowerCase()}.png`;
      link.click();
      toast.success('Mockup 3D scaricato!');
    } catch {
      toast.error('Errore download mockup');
    }
  };

  const handleReset = () => {
    if (!bookGroupRef.current) return;
    rotationRef.current = { x: -0.2, y: 0.6 };
    bookGroupRef.current.rotation.x = -0.2;
    bookGroupRef.current.rotation.y = 0.6;
    setAutoRotate(true);
    autoRotateRef.current = true;
  };

  return (
    <div className="space-y-3">
      <div className="relative rounded-2xl overflow-hidden border border-border bg-slate-100 shadow-inner" style={{ height: 380 }}>
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-100 z-10 gap-2">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Caricamento mockup 3D...</p>
          </div>
        )}
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
        {!loading && (
          <div className="absolute bottom-3 left-0 right-0 flex justify-center">
            <p className="text-[11px] text-slate-400 bg-white/70 px-2 py-0.5 rounded-full backdrop-blur-sm">
              🖱️ Trascina per ruotare
            </p>
          </div>
        )}
      </div>
      <div className="flex gap-2 justify-end">
        <Button variant="outline" size="sm" onClick={handleReset} className="gap-1.5 rounded-xl text-xs">
          <RotateCcw className="w-3 h-3" /> Reset
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => { setAutoRotate(v => { autoRotateRef.current = !v; return !v; }); }}
          className="gap-1.5 rounded-xl text-xs"
        >
          <BookOpen className="w-3 h-3" /> {autoRotate ? 'Pausa' : 'Rotazione'}
        </Button>
        <Button size="sm" onClick={handleDownload} disabled={loading} className="gap-1.5 rounded-xl text-xs shadow shadow-primary/20">
          <Download className="w-3 h-3" /> Scarica Mockup
        </Button>
      </div>
    </div>
  );
}