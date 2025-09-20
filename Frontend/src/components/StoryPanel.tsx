import { useState } from 'react';
import { Play, Pause, BookOpen, Heart, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useSarthiStore } from '@/store/useSarthiStore';

const storyCategories = [
  { 
    value: 'child', 
    label: 'Child', 
    icon: Heart, 
    description: 'Simple & inspiring',
    color: 'text-pink-600' 
  },
  { 
    value: 'teen', 
    label: 'Teen', 
    icon: Star, 
    description: 'Relatable & actionable',
    color: 'text-blue-600' 
  },
  { 
    value: 'adult', 
    label: 'Adult', 
    icon: BookOpen, 
    description: 'Professional & practical',
    color: 'text-green-600' 
  },
];

export const StoryPanel = () => {
  const { story, currentStoryTab, setCurrentStoryTab } = useSarthiStore();
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentlyPlaying, setCurrentlyPlaying] = useState<string | null>(null);

  if (!story) {
    return (
      <Card className="action-card">
        <CardContent className="flex items-center justify-center py-8 sm:py-12 px-3 sm:px-6">
          <div className="text-center">
            <BookOpen className="w-8 h-8 sm:w-12 sm:h-12 text-muted-foreground mx-auto mb-3 sm:mb-4" />
            <p className="text-xs sm:text-sm text-muted-foreground">
              Generate your climate plan to see inspiring stories!
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const handlePlayStory = (storyType: string) => {
    if (currentlyPlaying === storyType && isPlaying) {
      setIsPlaying(false);
      setCurrentlyPlaying(null);
      // Stop TTS
    } else {
      setIsPlaying(true);
      setCurrentlyPlaying(storyType);
      // Start TTS with story[storyType as keyof typeof story]
      
      // Simulate TTS completion after 3 seconds
      setTimeout(() => {
        setIsPlaying(false);
        setCurrentlyPlaying(null);
      }, 3000);
    }
  };

  const currentStory = story[currentStoryTab];
  const isCurrentlyPlaying = currentlyPlaying === currentStoryTab && isPlaying;

  return (
    <Card className="action-card">
      <CardHeader className="px-3 sm:px-6">
        <CardTitle className="flex items-center gap-2 text-primary text-base sm:text-lg">
          <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
          Inspiring Stories
        </CardTitle>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Real examples of climate action from people like you
        </p>
      </CardHeader>

      <CardContent className="px-3 sm:px-6">
        <Tabs value={currentStoryTab} onValueChange={setCurrentStoryTab as any} className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-4 h-8 sm:h-10">
            {storyCategories.map((category) => {
              const Icon = category.icon;
              return (
                <TabsTrigger
                  key={category.value}
                  value={category.value}
                  className="flex items-center gap-1 sm:gap-1.5 text-xs px-1 sm:px-3"
                >
                  <Icon className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${category.color}`} />
                  <span>{category.label}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>

          {storyCategories.map((category) => (
            <TabsContent key={category.value} value={category.value} className="space-y-4">
              {/* Story Content */}
              <div className="bg-gradient-card rounded-lg p-3 sm:p-4 border border-border/50">
                <div className="flex items-start gap-3 mb-3">
                  <div className={`w-8 h-8 rounded-full bg-gradient-primary flex items-center justify-center flex-shrink-0`}>
                    <category.icon className="w-4 h-4 text-primary-foreground" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-xs">
                        {category.label} Story
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {category.description}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-xs sm:text-sm leading-relaxed text-foreground mb-4">
                  {currentStory}
                </p>

                {/* Story Illustration Placeholder */}
                <div className="w-full h-24 sm:h-32 bg-gradient-accent/10 rounded-lg flex items-center justify-center mb-4 border-2 border-dashed border-accent/30">
                  <div className="text-center">
                    <div className="w-10 h-10 bg-accent/20 rounded-full flex items-center justify-center mx-auto mb-2">
                      <category.icon className="w-5 h-5 text-accent" />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Illustration: {story.illustrationPrompt.slice(0, 30)}
                    </p>
                  </div>
                </div>

                {/* Play Button */}
                <Button
                  onClick={() => handlePlayStory(category.value)}
                  variant={isCurrentlyPlaying ? "default" : "outline"}
                  className="w-full gap-2 h-8 sm:h-10 text-xs sm:text-sm"
                  disabled={isPlaying && !isCurrentlyPlaying}
                >
                  {isCurrentlyPlaying ? (
                    <>
                      <Pause className="w-3 h-3 sm:w-4 sm:h-4" />
                      Stop Story
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3 sm:w-4 sm:h-4" />
                      Listen to Story
                    </>
                  )}
                </Button>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
};