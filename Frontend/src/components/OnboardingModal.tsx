import { useState, useEffect } from 'react';
import { ArrowRight, MapPin, User, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useSarthiStore } from '@/store/useSarthiStore';
import { LoginModal } from './LoginModal';

const steps = [
  { id: 'name', title: 'Welcome to Sarthi!', subtitle: 'What should I call you?' },
  { id : 'email' , title: 'What is your email?', subtitle: 'We\'ll keep you updated'  },
  { id: 'age', title: 'Tell us about yourself', subtitle: 'We\'ll personalize your experience' },
  { id : 'gender', title: 'What is your gender?', subtitle: 'This helps us personalize your experience'  },
  { id: 'location', title: 'Where are you based?', subtitle: 'This helps us provide local climate data' },
  { id: 'lifestyle', title: 'Your lifestyle', subtitle: 'Help us understand your daily routine' },
];

const cities = [
  'Delhi', 'Mumbai', 'Bangalore', 'Chennai', 'Kolkata', 'Hyderabad',
  'Pune', 'Ahmedabad', 'Jaipur', 'Lucknow', 'Kanpur', 'Nagpur'
];

const lifestyles = [
  { value: 'student', label: 'Student', desc: 'School/college student' },
  { value: 'working', label: 'Working Professional', desc: 'Office or remote work' },
  { value: 'homemaker', label: 'Homemaker', desc: 'Managing household' },
  { value: 'entrepreneur', label: 'Entrepreneur', desc: 'Running own business' },
];

