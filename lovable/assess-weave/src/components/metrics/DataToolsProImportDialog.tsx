import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { ExternalLink, Key, CheckCircle, Loader2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface DataToolsProImportDialogProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  hasApiKey: boolean;
  onApiKeySaved: (key: string) => void;
  onImportFromDTP: () => void;
}

export function DataToolsProImportDialog({
  open, onOpenChange, hasApiKey, onApiKeySaved, onImportFromDTP,
}: DataToolsProImportDialogProps) {
  const [apiKey, setApiKey] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSaveKey = async () => {
    if (!apiKey.trim()) {
      toast({ title: 'API key required', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      // Store API key in localStorage for now (tenant-scoped storage would be better)
      localStorage.setItem('dtp_api_key', apiKey.trim());
      onApiKeySaved(apiKey.trim());
      toast({ title: 'API key saved', description: 'You can now import metrics from DataTools Pro.' });
    } catch (err) {
      toast({ title: 'Failed to save API key', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  if (hasApiKey) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-primary" />
              Import from DataTools Pro
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Your DataTools Pro API key is configured. Click below to sync metrics from your DataTools Pro instance.
            </p>
            <Button className="w-full" onClick={() => { onImportFromDTP(); onOpenChange(false); }}>
              Sync Metrics from DataTools Pro
            </Button>
            <Button variant="ghost" size="sm" className="w-full text-muted-foreground" onClick={() => {
              localStorage.removeItem('dtp_api_key');
              onApiKeySaved('');
              toast({ title: 'API key removed' });
            }}>
              Remove API Key
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Connect to DataTools Pro</DialogTitle>
        </DialogHeader>
        <div className="grid md:grid-cols-2 gap-6">
          {/* Left side — instructions + API key */}
          <div className="space-y-4">
            <div className="space-y-2">
              <h3 className="font-semibold text-foreground">Import metrics directly</h3>
              <p className="text-sm text-muted-foreground">
                Connect your DataTools Pro account to automatically import your metrics glossary, including definitions, domains, and lineage.
              </p>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2">
                <span className="bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold shrink-0">1</span>
                <span className="text-muted-foreground">Log into your DataTools Pro workspace</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold shrink-0">2</span>
                <span className="text-muted-foreground">Go to Settings → API Keys → Generate Key</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold shrink-0">3</span>
                <span className="text-muted-foreground">Paste your API key below</span>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <Label htmlFor="dtp-api-key" className="flex items-center gap-1.5">
                <Key className="h-3.5 w-3.5" />
                DataTools Pro API Key
              </Label>
              <Input
                id="dtp-api-key"
                type="password"
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder="dtp_sk_..."
              />
              <Button onClick={handleSaveKey} disabled={!apiKey.trim() || saving} className="w-full">
                {saving ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Key className="h-4 w-4 mr-1.5" />}
                Save & Connect
              </Button>
            </div>
          </div>

          {/* Right side — YouTube video */}
          <div className="space-y-3">
            <h3 className="font-semibold text-foreground">See how it works</h3>
            <div className="aspect-video rounded-lg overflow-hidden border bg-muted">
              <iframe
                src="https://www.youtube.com/embed/JWz8zU3-F4I"
                title="DataTools Pro - Metrics Glossary Import"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Learn about the Metrics Glossary and how DataTools Pro helps you reconcile metrics across systems.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
