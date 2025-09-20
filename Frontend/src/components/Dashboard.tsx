import { useState, useEffect } from 'react';
import { TrendingUp, Calendar, Users, Clock, Filter } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ActionPlanCard } from '@/components/ActionPlanCard';
import { useSarthiStore } from '@/store/useSarthiStore';
import { ActionItem } from '@/store/useSarthiStore';

type FilterType = 'all' | 'immediate' | 'weekly' | 'community' | 'completed' | 'pending';

export const Dashboard = () => {
  const { getAllFollowedPlans } = useSarthiStore();
  const [filter, setFilter] = useState<FilterType>('all');
  const [allActions, setAllActions] = useState<ActionItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFollowedPlans();
  }, []);

  const loadFollowedPlans = async () => {
    setLoading(true);
    try {
      const plans = await getAllFollowedPlans();
      console.log('Dashboard - Loaded plans:', plans);
      
      // Collect all actions from all followed plans
      const actions: ActionItem[] = [];
      plans.forEach(plan => {
        if (plan.actions) {
          actions.push(...plan.actions);
        }
      });
      setAllActions(actions);
    } catch (error) {
      console.error('Failed to load followed plans:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredActions = allActions.filter(action => {
    switch (filter) {
      case 'immediate':
      case 'weekly':
      case 'community':
        return action.type === filter;
      case 'completed':
        return action.completed;
      case 'pending':
        return !action.completed;
      default:
        return true;
    }
  });

  const completedCount = allActions.filter(action => action.completed).length;
  const pendingCount = allActions.length - completedCount;
  const immediateCount = allActions.filter(action => action.type === 'immediate').length;
  const weeklyCount = allActions.filter(action => action.type === 'weekly').length;
  const communityCount = allActions.filter(action => action.type === 'community').length;

  const filterButtons: { type: FilterType; label: string; icon: React.ComponentType<any>; count?: number }[] = [
    { type: 'all', label: 'All Actions', icon: Filter, count: allActions.length },
    { type: 'pending', label: 'Pending', icon: Clock, count: pendingCount },
    { type: 'completed', label: 'Completed', icon: TrendingUp, count: completedCount },
    { type: 'immediate', label: 'Do Today', icon: Clock, count: immediateCount },
    { type: 'weekly', label: 'This Week', icon: Calendar, count: weeklyCount },
    { type: 'community', label: 'Community', icon: Users, count: communityCount },
  ];

  return (
    <div className="space-y-6">
      {/* Dashboard Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground mb-2">My Action Plans</h1>
        <p className="text-muted-foreground">
          Track and manage your climate actions across all conversations
        </p>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Actions</p>
                <p className="text-2xl font-bold text-foreground">{allActions.length}</p>
              </div>
              <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Completed</p>
                <p className="text-2xl font-bold text-success">{completedCount}</p>
              </div>
              <div className="w-8 h-8 bg-success/10 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-success" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold text-orange-500">{pendingCount}</p>
              </div>
              <div className="w-8 h-8 bg-orange-500/10 rounded-lg flex items-center justify-center">
                <Clock className="w-4 h-4 text-orange-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Completion Rate</p>
                <p className="text-2xl font-bold text-primary">
                  {allActions.length > 0 ? Math.round((completedCount / allActions.length) * 100) : 0}%
                </p>
              </div>
              <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Buttons */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filter Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {filterButtons.map(({ type, label, icon: Icon, count }) => (
              <Button
                key={type}
                variant={filter === type ? "default" : "outline"}
                size="sm"
                onClick={() => setFilter(type)}
                className="flex items-center gap-2"
              >
                <Icon className="w-4 h-4" />
                {label}
                {count !== undefined && (
                  <Badge variant="secondary" className="ml-1">
                    {count}
                  </Badge>
                )}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Actions Grid */}
      {loading ? (
        <Card>
          <CardContent className="py-12 text-center">
            <div className="text-muted-foreground">Loading your action plans...</div>
          </CardContent>
        </Card>
      ) : filteredActions.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredActions.map((action, index) => (
            <ActionPlanCard
              key={action.id}
              action={action}
              index={index}
            />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mx-auto mb-4">
              <TrendingUp className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">
              No actions found
            </h3>
            <p className="text-muted-foreground mb-4">
              {filter === 'all' 
                ? "Start a conversation to get personalized climate actions."
                : `No ${filter} actions found. Try a different filter.`
              }
            </p>
            {filter !== 'all' && (
              <Button variant="outline" onClick={() => setFilter('all')}>
                Show All Actions
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};