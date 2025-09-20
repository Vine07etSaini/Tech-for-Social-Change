import { useState } from 'react';
import { Check, Clock, Users, ExternalLink, Info, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { ActionItem, useSarthiStore } from '@/store/useSarthiStore';

interface ActionPlanCardProps {
  action: ActionItem;
  index: number;
}

const typeIcons = {
  immediate: Clock,
  weekly: Calendar,
  community: Users,
} as const;

const typeLabels = {
  immediate: 'Do Today',
  weekly: 'This Week',
  community: 'Get Others Involved',
};

// Import Calendar from lucide-react to fix the undefined Calendar issue
import { Calendar } from 'lucide-react';

export const ActionPlanCard = ({ action, index }: ActionPlanCardProps) => {
  const { markActionDone, updateActionStatus, currentChatId } = useSarthiStore();
  const [isCompleting, setIsCompleting] = useState(false);
  
  const Icon = typeIcons[action.type];
  
  const handleComplete = async () => {
    setIsCompleting(true);
    try {
      // Simulate completion animation
      await new Promise(resolve => setTimeout(resolve, 500));
      
      if (currentChatId) {
        // Update in backend if we have a chat context
        await updateActionStatus(currentChatId, action.id, true);
      } else {
        // Fallback to local marking for dashboard view
        markActionDone(action.id);
      }
      
      // Show success toast
      if (typeof window !== 'undefined' && window.dispatchEvent) {
        window.dispatchEvent(new CustomEvent('showToast', {
          detail: { message: 'Action completed! Great work!', type: 'success' }
        }));
      }
    } catch (error) {
      console.error('Failed to mark action complete:', error);
    } finally {
      setIsCompleting(false);
    }
  };

  const getImpactColor = (impact: ActionItem['estimatedImpact']) => {
    if (!impact.value) return 'text-muted-foreground';
    return impact.value > 0 ? 'text-success' : 'text-muted-foreground';
  };

  const getBadgeVariant = (type: ActionItem['type']) => {
    switch (type) {
      case 'immediate': return 'badge-immediate';
      case 'weekly': return 'badge-weekly';
      case 'community': return 'badge-community';
      default: return 'default';
    }
  };

  return (
    <TooltipProvider>
      <Card className={`action-card ${action.completed ? 'completed animate-success-pulse' : ''}`}>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <Badge className={getBadgeVariant(action.type)}>
                  <Icon className="w-3 h-3 mr-1" />
                  {typeLabels[action.type]}
                </Badge>
                {action.completed && (
                  <Badge variant="outline" className="border-success text-success">
                    <Check className="w-3 h-3 mr-1" />
                    Completed
                  </Badge>
                )}
              </div>
              <h3 className="font-semibold text-foreground leading-tight">
                {action.title}
              </h3>
            </div>
            <div className="text-right">
              <div className="text-lg font-bold text-primary">
                #{index + 1}
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Description */}
          <p className="text-sm text-muted-foreground leading-relaxed">
            {action.description}
          </p>

          {/* Impact & Tip */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Estimated Impact:
              </span>
              <span className={`text-sm font-semibold ${getImpactColor(action.estimatedImpact)}`}>
                {action.estimatedImpact.value
                  ? `${action.estimatedImpact.value} ${action.estimatedImpact.unit}`
                  : 'Community benefit'}
              </span>
            </div>
            
            {action.tip && (
              <div className="bg-accent/5 border border-accent/20 rounded-md p-3">
                <div className="flex items-start gap-2">
                  <Info className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-accent-foreground">
                    <span className="font-medium">Tip:</span> {action.tip}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Citations */}
          {action.citationKeys.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Sources:</span>
              {action.citationKeys.map((key, idx) => (
                <Tooltip key={key}>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-6 px-2 text-xs">
                      <ExternalLink className="w-3 h-3 mr-1" />
                      {key.replace('_', ' ')}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>View source data for {key}</p>
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2 pt-2">
            {!action.completed ? (
              <>
                <Button
                  onClick={handleComplete}
                  disabled={isCompleting}
                  className="flex-1 bg-gradient-success"
                >
                  {isCompleting ? (
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Check className="w-4 h-4 mr-2" />
                      Mark Done
                    </>
                  )}
                </Button>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="outline" size="icon">
                      <Share2 className="w-4 h-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Share this action</p>
                  </TooltipContent>
                </Tooltip>
              </>
            ) : (
              <div className="flex-1 text-center py-2">
                <span className="text-sm font-medium text-success">
                  ✨ Great job! You're making a difference
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </TooltipProvider>
  );
};