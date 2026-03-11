import { useEffect, useState, useCallback } from 'react';
import { cn } from '@/lib/utils';

export type CelebrationEffect = 'confetti' | 'fireworks' | 'sparkles' | 'hearts' | 'stars' | 'none';

interface Particle {
  id: number;
  x: number;
  y: number;
  color: string;
  size: number;
  rotation: number;
  delay: number;
  duration: number;
  type: 'confetti' | 'spark' | 'heart' | 'star' | 'firework';
}

interface CelebrationEffectsProps {
  effect: CelebrationEffect;
  isActive: boolean;
  duration?: number;
  className?: string;
}

const CONFETTI_COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', 
  '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'
];

const HEART_COLORS = ['#FF6B6B', '#FF8E8E', '#FFB3B3', '#E91E63', '#F48FB1'];
const STAR_COLORS = ['#FFD700', '#FFA500', '#FF8C00', '#FFEC8B', '#F0E68C'];
const FIREWORK_COLORS = ['#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF', '#FFA500', '#FF69B4'];

function generateParticles(effect: CelebrationEffect, count: number): Particle[] {
  const particles: Particle[] = [];
  
  for (let i = 0; i < count; i++) {
    const baseParticle = {
      id: i,
      x: Math.random() * 100,
      delay: Math.random() * 0.5,
    };

    switch (effect) {
      case 'confetti':
        particles.push({
          ...baseParticle,
          y: -10 - Math.random() * 20,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          size: 8 + Math.random() * 6,
          rotation: Math.random() * 360,
          duration: 2.5 + Math.random() * 1.5,
          type: 'confetti',
        });
        break;
      
      case 'fireworks':
        // Create explosion bursts from multiple points
        const burstX = 20 + Math.random() * 60;
        const burstY = 20 + Math.random() * 40;
        const angle = (i % 12) * 30 * (Math.PI / 180);
        const distance = 5 + Math.random() * 15;
        particles.push({
          ...baseParticle,
          x: burstX + Math.cos(angle) * distance,
          y: burstY + Math.sin(angle) * distance,
          color: FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)],
          size: 4 + Math.random() * 4,
          rotation: 0,
          duration: 1 + Math.random() * 0.5,
          delay: Math.floor(i / 12) * 0.3,
          type: 'firework',
        });
        break;
      
      case 'sparkles':
        particles.push({
          ...baseParticle,
          y: Math.random() * 100,
          color: Math.random() > 0.5 ? '#FFD700' : '#FFFFFF',
          size: 3 + Math.random() * 5,
          rotation: 0,
          duration: 0.8 + Math.random() * 0.6,
          delay: Math.random() * 2,
          type: 'spark',
        });
        break;
      
      case 'hearts':
        particles.push({
          ...baseParticle,
          y: 110,
          color: HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)],
          size: 16 + Math.random() * 12,
          rotation: -15 + Math.random() * 30,
          duration: 3 + Math.random() * 2,
          type: 'heart',
        });
        break;
      
      case 'stars':
        particles.push({
          ...baseParticle,
          y: -10 - Math.random() * 10,
          color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
          size: 12 + Math.random() * 10,
          rotation: Math.random() * 360,
          duration: 2 + Math.random() * 1.5,
          type: 'star',
        });
        break;
    }
  }
  
  return particles;
}

function ConfettiPiece({ particle }: { particle: Particle }) {
  const shapes = ['rectangle', 'circle', 'triangle'];
  const shape = shapes[particle.id % shapes.length];
  
  return (
    <div
      className="absolute pointer-events-none animate-confetti-fall"
      style={{
        left: `${particle.x}%`,
        top: `${particle.y}%`,
        animationDelay: `${particle.delay}s`,
        animationDuration: `${particle.duration}s`,
      }}
    >
      <div
        style={{
          width: particle.size,
          height: shape === 'rectangle' ? particle.size * 0.6 : particle.size,
          backgroundColor: particle.color,
          borderRadius: shape === 'circle' ? '50%' : shape === 'triangle' ? '0' : '2px',
          transform: `rotate(${particle.rotation}deg)`,
          clipPath: shape === 'triangle' ? 'polygon(50% 0%, 0% 100%, 100% 100%)' : undefined,
        }}
      />
    </div>
  );
}

function SparkPiece({ particle }: { particle: Particle }) {
  return (
    <div
      className="absolute pointer-events-none animate-sparkle"
      style={{
        left: `${particle.x}%`,
        top: `${particle.y}%`,
        animationDelay: `${particle.delay}s`,
        animationDuration: `${particle.duration}s`,
      }}
    >
      <svg
        width={particle.size * 2}
        height={particle.size * 2}
        viewBox="0 0 24 24"
        fill={particle.color}
      >
        <path d="M12 0L14 10L24 12L14 14L12 24L10 14L0 12L10 10L12 0Z" />
      </svg>
    </div>
  );
}

