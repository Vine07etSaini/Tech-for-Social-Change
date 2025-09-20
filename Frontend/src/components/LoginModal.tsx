import { useState } from 'react';
import { Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface LoginModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLogin: (email: string) => void;
}

export const LoginModal = ({ open, onOpenChange, onLogin }: LoginModalProps) => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    if (email.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setIsLoading(true);
      try {
        await onLogin(email);
        setEmail('');
        onOpenChange(false);
      } catch (error) {
        console.error('Login failed:', error);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const isValid = email.trim().length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto p-4 sm:p-6 rounded-2xl">
        <DialogHeader className="pb-3 sm:pb-6">
          <DialogTitle className="text-base sm:text-lg font-semibold">Welcome Back!</DialogTitle>
          <p className="text-xs sm:text-sm text-muted-foreground">Enter your email to continue</p>
        </DialogHeader>

        <div className="space-y-3 sm:space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-primary">
              <Mail className="w-5 h-5" />
              <Label htmlFor="loginEmail">Your Email</Label>
            </div>
            <Input
              id="loginEmail"
              type="email"
              placeholder="your.email@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="text-sm sm:text-base h-10 sm:h-11"
              autoFocus
            />
          </div>

          <Button onClick={handleLogin} disabled={!isValid || isLoading} className="w-full h-10 sm:h-11 text-sm sm:text-base">
            {isLoading ? 'Logging in...' : 'Continue'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};