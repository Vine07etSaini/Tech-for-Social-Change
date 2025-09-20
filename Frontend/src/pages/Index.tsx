import { useEffect } from 'react';
import { Sparkles, Leaf, Heart, Users } from 'lucide-react';
import { TopNav } from '@/components/TopNav';
import { OnboardingModal } from '@/components/OnboardingModal';
import { ToastContainer } from '@/components/Toast';
import IntakeCard from '@/components/IntakeCard';
import { ActionPlanCard } from '@/components/ActionPlanCard';
import { StoryPanel } from '@/components/StoryPanel';
import { LocalSnapshot } from '@/components/LocalSnapshot';
import { ShareCardGenerator } from '@/components/ShareCardGenerator';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, MessageSquare, Trash2 } from 'lucide-react';
import { useSarthiStore } from '@/store/useSarthiStore';

const Index = () => {
  const { 
    profile, 
    actions, 
    story,
    status, 
    onboardingOpen, 
    setOnboardingOpen,
    isAuthenticated,
    loadProfile 
  } = useSarthiStore();

  // Load profile on app start and show onboarding if needed
  useEffect(() => {
    const hasToken = sessionStorage.getItem('access_token');
    if (hasToken) {
      loadProfile().then(() => {
        // Close onboarding if profile is loaded successfully
        if (profile?.name) {
          setOnboardingOpen(false);
        }
      });
      useSarthiStore.getState().loadChats();
    } else if (!profile?.name && !onboardingOpen) {
      setOnboardingOpen(true);
    }
  }, [profile?.name, onboardingOpen, setOnboardingOpen, loadProfile]);

  // Close onboarding when access token exists
  useEffect(() => {
    const hasToken = sessionStorage.getItem('access_token');
    if (hasToken) {
      setOnboardingOpen(false);
    }
  }, [setOnboardingOpen]);

  // Monitor for token changes
  useEffect(() => {
    const checkToken = () => {
      const hasToken = sessionStorage.getItem('access_token');
      if (hasToken) {
        setOnboardingOpen(false);
      }
    };
    
    const interval = setInterval(checkToken, 100);
    return () => clearInterval(interval);
  }, [setOnboardingOpen]);

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <OnboardingModal />
      <ToastContainer />
      
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-primary text-primary-foreground">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/90 to-primary-glow/80" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center space-y-6">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center animate-float">
                <Leaf className="w-8 h-8" />
              </div>
              <div className="text-left">
                <h1 className="text-3xl lg:text-6xl font-bold leading-tight">
                  Sarthi
                </h1>
                <p className="text-lg opacity-90">Your Climate Action Coach</p>
              </div>
            </div>
            
            <p className="text-xl lg:text-2xl max-w-3xl mx-auto leading-relaxed opacity-95 sm: text-[14px] ">
              Get personalized climate actions based on your location's real environmental data. 
              Join thousands of young Indians taking meaningful climate action.
            </p>
            
            <div className="flex flex-wrap items-center justify-center gap-6 mt-8">
              <div className="flex items-center gap-2 text-sm">
                <Heart className="w-4 h-4" />
                <span>Locally relevant</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Sparkles className="w-4 h-4" />
                <span>AI-powered</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Users className="w-4 h-4" />
                <span>Community-driven</span>
              </div>
            </div>
            
            {!profile?.name && (
              <Button
                onClick={() => setOnboardingOpen(true)}
                size="lg"
                className="bg-white text-primary hover:bg-white/90 shadow-accent"
              >
                Get Started
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="space-y-6">
          {/* Chat History */}
          <Card>
            <CardHeader className="pb-3 sm:pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Lessons History</CardTitle>
                <Button onClick={() => useSarthiStore.getState().createNewChat()} size="sm" variant="outline" className='sm: text-[12px]'>
                  <Plus className="h-4 w-4 mr-1" />
                  New Lesson
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 max-h-32 overflow-y-auto">
              {useSarthiStore.getState().chatSessions.map((chat) => (
                <div
                  key={chat.id}
                  className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                    useSarthiStore.getState().currentChatId === chat.id ? 'bg-primary/10 border border-primary/20' : 'hover:bg-muted'
                  }`}
                  onClick={() => useSarthiStore.getState().switchToChat(chat.id)}
                >
                  <div className="flex items-center gap-2 flex-1">
                    <MessageSquare className="h-4 w-4" />
                    <span className="text-sm truncate">
                      {chat.messages.length > 0 ? chat.messages[0].content.substring(0, 30) + '...' : chat.title}
                    </span>
                  </div>
                  {useSarthiStore.getState().chatSessions.length > 1 && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        useSarthiStore.getState().deleteChat(chat.id);
                      }}
                      className="h-6 w-6 p-0 opacity-60 hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
          
          {/* Chat and Environment Layout */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Chat Component */}
            <div className="lg:col-span-2">
              <IntakeCard />
            </div>
            
            {/* Right Sidebar */}
            <div className="lg:col-span-1 space-y-6">
              <LocalSnapshot />
            </div>
          </div>
          
          {/* Story Panel - Full Width on desktop, above environment on mobile */}
          {story && (
            <div className="w-full lg:order-last order-first">
              <StoryPanel />
            </div>
          )}
          


        </div>

        {/* {status === 'error' && (
          <Card className="action-card border-destructive/50">
            <CardContent className="py-12 text-center">
              <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Sparkles className="w-8 h-8 text-destructive" />
              </div>
              <h3 className="text-lg font-semibold text-destructive mb-2">
                Generation Failed
              </h3>
              <p className="text-muted-foreground mb-4">
                We couldn't generate your climate plan. Please try again.
              </p>
              <Button onClick={() => window.location.reload()}>
                Try Again
              </Button>
            </CardContent>
          </Card>
        )} */}
      </main>
    </div>
  );
};

export default Index;
