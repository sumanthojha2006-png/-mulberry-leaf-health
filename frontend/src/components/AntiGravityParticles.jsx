import React, { useEffect, useRef } from 'react';
import { useAntiGravity } from '../context/AntiGravityContext';

const AntiGravityParticles = () => {
  const canvasRef = useRef(null);
  const { isAntiGravityActive } = useAntiGravity();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId;
    let particles = [];

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    class Particle {
      constructor() {
        this.reset();
        // Scatter initially across the entire canvas height
        this.y = Math.random() * canvas.height;
      }

      reset() {
        this.x = Math.random() * canvas.width;
        this.y = canvas.height + 20;
        this.size = Math.random() * 5 + 2;
        this.speed = Math.random() * 0.6 + 0.15;
        this.speedMultiplier = isAntiGravityActive ? 3.0 : 0.4;
        this.opacity = Math.random() * 0.35 + 0.1;
        this.wobble = Math.random() * 0.02;
      }

      update() {
        this.y -= this.speed * this.speedMultiplier;
        this.x += Math.sin(this.y * this.wobble) * 0.3;

        if (this.y < -20) {
          this.reset();
        }
      }

      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        
        if (isAntiGravityActive) {
          // Vibrant floating green and teal particles
          const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
          grad.addColorStop(0, `rgba(52, 211, 153, ${this.opacity})`);
          grad.addColorStop(1, `rgba(16, 185, 129, 0)`);
          ctx.fillStyle = grad;
        } else {
          // Faint static particles
          ctx.fillStyle = `rgba(100, 116, 139, ${this.opacity * 0.3})`;
        }
        
        ctx.fill();
      }
    }

    const init = () => {
      particles = [];
      const count = Math.min(Math.floor(canvas.width / 15), 100);
      for (let i = 0; i < count; i++) {
        particles.push(new Particle());
      }
    };

    init();

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.update();
        p.draw();
      });
      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [isAntiGravityActive]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0 transition-opacity duration-1000"
      style={{ opacity: isAntiGravityActive ? 0.85 : 0.3 }}
    />
  );
};

export default AntiGravityParticles;
