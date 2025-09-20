import { TopNav } from '@/components/TopNav';
import { Dashboard as DashboardComponent } from '@/components/Dashboard';
import { OnboardingModal } from '@/components/OnboardingModal';
import { ToastContainer } from '@/components/Toast';

export const DashboardPage = () => {
  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <OnboardingModal />
      <ToastContainer />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <DashboardComponent />
      </main>
    </div>
  );
};