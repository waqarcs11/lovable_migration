import React from 'react';
import { Info, Lock } from 'lucide-react';
import { GatedFeature, useFeatureGating } from '@/hooks/useFeatureGating';
import { cn } from '@/lib/utils';

interface FeaturePreviewBannerProps {
  feature: GatedFeature;
  className?: string;
}

export const FeaturePreviewBanner: React.FC<FeaturePreviewBannerProps> = ({
  feature,
  className,
}) => {
  const { isFeaturePreview, getPreviewBannerMessage } = useFeatureGating();

  if (!isFeaturePreview(feature)) {
    return null;
  }

  const { title, description } = getPreviewBannerMessage(feature);

  return (
    <div className={cn(
      "flex items-center gap-3 px-4 py-2.5 rounded-lg bg-muted/50 border border-border/50",
      className
    )}>
      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 shrink-0">
        <Info className="h-4 w-4 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground leading-tight">
          {title}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {description}
        </p>
      </div>
      <Lock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
    </div>
  );
};
