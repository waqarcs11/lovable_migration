import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { secureStorage } from '@/utils/secureStorage';

interface SettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  showProgress: boolean;
  onShowProgressChange: (show: boolean) => void;
}

const SettingsModal = ({ open, onOpenChange, showProgress, onShowProgressChange }: SettingsModalProps) => {
  const [localShowProgress, setLocalShowProgress] = useState(showProgress);

  useEffect(() => {
    setLocalShowProgress(showProgress);
  }, [showProgress]);

  const handleProgressToggle = (checked: boolean) => {
    setLocalShowProgress(checked);
    onShowProgressChange(checked);
    
    // Persist to secure storage
    secureStorage.setItem('initiatives-show-progress', checked);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription>
            Configure your display preferences for the initiatives page.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="show-progress"
              checked={localShowProgress}
              onCheckedChange={handleProgressToggle}
            />
            <Label htmlFor="show-progress" className="text-sm font-medium">
              Show Progress Bar
            </Label>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SettingsModal;