export const OnboardingModal = () => {
  const { onboardingOpen, setOnboardingOpen, profile, setProfile, createProfile, logout } = useSarthiStore();
  const [currentStep, setCurrentStep] = useState(0);
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  // Close both modals when access token is detected
  useEffect(() => {
    const checkToken = () => {
      const hasToken = sessionStorage.getItem('access_token');
      if (hasToken) {
        setLoginModalOpen(false);
        setOnboardingOpen(false);
      }
    };
    
    const interval = setInterval(checkToken, 100);
    return () => clearInterval(interval);
  }, [setOnboardingOpen]);
  const [formData, setFormData] = useState({
    name: profile?.name || '',
    email: profile?.email || '',
    gender: profile?.gender || '',
    location: profile?.location || '',
    ageGroup: (profile?.ageGroup || '') as 'child' | 'teen' | 'adult' | '',
    lifestyle: profile?.lifestyle || '',
    lifestyleSummary: profile?.lifestyeSummary || '',
  });

  // Update form data when profile changes
  useEffect(() => {
    if (profile) {
      setFormData({
        name: profile.name || '',
        email: profile.email || '',
        gender: profile.gender || '',
        location: profile.location || '',
        ageGroup: (profile.ageGroup || '') as 'child' | 'teen' | 'adult' | '',
        lifestyle: profile.lifestyle || '',
        lifestyleSummary: profile.lifestyeSummary || '',
      });
    } else {
      setFormData({
        name: '',
        email: '',
        gender: '',
        location: '',
        ageGroup: '',
        lifestyle: '',
        lifestyleSummary: '',
      });
    }
  }, [profile]);
  

  const handleNext = async () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      // Complete onboarding
      if (formData.ageGroup) {
        try {
          await createProfile({
            ...formData,
            ageGroup: formData.ageGroup as 'child' | 'teen' | 'adult'
          });
          setOnboardingOpen(false);
        } catch (error) {
          console.error('Profile creation failed:', error);
        }
      }
    }
  };

  const handleLogin = async (email: string) => {
    try {
      await useSarthiStore.getState().login(email);
      setLoginModalOpen(false);
      setOnboardingOpen(false);
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const isStepValid = () => {
    switch (currentStep) {
      case 0: return formData.name.trim().length > 0;
      case 1: return formData.email.trim().length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email);
      case 2: return formData.ageGroup.length > 0;
      case 3: return formData.gender.trim().length > 0;
      case 4: return formData.location.trim().length > 0;
      case 5: return formData.lifestyle.length > 0;
      default: return false;
    }
  };

  const step = steps[currentStep];

  return (
    <Dialog open={onboardingOpen} onOpenChange={setOnboardingOpen}>
      <DialogContent className="max-w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto p-4 sm:p-6 rounded-2xl">
        <DialogHeader className="pb-3 sm:pb-6">
          <DialogTitle className="text-base sm:text-lg font-semibold">{step.title}</DialogTitle>
          <p className="text-xs sm:text-sm text-muted-foreground">{step.subtitle}</p>
        </DialogHeader>

        <div className="space-y-4 sm:space-y-6">
          {/* Progress */}
          <div className="flex gap-2">
            {steps.map((_, index) => (
              <div
                key={index}
                className={`h-2 flex-1 rounded-full transition-colors ${
                  index <= currentStep ? 'bg-gradient-primary' : 'bg-muted'
                }`}
              />
            ))}
          </div>

          {/* Step Content */}
          <div className="space-y-4">
            {currentStep === 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-primary">
                  <User className="w-5 h-5" />
                  <Label htmlFor="name">Your Name</Label>
                </div>
                <Input
                  id="name"
                  placeholder="e.g., Arjun, Priya, or whatever you prefer"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="text-base"
                  autoFocus
                />
              </div>
            )}

            {currentStep === 1 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-primary">
                  <User className="w-5 h-5" />
                  <Label htmlFor="email">Your Email</Label>
                </div>
                <Input
                  id="email"
                  type="email"
                  placeholder="your.email@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="text-base"
                />
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-primary">
                  <Heart className="w-5 h-5" />
                  <Label>Age Group</Label>
                </div>
                <div className="grid gap-2">
                  {[
                    { value: 'child', label: 'Child (8-12)', desc: 'Simple actions, fun stories' },
                    { value: 'teen', label: 'Teen (13-19)', desc: 'School projects, peer activities' },
                    { value: 'adult', label: 'Young Adult (20+)', desc: 'Professional, community focus' },
                  ].map((option) => (
                    <button
                      key={option.value}
                      onClick={() => setFormData({ ...formData, ageGroup: option.value as 'child' | 'teen' | 'adult' })}
                      className={`p-3 text-left border rounded-lg transition-colors ${
                        formData.ageGroup === option.value
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:bg-muted/50'
                      }`}
                    >
                      <div className="font-medium">{option.label}</div>
                      <div className="text-sm text-muted-foreground">{option.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {currentStep === 3 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-primary">
                  <User className="w-5 h-5" />
                  <Label>Your Gender</Label>
                </div>
                <div className="grid gap-2">
                  {[
                    { value: 'male', label: 'Male' },
                    { value: 'female', label: 'Female' },
                    { value: 'other', label: 'Other' },
                    { value: 'prefer-not-to-say', label: 'Prefer not to say' },
                  ].map((option) => (
                    <button
                      key={option.value}
                      onClick={() => setFormData({ ...formData, gender: option.value })}
                      className={`p-3 text-left border rounded-lg transition-colors ${
                        formData.gender === option.value
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:bg-muted/50'
                      }`}
                    >
                      <div className="font-medium">{option.label}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {currentStep === 4 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-primary">
                  <MapPin className="w-5 h-5" />
                  <Label htmlFor="location">Your City</Label>
                </div>
                <Select
                  value={formData.location}
                  onValueChange={(value) => setFormData({ ...formData, location: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select your city" />
                  </SelectTrigger>
                  <SelectContent>
                    {cities.map((city) => (
                      <SelectItem key={city} value={city}>
                        {city}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {currentStep === 5 && (
              <div className="space-y-4">
                <Label>Your Lifestyle</Label>
                <div className="grid gap-2">
                  {lifestyles.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => setFormData({ ...formData, lifestyle: option.value })}
                      className={`p-3 text-left border rounded-lg transition-colors ${
                        formData.lifestyle === option.value
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:bg-muted/50'
                      }`}
                    >
                      <div className="font-medium">{option.label}</div>
                      <div className="text-sm text-muted-foreground">{option.desc}</div>
                    </button>
                  ))}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lifestyleSummary">Tell us more about your daily routine</Label>
                  <Input
                    id="lifestyleSummary"
                    placeholder="e.g., I work from home, exercise in the evening, cook most meals..."
                    value={formData.lifestyleSummary}
                    onChange={(e) => setFormData({ ...formData, lifestyleSummary: e.target.value })}
                    className="text-base"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Navigation */}
          <div className="flex gap-3">
            {currentStep > 0 && (
              <Button variant="outline" onClick={handleBack} className="flex-1">
                Back
              </Button>
            )}
            <Button
              onClick={handleNext}
              disabled={!isStepValid()}
              className="flex-1 gap-2 h-10 sm:h-11 text-sm sm:text-base"
            >
              {currentStep === steps.length - 1 ? 'Get Started' : 'Next'}
              <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4" />
            </Button>
          </div>

          {/* Login/Logout Option - Only on first step */}
          {currentStep === 0 && (
            <div className="text-center pt-4 border-t">
              {!sessionStorage.getItem('access_token') ? (
                <>
                  <p className="text-sm text-muted-foreground mb-2">Already have an account?</p>
                  <Button variant="ghost" onClick={() => setLoginModalOpen(true)} className="text-primary">
                    Login instead
                  </Button>
                </>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground mb-2">Want to use a different account?</p>
                  <Button variant="ghost" onClick={() => { logout(); setOnboardingOpen(false); }} className="text-destructive">
                    Logout
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
      </DialogContent>
      
      <LoginModal 
        open={loginModalOpen} 
        onOpenChange={setLoginModalOpen} 
        onLogin={handleLogin} 
      />
    </Dialog>
  );
};