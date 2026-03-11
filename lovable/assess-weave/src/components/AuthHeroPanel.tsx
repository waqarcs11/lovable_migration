import { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import authHeroLight from '@/assets/auth-hero-light.png';
import authHeroDark from '@/assets/auth-hero-dark.png';

interface AuthHeroPanelProps {
  tagline?: string;
  headline: string;
  description: string;
}

export function AuthHeroPanel({ 
  tagline = "DataTools Pro",
  headline, 
  description 
}: AuthHeroPanelProps) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch - only render theme-dependent content after mount
  useEffect(() => {
    setMounted(true);
  }, []);

  const heroImage = mounted && resolvedTheme === 'dark' ? authHeroDark : authHeroLight;

  return (
    <div className="hidden lg:flex lg:w-1/2 flex-col bg-gradient-to-b from-[hsl(172,66%,28%)] via-[hsl(172,66%,32%)] via-40% to-primary/85 relative overflow-hidden">
      {/* Subtle decorative gradient orbs */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary-foreground/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-primary-foreground/10 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2" />
      
      {/* Content section - centered */}
      <div className="flex-1 flex flex-col justify-center items-center px-12 xl:px-16 py-16 relative z-10 text-center">
        {/* Tagline */}
        <p className="text-sm font-medium text-primary-foreground/90 mb-4 tracking-wide uppercase">
          {tagline}
        </p>
        
        {/* Headline */}
        <h2 className="text-4xl xl:text-5xl font-bold text-primary-foreground leading-tight mb-6 max-w-lg">
          {headline}
        </h2>
        
        {/* Description */}
        <p className="text-lg xl:text-xl text-primary-foreground/85 max-w-lg leading-relaxed">
          {description}
        </p>
      </div>
      
      {/* Image section - bottom portion */}
      <div className="relative h-[45%] min-h-[280px]">
        {/* Decorative accent */}
        <div className="absolute -left-4 top-0 w-2 h-24 bg-primary-foreground/20 rounded-full" />
        
        {/* Image container with subtle frame effect */}
        <div className="absolute inset-x-8 top-0 bottom-8 rounded-2xl overflow-hidden shadow-2xl">
          <img
            src={heroImage}
            alt="Team collaboration"
            className="w-full h-full object-cover transition-opacity duration-300"
          />
          {/* Subtle gradient overlay for polish */}
          <div className="absolute inset-0 bg-gradient-to-t from-primary/30 via-transparent to-transparent" />
        </div>
        
        {/* Decorative lines */}
        <svg 
          className="absolute bottom-4 right-4 w-32 h-32 text-primary-foreground/10"
          viewBox="0 0 100 100"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
        >
          <path d="M0 80 Q 50 60, 100 80" />
          <path d="M0 85 Q 50 65, 100 85" />
          <path d="M0 90 Q 50 70, 100 90" />
        </svg>
      </div>
    </div>
  );
}
