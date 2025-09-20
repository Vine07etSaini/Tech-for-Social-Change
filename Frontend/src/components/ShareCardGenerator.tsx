import { useState } from 'react';
import { Download, Share2, MessageCircle, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useSarthiStore } from '@/store/useSarthiStore';

export const ShareCardGenerator = () => {
  const { actions, profile, planId } = useSarthiStore();
  const [isGenerating, setIsGenerating] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const completedActions = actions.filter(action => action.completed);
  const totalImpact = actions.reduce((sum, action) => {
    if (action.estimatedImpact.value && action.completed) {
      return sum + action.estimatedImpact.value;
    }
    return sum;
  }, 0);

  const generateShareCard = async () => {
    setIsGenerating(true);
    
    // Simulate share card generation
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // In real implementation, this would generate a PNG/image
    const mockShareUrl = `https://sarthi.app/plan/${planId}`;
    setShareUrl(mockShareUrl);
    setIsGenerating(false);
  };

  const handleWhatsAppShare = () => {
    const message = `🌱 I just completed ${completedActions.length} climate actions with Sarthi! 
    
💚 Total impact: ${totalImpact}kg CO2 saved
🎯 My actions: ${completedActions.map(a => a.title).join(', ')}

Join me in taking climate action: ${shareUrl}`;
    
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(shareUrl || `https://sarthi.app/plan/${planId}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    canvas.width = 400;
    canvas.height = 500;

    // Background gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#10b981');
    gradient.addColorStop(1, '#059669');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // White card background
    ctx.fillStyle = '#ffffff';
    ctx.roundRect(20, 40, canvas.width - 40, canvas.height - 80, 16);
    ctx.fill();

    // Title
    ctx.fillStyle = '#10b981';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('🌱 Climate Impact', canvas.width / 2, 100);

    // User name
    ctx.fillStyle = '#374151';
    ctx.font = 'bold 20px Arial';
    ctx.fillText(profile?.name || 'Climate Champion', canvas.width / 2, 140);

    // Stats
    ctx.font = 'bold 32px Arial';
    ctx.fillStyle = '#10b981';
    ctx.fillText(completedActions.length.toString(), canvas.width / 2 - 80, 200);
    ctx.fillText(totalImpact.toString(), canvas.width / 2 + 80, 200);

    ctx.font = '14px Arial';
    ctx.fillStyle = '#6b7280';
    ctx.fillText('Actions Completed', canvas.width / 2 - 80, 220);
    ctx.fillText('kg CO₂ Saved', canvas.width / 2 + 80, 220);

    // Actions list
    ctx.font = '16px Arial';
    ctx.fillStyle = '#374151';
    ctx.textAlign = 'left';
    let yPos = 270;
    completedActions.slice(0, 5).forEach((action) => {
      ctx.fillText('✓ ' + action.title.substring(0, 35), 40, yPos);
      yPos += 25;
    });

    // Footer
    ctx.font = '12px Arial';
    ctx.fillStyle = '#6b7280';
    ctx.textAlign = 'center';
    ctx.fillText('Join me at sarthi.app', canvas.width / 2, canvas.height - 60);

    // Download
    canvas.toBlob((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `sarthi-impact-${profile?.name || 'user'}.png`;
        a.click();
        URL.revokeObjectURL(url);
      }
    });
  };

  return (
    <div className="space-y-4">
        {/* Impact Summary */}
        <div className="bg-gradient-success/10 rounded-lg p-4 border border-success/20">
          <div className="grid grid-cols-2 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-success">
                {completedActions.length}
              </div>
              <div className="text-xs text-muted-foreground">
                Actions Completed
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-success">
                {totalImpact}
              </div>
              <div className="text-xs text-muted-foreground">
                kg CO₂ Saved
              </div>
            </div>
          </div>
        </div>

        {/* Completed Actions List */}
        {completedActions.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-semibold">Your Completed Actions:</h4>
            <div className="space-y-1">
              {completedActions.map((action) => (
                <div key={action.id} className="flex items-center gap-2 text-sm">
                  <Check className="w-3 h-3 text-success flex-shrink-0" />
                  <span className="text-muted-foreground">{action.title}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Share Options */}
        <div className="space-y-2">
          {completedActions.length > 0 ? (
            <>
              <Dialog>
                <DialogTrigger asChild>
                  <Button
                    onClick={generateShareCard}
                    className="w-full gap-2 bg-gradient-accent"
                    disabled={isGenerating}
                  >
                    {isGenerating ? (
                      <>
                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        Creating Share Card...
                      </>
                    ) : (
                      <>
                        <Share2 className="w-4 h-4" />
                        Create Share Card (0.5 credits)
                      </>
                    )}
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Share Your Climate Impact</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    {/* Mock Share Card Preview */}
                    <div className="bg-gradient-card border border-border rounded-lg p-4 text-center">
                      <div className="w-12 h-12 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-3">
                        <span className="text-lg">🌱</span>
                      </div>
                      <h3 className="font-bold text-primary mb-2">
                        {profile?.name || 'Climate Champion'}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-3">
                        Completed {completedActions.length} climate actions
                      </p>
                      <Badge className="bg-success text-success-foreground">
                        {totalImpact}kg CO₂ Saved
                      </Badge>
                    </div>
                    
                    <div className="grid gap-2">
                      <Button onClick={handleWhatsAppShare} className="gap-2">
                        <MessageCircle className="w-4 h-4" />
                        Share on WhatsApp
                      </Button>
                      <Button variant="outline" onClick={handleCopyLink} className="gap-2">
                        {copied ? (
                          <>
                            <Check className="w-4 h-4" />
                            Copied!
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4" />
                            Copy Link
                          </>
                        )}
                      </Button>
                      <Button variant="outline" onClick={handleDownload} className="gap-2">
                        <Download className="w-4 h-4" />
                        Download Image
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </>
          ) : (
            <div className="text-center py-4">
              <p className="text-sm text-muted-foreground mb-2">
                Complete some actions to unlock sharing!
              </p>
              <Badge variant="outline">
                {actions.length} actions available
              </Badge>
            </div>
          )}
        </div>
    </div>
  );
};