function HeartPiece({ particle }: { particle: Particle }) {
  return (
    <div
      className="absolute pointer-events-none animate-heart-float"
      style={{
        left: `${particle.x}%`,
        top: `${particle.y}%`,
        animationDelay: `${particle.delay}s`,
        animationDuration: `${particle.duration}s`,
        transform: `rotate(${particle.rotation}deg)`,
      }}
    >
      <svg
        width={particle.size}
        height={particle.size}
        viewBox="0 0 24 24"
        fill={particle.color}
      >
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
      </svg>
    </div>
  );
}

function StarPiece({ particle }: { particle: Particle }) {
  return (
    <div
      className="absolute pointer-events-none animate-star-fall"
      style={{
        left: `${particle.x}%`,
        top: `${particle.y}%`,
        animationDelay: `${particle.delay}s`,
        animationDuration: `${particle.duration}s`,
      }}
    >
      <svg
        width={particle.size}
        height={particle.size}
        viewBox="0 0 24 24"
        fill={particle.color}
        style={{ transform: `rotate(${particle.rotation}deg)` }}
      >
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
      </svg>
    </div>
  );
}

function FireworkPiece({ particle }: { particle: Particle }) {
  return (
    <div
      className="absolute pointer-events-none animate-firework-burst"
      style={{
        left: `${particle.x}%`,
        top: `${particle.y}%`,
        animationDelay: `${particle.delay}s`,
        animationDuration: `${particle.duration}s`,
      }}
    >
      <div
        className="rounded-full"
        style={{
          width: particle.size,
          height: particle.size,
          backgroundColor: particle.color,
          boxShadow: `0 0 ${particle.size}px ${particle.color}`,
        }}
      />
    </div>
  );
}

export function CelebrationEffects({ 
  effect, 
  isActive, 
  duration = 4000,
  className 
}: CelebrationEffectsProps) {
  const [particles, setParticles] = useState<Particle[]>([]);
  const [isVisible, setIsVisible] = useState(false);

  const triggerEffect = useCallback(() => {
    if (effect === 'none') return;
    
    const particleCount = {
      confetti: 100,
      fireworks: 60,
      sparkles: 40,
      hearts: 30,
      stars: 50,
      none: 0,
    }[effect];
    
    setParticles(generateParticles(effect, particleCount));
    setIsVisible(true);
    
    setTimeout(() => {
      setIsVisible(false);
      setParticles([]);
    }, duration);
  }, [effect, duration]);

  useEffect(() => {
    if (isActive) {
      triggerEffect();
    }
  }, [isActive, triggerEffect]);

  if (!isVisible || particles.length === 0) return null;

  return (
    <div 
      className={cn(
        "fixed inset-0 pointer-events-none overflow-hidden z-50",
        className
      )}
      aria-hidden="true"
    >
      {particles.map((particle) => {
        switch (particle.type) {
          case 'confetti':
            return <ConfettiPiece key={particle.id} particle={particle} />;
          case 'spark':
            return <SparkPiece key={particle.id} particle={particle} />;
          case 'heart':
            return <HeartPiece key={particle.id} particle={particle} />;
          case 'star':
            return <StarPiece key={particle.id} particle={particle} />;
          case 'firework':
            return <FireworkPiece key={particle.id} particle={particle} />;
          default:
            return null;
        }
      })}
    </div>
  );
}

// Preview component for settings
export function CelebrationEffectPreview({ 
  effect, 
  onSelect,
  isSelected 
}: { 
  effect: CelebrationEffect; 
  onSelect: () => void;
  isSelected: boolean;
}) {
  const [isPlaying, setIsPlaying] = useState(false);

  const labels: Record<CelebrationEffect, string> = {
    confetti: '🎊 Confetti',
    fireworks: '🎆 Fireworks',
    sparkles: '✨ Sparkles',
    hearts: '💕 Hearts',
    stars: '⭐ Stars',
    none: '🚫 None',
  };

  const descriptions: Record<CelebrationEffect, string> = {
    confetti: 'Colorful confetti rains down',
    fireworks: 'Explosive bursts of color',
    sparkles: 'Twinkling magical sparkles',
    hearts: 'Floating hearts rise up',
    stars: 'Shooting stars cascade',
    none: 'No celebration effect',
  };

  return (
    <div
      onClick={onSelect}
      className={cn(
        "relative p-4 rounded-lg border-2 cursor-pointer transition-all hover:border-primary/50",
        isSelected ? "border-primary bg-primary/5" : "border-border"
      )}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="font-medium">{labels[effect]}</span>
        {effect !== 'none' && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsPlaying(true);
              setTimeout(() => setIsPlaying(false), 3000);
            }}
            className="text-xs text-primary hover:underline"
          >
            Preview
          </button>
        )}
      </div>
      <p className="text-sm text-muted-foreground">{descriptions[effect]}</p>
      
      <CelebrationEffects effect={effect} isActive={isPlaying} duration={3000} />
    </div>
  );
}
