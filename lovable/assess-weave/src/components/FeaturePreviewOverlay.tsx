import React from 'react';
import { Lock, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface FeaturePreviewOverlayProps {
  children: React.ReactNode;
  isPreview: boolean;
  featureLabel?: string;
  onUpgradeClick?: () => void;
  className?: string;
}

export const FeaturePreviewOverlay: React.FC<FeaturePreviewOverlayProps> = ({
  children,
  isPreview,
  featureLabel = 'Preview',
  onUpgradeClick,
  className,
}) => {
  if (!isPreview) {
    return <>{children}</>;
  }

  return (
    <div className={cn("relative", className)}>
      {/* Top upgrade banner - above everything and clickable */}
      <div className="sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-2.5 bg-muted/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{featureLabel}</span>
            {' · '}
            Upgrade to track changes over time and collaborate with your team.
          </span>
        </div>
        {onUpgradeClick && (
          <Button onClick={onUpgradeClick} size="sm" variant="default" className="gap-1.5 shrink-0">
            <Sparkles className="h-3.5 w-3.5" />
            Unlock
          </Button>
        )}
      </div>
      
      {/* Content wrapper with overlay */}
      <div className="relative">
        {/* The actual content - visible */}
        <div className="select-none">
          {children}
        </div>
        
        {/* Gradient overlay that blocks interaction */}
        <div 
          className="absolute inset-0 z-20 cursor-not-allowed"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          style={{
            background: `linear-gradient(
              to bottom,
              hsl(var(--background) / 0.15) 0%,
              hsl(var(--background) / 0.25) 30%,
              hsl(var(--background) / 0.4) 70%,
              hsl(var(--background) / 0.7) 100%
            )`,
          }}
        />
      </div>
    </div>
  );
};
