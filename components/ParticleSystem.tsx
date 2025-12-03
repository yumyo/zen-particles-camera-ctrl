import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { ShapeType } from '../types';

interface ParticleSystemProps {
  shape: ShapeType;
  color: string;
  tension: number; // 0 to 1
}

export const ParticleSystem: React.FC<ParticleSystemProps> = ({ shape, color, tension }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const particlesRef = useRef<THREE.Points | null>(null);
  const requestRef = useRef<number>();
  
  // Data refs to hold state 
  const targetPositionsRef = useRef<Float32Array | null>(null);
  
  // Live updated refs
  const tensionRef = useRef(tension);
  const shapeRef = useRef(shape); // To detect changes inside loop if needed, though we use effect for shape target update

  useEffect(() => {
      tensionRef.current = tension;
  }, [tension]);

  const count = 4000;

  const getPointsForShape = (type: ShapeType, count: number): Float32Array => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      let x = 0, y = 0, z = 0;
      const i3 = i * 3;
      switch (type) {
        case ShapeType.SPHERE: {
          const phi = Math.acos(-1 + (2 * i) / count);
          const theta = Math.sqrt(count * Math.PI) * phi;
          const r = 4;
          x = r * Math.cos(theta) * Math.sin(phi);
          y = r * Math.sin(theta) * Math.sin(phi);
          z = r * Math.cos(phi);
          break;
        }
        case ShapeType.HEART: {
           const t = Math.random() * Math.PI * 2;
           const u = Math.random() * Math.PI;
           const s = 0.25; 
           x = s * 16 * Math.pow(Math.sin(t), 3) * Math.sin(u);
           y = s * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
           z = s * 16 * Math.pow(Math.sin(t), 3) * Math.cos(u);
           break;
        }
        case ShapeType.FLOWER: {
            const u = Math.random() * Math.PI * 2;
            const v = Math.random() * Math.PI;
            const r = 4 * Math.sin(3 * u) * Math.sin(v); 
            x = r * Math.sin(u) * Math.cos(v);
            y = r * Math.sin(u) * Math.sin(v);
            z = r * Math.cos(u);
            break;
        }
        case ShapeType.SATURN: {
            const isRing = Math.random() > 0.4;
            if (isRing) {
                const angle = Math.random() * Math.PI * 2;
                const dist = 6 + Math.random() * 3;
                x = Math.cos(angle) * dist;
                z = Math.sin(angle) * dist;
                y = (Math.random() - 0.5) * 0.5;
                const tilt = 0.4;
                const yt = y * Math.cos(tilt) - z * Math.sin(tilt);
                const zt = y * Math.sin(tilt) + z * Math.cos(tilt);
                y = yt; z = zt;
            } else {
                const r = 3;
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);
                x = r * Math.sin(phi) * Math.cos(theta);
                y = r * Math.sin(phi) * Math.sin(theta);
                z = r * Math.cos(phi);
            }
            break;
        }
        case ShapeType.BUDDHA: {
            const layer = Math.floor(Math.random() * 8);
            const r = 1 + layer * 0.8;
            const theta = Math.random() * Math.PI * 2;
            y = -4 + layer * 1.2;
            x = r * Math.cos(theta) * (1 - layer/10);
            z = r * Math.sin(theta) * (1 - layer/10);
            break;
        }
        case ShapeType.FIREWORKS: {
             const theta = Math.random() * Math.PI * 2;
             const phi = Math.acos(2 * Math.random() - 1);
             const r = Math.random() * 10; 
             x = r * Math.sin(phi) * Math.cos(theta);
             y = r * Math.sin(phi) * Math.sin(theta);
             z = r * Math.cos(phi);
             break;
        }
      }
      positions[i3] = x;
      positions[i3 + 1] = y;
      positions[i3 + 2] = z;
    }
    return positions;
  }

  useEffect(() => {
    if (!mountRef.current) return;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x000000, 0.03);

    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 18;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mountRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const geometry = new THREE.BufferGeometry();
    const initialPos = getPointsForShape(shape, count);
    targetPositionsRef.current = initialPos;
    
    // Create a copy for current positions so we can mutate it
    const currentPos = new Float32Array(initialPos); 
    geometry.setAttribute('position', new THREE.BufferAttribute(currentPos, 3));

    const sprite = new THREE.TextureLoader().load('https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/sprites/spark1.png');

    const material = new THREE.PointsMaterial({
      size: 0.3,
      color: new THREE.Color(color),
      map: sprite,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const particles = new THREE.Points(geometry, material);
    scene.add(particles);
    particlesRef.current = particles;

    const animate = () => {
        requestRef.current = requestAnimationFrame(animate);
        
        if (particlesRef.current && targetPositionsRef.current) {
            const positions = particlesRef.current.geometry.attributes.position.array as Float32Array;
            const target = targetPositionsRef.current;
            const lerpSpeed = 0.03;
            
            // Slow rotation
            particlesRef.current.rotation.y += 0.001 + (tensionRef.current * 0.01);
            particlesRef.current.rotation.x += 0.0005;

            // Update Positions
            for (let i = 0; i < count; i++) {
                const i3 = i * 3;
                positions[i3] += (target[i3] - positions[i3]) * lerpSpeed;
                positions[i3 + 1] += (target[i3 + 1] - positions[i3 + 1]) * lerpSpeed;
                positions[i3 + 2] += (target[i3 + 2] - positions[i3 + 2]) * lerpSpeed;
            }
            particlesRef.current.geometry.attributes.position.needsUpdate = true;
            
            // Handle Tension Expansion via Scale
            const currentScale = particlesRef.current.scale.x;
            const targetScale = 1 + (tensionRef.current * 1.5);
            const scaleLerp = 0.05;
            const newScale = currentScale + (targetScale - currentScale) * scaleLerp;
            
            particlesRef.current.scale.set(newScale, newScale, newScale);
        }

        renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
        window.removeEventListener('resize', handleResize);
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
        if (mountRef.current && rendererRef.current) {
            mountRef.current.removeChild(rendererRef.current.domElement);
        }
        renderer.dispose();
    };
  }, []); // Only mount once

  // Update target when shape changes
  useEffect(() => {
    targetPositionsRef.current = getPointsForShape(shape, count);
  }, [shape]);

  // Update color
  useEffect(() => {
    if (particlesRef.current) {
        (particlesRef.current.material as THREE.PointsMaterial).color.set(color);
    }
  }, [color]);

  return <div ref={mountRef} className="absolute inset-0 z-0 bg-radial-gradient from-gray-900 to-black" />;
};
