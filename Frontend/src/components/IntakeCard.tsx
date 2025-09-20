import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, Send, User, Bot, Thermometer, Wind, Plus, MessageSquare, Trash2 } from 'lucide-react';
import { useSarthiStore } from '@/store/useSarthiStore';
import { DetailedExplanation } from './DetailedExplanation';
import { ActionPlanCard } from './ActionPlanCard';

const popularTopics = [
  { value: 'climate-basics', label: 'Climate Change Basics', icon: '🌍' },
  { value: 'local-impact', label: 'Local Climate Impact', icon: '📍' },
  { value: 'daily-actions', label: 'Daily Climate Actions', icon: '🎯' },
  { value: 'air-quality', label: 'Air Quality & Health', icon: '💨' },
  { value: 'renewable-energy', label: 'Renewable Energy', icon: '💡' },
];

const quickQuestions = [
  "Why is Delhi's air so polluted?",
  "How does climate change affect India?", 
  "What can I do about global warming?",
  "Why are summers getting hotter?",
  "What is renewable energy?",
];

const IntakeCard = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showPlanModal, setShowPlanModal] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  
  const { 
    profile, 
    sendChatMessage, 
    status, 
    dataSnapshot,
    chatSessions,
    currentChatId,
    createNewChat,
    switchToChat,
    getCurrentChat,
    deleteChat,
    actions
  } = useSarthiStore();
  
  const currentChat = getCurrentChat();

  const handleTopicSearch = async (topic: string) => {
    if (!currentChat) {
      createNewChat();
    }
    
    // Add user message immediately
    const userMessage = {
      id: `msg_${Date.now()}_user`,
      type: 'user' as const,
      content: topic,
      timestamp: new Date()
    };
    
    setSearchQuery('');
    if (currentChat) {
      const { chatSessions, currentChatId } = useSarthiStore.getState();
      useSarthiStore.setState({
        chatSessions: chatSessions.map(chat =>
          chat.id === currentChatId
            ? { ...chat, messages: [...chat.messages, userMessage], lastActive: new Date() }
            : chat
        )
      });
    }
    
    try {
      await sendChatMessage(topic, currentChat?.messages || []);
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };
  
  const handleNewChat = () => {
    createNewChat();
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      handleTopicSearch(searchQuery.trim());
    }
  };

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentChat?.messages]);



  return (
    <div className="space-y-4">
      {/* Main Chat Interface */}
      <Card className="h-[500px] sm:h-[600px] lg:h-[650px] flex flex-col">
        <CardHeader className="px-3 sm:px-6 py-3 sm:py-6">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <Bot className="lg:h-7 w-7 sm: h-5 w-5" />
            Climate Learning Assistant
            {currentChat && (
              <Badge variant="secondary" className="ml-auto text-xs">
                {currentChat.messages.length} messages
              </Badge>
            )}
          </CardTitle>
          {profile?.name && (
            <div className="text-xs sm:text-sm text-muted-foreground">
              {profile.name} • {profile.location}
            </div>
          )}
        </CardHeader>
        
        <CardContent className="flex-1 flex flex-col min-h-0 px-3 sm:px-6">
          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-2 sm:p-4 space-y-3 sm:space-y-4">
            {!profile?.name && (
              <div className="text-center text-muted-foreground py-6 sm:py-8">
                <Bot className="h-10 w-10 sm:h-12 sm:w-12 mx-auto mb-3 sm:mb-4 opacity-50" />
                <p className="text-xs sm:text-sm">Please complete your profile to start learning!</p>
              </div>
            )}
            
            {profile?.name && (!currentChat || currentChat.messages.length === 0) && (
              <div className="text-center text-muted-foreground py-6 sm:py-8">
                <Bot className="h-10 w-10 sm:h-12 sm:w-12 mx-auto mb-3 sm:mb-4 opacity-50" />
                <p className="text-xs sm:text-sm">Hello {profile.name}! Ask me anything about climate change!</p>
              </div>
            )}

            {currentChat?.messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-3 ${
                  message.type === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`flex gap-3 max-w-[85%] sm:max-w-[80%] ${
                    message.type === 'user' ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  <div
                    className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                      message.type === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    }`}
                  >
                    {message.type === 'user' ? (
                      <User className="h-4 w-4" />
                    ) : (
                      <Bot className="h-4 w-4" />
                    )}
                  </div>
                  <div
                    className={`rounded-lg p-3 ${
                      message.type === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    }`}
                  >
                    
                    {message.type ==="user" && <p className="text-xs sm:text-sm whitespace-pre-wrap">{message.content}</p>}

                    {/* Show detailed explanation if available */}
                    {message.type === 'agent' && message.detailedExplanation && (
                      <DetailedExplanation 
                        overview={message.detailedExplanation.overview}
                        localExamples={message.detailedExplanation.local_examples}
                        onSeePlan={() => setShowPlanModal(true)}
                      />
                    )}
                    
                    {/* Show environmental data if it's an agent message and data exists */}
                    {message.type === 'agent' && dataSnapshot && (
                      <div className="mt-3 pt-3 border-t border-border/20">
                        <div className="grid grid-cols-2 gap-3 text-xs">
                          {dataSnapshot.aqi && (
                            <div className="flex items-center gap-1">
                              <Wind className="h-3 w-3" />
                              <span>AQI: {dataSnapshot.aqi.value}</span>
                            </div>
                          )}
                          {dataSnapshot.temperature && (
                            <div className="flex items-center gap-1">
                              <Thermometer className="h-3 w-3" />
                              <span>{dataSnapshot.temperature.current}°C</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
            
            {status === 'generating' && (
              <div className="flex gap-3 justify-start">
                <div className="flex gap-3 max-w-[80%]">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="rounded-lg p-3 bg-muted">
                    <div className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span className="text-xs sm:text-sm">Thinking...</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={chatEndRef} />
          </div>

          {/* Input Area */}
          <div className="shrink-0 border-t p-3 sm:p-4 space-y-2 sm:space-y-3">
            {searchQuery && (
              <div className="flex gap-3 justify-end">
                <div className="flex gap-3 max-w-[80%] flex-row-reverse">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center bg-primary text-primary-foreground">
                    <User className="h-4 w-4" />
                  </div>
                  <div className="rounded-lg p-3 bg-primary text-primary-foreground">
                    <p className="text-xs sm:text-sm whitespace-pre-wrap">{searchQuery}</p>
                  </div>
                </div>
              </div>
            )}
            <form onSubmit={handleSearchSubmit}>
              <div className="flex gap-2">
                <Input
                  placeholder="Ask me anything about climate change..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  disabled={status === 'generating'}
                  className="flex-1 text-xs sm:text-sm h-8 sm:h-10"
                />
                <Button 
                  type="submit" 
                  disabled={!searchQuery.trim() || status === 'generating'}
                  size="icon"
                  className="h-8 w-8 sm:h-10 sm:w-10"
                >
                  <Send className="h-3 w-3 sm:h-4 sm:w-4" />
                </Button>
              </div>
            </form>

            {/* Quick Suggestions - Show only for new chats */}
            {(!currentChat || currentChat.messages.length === 0) && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Popular Topics:</p>
                  <div className="flex flex-wrap gap-1">
                    {popularTopics.map((topic) => (
                      <button
                        key={topic.value}
                        onClick={() => handleTopicSearch(topic.label)}
                        disabled={status === 'generating'}
                        className="text-xs px-2 py-1 bg-primary/10 hover:bg-primary/20 rounded-md transition-colors flex items-center gap-1"
                      >
                        <span>{topic.icon}</span>
                        {topic.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Try asking:</p>
                  <div className="flex flex-wrap gap-1">
                    {quickQuestions.slice(0, 3).map((question) => (
                      <button
                        key={question}
                        onClick={() => handleTopicSearch(question)}
                        disabled={status === 'generating'}
                        className="text-xs px-2 py-1 bg-muted hover:bg-muted/80 rounded-md transition-colors"
                      >
                        {question}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      
      {/* Plan Modal */}
      <Dialog open={showPlanModal} onOpenChange={setShowPlanModal}>
        <DialogContent className="max-w-[95vw] sm:max-w-4xl max-h-[90vh] sm:max-h-[80vh] overflow-y-auto p-3 sm:p-6">
          <DialogHeader className="pb-3 sm:pb-6">
            <DialogTitle className="text-sm sm:text-lg">Your Climate Action Plan</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 sm:space-y-4">
            {actions && actions.map((action, index) => (
              <ActionPlanCard key={action.id} action={action} index={index} />
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default IntakeCard;