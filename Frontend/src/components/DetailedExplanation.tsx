import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BookOpen } from 'lucide-react';
import { useSarthiStore } from '@/store/useSarthiStore';

interface LocalExample {
  title: string;
  text: string;
}

interface DetailedExplanationProps {
  overview: string;
  localExamples: LocalExample[];
  onSeePlan?: () => void;
}

export const DetailedExplanation = ({ overview, localExamples, onSeePlan }: DetailedExplanationProps) => {
  const { actions, followActionPlan, currentChatId } = useSarthiStore();
  
  const handleFollowPlan = async () => {
    if (currentChatId) {
      try {
        await followActionPlan(currentChatId);
      } catch (error) {
        console.error('Failed to follow action plan:', error);
      }
    }
  };
  return (
    <Card className="mt-2 border-primary/20 w-[230px] sm:w-[400px] md:w-[500px] lg:w-full">
      <CardHeader className="pb-2 sm:pb-3 px-3 sm:px-6">
        <CardTitle className="flex items-center gap-2 text-xs sm:text-sm text-primary">
          <BookOpen className="w-3 h-3 sm:w-4 sm:h-4" />
          Detailed Explanation
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 sm:space-y-4 px-3 sm:px-6">
        <div>
          <h4 className="font-medium text-xs sm:text-sm mb-1 sm:mb-2">Overview</h4>
          <p className="text-xs sm:text-sm text-muted-foreground">{overview}</p>
        </div>
        
        {localExamples.length > 0 && (
          <div>
            <h4 className="font-medium text-xs sm:text-sm mb-1 sm:mb-2">Local Examples</h4>
            <div className="space-y-1 sm:space-y-2">
              {localExamples.map((example, index) => (
                <div key={index} className="bg-muted/50 rounded-lg p-2 sm:p-3">
                  <Badge variant="secondary" className="mb-1 sm:mb-2 text-xs">
                    {example.title}
                  </Badge>
                  <p className="text-xs text-muted-foreground">{example.text}</p>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {actions && actions.length > 0 && (
          <div className="mt-3 sm:mt-4 pt-3 sm:pt-4 border-t">
            <div className="flex flex-col sm:flex-row gap-2">
              <Button 
                onClick={onSeePlan}
                className="flex-1 text-xs sm:text-sm h-8 sm:h-10"
                variant="outline"
              >
                See Your Action Plan
              </Button>
              <Button 
                onClick={handleFollowPlan}
                className="flex-1 text-xs sm:text-sm h-8 sm:h-10"
              >
                Follow Action Plan
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};