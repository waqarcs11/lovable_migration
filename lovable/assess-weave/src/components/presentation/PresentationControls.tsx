import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
  ChevronLeft, ChevronRight, Maximize2, Minimize2,
  Settings, Sun, Moon, Plus
} from 'lucide-react';

interface PresentationControlsProps {
  currentSlide: number;
  totalSlides: number;
  isFullscreen: boolean;
  theme: 'light' | 'dark';
  primaryColor: string;
  secondaryColor: string;
  onPrev: () => void;
  onNext: () => void;
  onGoToSlide: (index: number) => void;
  onToggleFullscreen: () => void;
  onThemeChange: (theme: 'light' | 'dark') => void;
  onPrimaryColorChange: (color: string) => void;
  onSecondaryColorChange: (color: string) => void;
  onAddArtifact: () => void;
}

export function PresentationControls({
  currentSlide,
  totalSlides,
  isFullscreen,
  theme,
  primaryColor,
  secondaryColor,
  onPrev,
  onNext,
  onGoToSlide,
  onToggleFullscreen,
  onThemeChange,
  onPrimaryColorChange,
  onSecondaryColorChange,
  onAddArtifact,
}: PresentationControlsProps) {
  return (
    <div
      className="fixed top-4 right-4 z-50 flex items-center gap-2 px-3 py-2 rounded-full shadow-lg backdrop-blur-sm border bg-card/90 border-border"
    >
      <Button variant="ghost" size="icon" onClick={onPrev} disabled={currentSlide === 0} className="h-8 w-8">
        <ChevronLeft className="h-4 w-4" />
      </Button>

      <div className="flex items-center gap-1">
        {Array.from({ length: totalSlides }).map((_, idx) => (
          <button
            key={idx}
            onClick={() => onGoToSlide(idx)}
            className={`w-2 h-2 rounded-full transition-all ${
              idx === currentSlide
                ? 'w-6'
                : 'bg-muted-foreground/30 hover:bg-muted-foreground/50'
            }`}
            style={idx === currentSlide ? { backgroundColor: primaryColor } : undefined}
          />
        ))}
      </div>

      <Button variant="ghost" size="icon" onClick={onNext} disabled={currentSlide === totalSlides - 1} className="h-8 w-8">
        <ChevronRight className="h-4 w-4" />
      </Button>

      <div className="w-px h-4 bg-border mx-1" />

      <Button variant="ghost" size="icon" onClick={onAddArtifact} className="h-8 w-8" title="Add artifact">
        <Plus className="h-4 w-4" />
      </Button>

      <Button variant="ghost" size="icon" onClick={onToggleFullscreen} className="h-8 w-8">
        {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
      </Button>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Settings className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80" align="end">
          <div className="space-y-4">
            <div>
              <Label className="text-sm font-medium">Theme</Label>
              <ToggleGroup
                type="single"
                value={theme}
                onValueChange={(v) => v && onThemeChange(v as 'light' | 'dark')}
                className="mt-2"
              >
                <ToggleGroupItem value="light" className="gap-2">
                  <Sun className="h-4 w-4" /> Light
                </ToggleGroupItem>
                <ToggleGroupItem value="dark" className="gap-2">
                  <Moon className="h-4 w-4" /> Dark
                </ToggleGroupItem>
              </ToggleGroup>
            </div>

            <div>
              <Label className="text-sm font-medium">Primary Color</Label>
              <div className="flex gap-2 mt-2">
                <Input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => onPrimaryColorChange(e.target.value)}
                  className="w-12 h-10 p-1 cursor-pointer"
                />
                <Input
                  value={primaryColor}
                  onChange={(e) => onPrimaryColorChange(e.target.value)}
                  className="flex-1"
                  placeholder="#16a34a"
                />
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium">Secondary Color</Label>
              <div className="flex gap-2 mt-2">
                <Input
                  type="color"
                  value={secondaryColor}
                  onChange={(e) => onSecondaryColorChange(e.target.value)}
                  className="w-12 h-10 p-1 cursor-pointer"
                />
                <Input
                  value={secondaryColor}
                  onChange={(e) => onSecondaryColorChange(e.target.value)}
                  className="flex-1"
                  placeholder="#059669"
                />
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
