import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import axios from 'axios';

const API_BASE_URL =  'http://127.0.0.1:8000/api';
// const API_BASE_URL =  'https://hr1jhbpr-8000.inc1.devtunnels.ms/api';

export type ActionItem = {
  id: string;
  title: string;
  type: 'immediate' | 'weekly' | 'community';
  description: string;
  estimatedImpact: { value: number | null; unit: string | 'unknown' };
  tip: string;
  citationKeys: string[];
  completed: boolean;
  proofUrl?: string;
};

export type StorySet = {
  child: string;
  teen: string;
  adult: string;
  illustrationPrompt: string;
};

export type ChatSession = {
  id: string;
  title: string;
  messages: Array<{
    id: string;
    type: 'user' | 'agent';
    content: string;
    timestamp: Date;
    detailedExplanation?: {
      overview: string;
      local_examples: Array<{
        title: string;
        text: string;
      }>;
    };
  }>;
  createdAt: Date;
  lastActive: Date;
  actions?: ActionItem[];
  story?: StorySet;
  dataSnapshot?: DataSnapshot;
};

export type Profile = {
  name?: string;
  email?: string;
  gender?:string;
  location?: string;
  ageGroup?: 'child' | 'teen' | 'adult';
  lifestyle?: string;
  lifestyeSummary?:string
};

export type DataSnapshot = {
  aqi?: { value: number; category: string; source: string; timestamp: string };
  rainfall?: { last7Days: number; unit: string; source: string };
  elevation?: { value: number; unit: string };
  floodRisk?: { level: 'low' | 'medium' | 'high'; source: string };
  temperature?: { current: number; unit: string };
  location?: { city: string; state: string; country: string };
};

interface SarthiState {
  // Core State
  profile: Profile | null;
  planId: string | null;
  actions: ActionItem[];
  story: StorySet | null;
  dataSnapshot: DataSnapshot | null;
  status: 'idle' | 'generating' | 'ready' | 'error';
  errorMsg: string | null;
  
  // Chat State
  chatSessions: ChatSession[];
  currentChatId: string | null;
  
  // Auth State
  isAuthenticated: boolean;
  loginStatus: 'idle' | 'loading' | 'success' | 'error';
  loginError: string | null;
  
  // UI State
  currentStoryTab: 'child' | 'teen' | 'adult';
  shareModalOpen: boolean;
  onboardingOpen: boolean;
  
  // Actions
  setProfile: (profile: Partial<Profile>) => void;
  createProfile: (profileData: Profile) => Promise<void>;
  login: (email: string) => Promise<void>;
  logout: () => void;
  loadProfile: () => Promise<void>;
  sendChatMessage: (query: string, chatHistory: any[]) => Promise<string>;
  startGeneration: (context: { location: string; ageGroup: string; lifestyle?: string }) => Promise<string>;
  markActionDone: (actionId: string, proofUrl?: string) => void;
  loadPlan: (planId: string) => Promise<void>;
  setCurrentStoryTab: (tab: 'child' | 'teen' | 'adult') => void;
  setShareModalOpen: (open: boolean) => void;
  setOnboardingOpen: (open: boolean) => void;
  followPlan: () => void;
  followActionPlan: (chatId: string) => Promise<void>;
  getFollowedActions: (chatId: string) => Promise<ActionItem[]>;
  updateActionStatus: (chatId: string, actionId: string, completed: boolean) => Promise<void>;
  getAllFollowedPlans: () => Promise<any[]>;
  reset: () => void;
  
  // Chat Actions
  loadChats: () => Promise<void>;
  createNewChat: () => string;
  switchToChat: (chatId: string) => Promise<void>;
  getCurrentChat: () => ChatSession | null;
  deleteChat: (chatId: string) => Promise<void>;
}

// Mock API functions (replace with real API calls)
const mockGenerateActions = async (context: { location: string; ageGroup: string; lifestyle?: string }): Promise<{
  planId: string;
  actions: ActionItem[];
  story: StorySet;
  dataSnapshot: DataSnapshot;
}> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  const planId = `plan_${Date.now()}`;
  
  // Mock actions based on location (Delhi example)
  const actions: ActionItem[] = [
    {
      id: 'action_1',
      title: 'Use Public Transport for 3 Days',
      type: 'immediate',
      description: 'Take the Delhi Metro or bus instead of private vehicle for your daily commute',
      estimatedImpact: { value: 12, unit: 'kg CO2 saved' },
      tip: 'Download the Delhi Metro app for easy route planning',
      citationKeys: ['aqi', 'transport_data'],
      completed: false,
    },
    {
      id: 'action_2', 
      title: 'Start a Balcony Garden',
      type: 'weekly',
      description: 'Grow herbs like mint, coriander, and tulsi on your balcony or terrace',
      estimatedImpact: { value: 5, unit: 'kg CO2 absorbed/month' },
      tip: 'Start with easy herbs that grow well in Delhi weather',
      citationKeys: ['air_quality', 'urban_gardening'],
      completed: false,
    },
    {
      id: 'action_3',
      title: 'Organize a Community Clean-up',
      type: 'community',
      description: 'Rally your friends to clean a local park or street in your neighborhood',
      estimatedImpact: { value: null, unit: 'unknown' },
      tip: 'Share photos on social media to inspire others!',
      citationKeys: ['community_impact'],
      completed: false,
    },
  ];
  
  const story: StorySet = {
    child: "Maya found that her balcony tomatoes made the air smell fresher! She learned that plants are like tiny air cleaners for her home.",
    teen: "Rohan convinced his cricket team to cycle to practice instead of taking autos. They saved ₹500 and felt stronger too!",
    adult: "Priya's office started a carpool group after seeing her climate action plan. Now 15 colleagues commute together daily.",
    illustrationPrompt: "Young people in Delhi taking public transport, cycling, and gardening on rooftops"
  };
  
  const dataSnapshot: DataSnapshot = {
    aqi: { value: 187, category: 'Moderate', source: 'CPCB', timestamp: new Date().toISOString() },
    rainfall: { last7Days: 2.5, unit: 'mm', source: 'IMD' },
    elevation: { value: 216, unit: 'm' },
    floodRisk: { level: 'low', source: 'Delhi Flood Control' },
    temperature: { current: 28, unit: '°C' },
    location: { city: context.location, state: 'Delhi', country: 'India' }
  };
  
  return { planId, actions, story, dataSnapshot };
};

export const useSarthiStore = create<SarthiState>()(
  devtools(
    (set, get) => ({
      // Initial State
      profile: null,
      planId: null,
      actions: [],
      story: null,
      dataSnapshot: null,
      status: 'idle',
      errorMsg: null,
      isAuthenticated: typeof window !== 'undefined' ? !!sessionStorage.getItem('access_token') : false,
      loginStatus: 'idle',
      loginError: null,
      currentStoryTab: 'teen',
      shareModalOpen: false,
      onboardingOpen: typeof window !== 'undefined' ? !sessionStorage.getItem('access_token') : false,
      
      // Chat State
      chatSessions: [],
      currentChatId: null,
      
      // Actions
      setProfile: (profile) =>
        set((state) => ({
          profile: { ...state.profile, ...profile }
        }), false, 'setProfile'),
      
      createProfile: async (profileData) => {
        
        set({ loginStatus: 'loading', loginError: null }, false, 'createProfileStart');
        
        try {
          const response = await axios.post(`${API_BASE_URL}/profile/`, profileData, {
            headers: {
              'Content-Type': 'application/json'
            }
          });
   
          if (response.data.success) {
            sessionStorage.setItem('access_token', response.data.access_token);
          }
          
          set({
            profile: response.data.profile || profileData,
            isAuthenticated: true,
            loginStatus: 'success'
          }, false, 'createProfileSuccess');
        } catch (error) {
          set({
            loginStatus: 'error',
            loginError: error instanceof Error ? error.message : 'Profile creation failed'
          }, false, 'createProfileError');
          throw error;
        }
      },
      
      login: async (email) => {
        set({ loginStatus: 'loading', loginError: null }, false, 'loginStart');
        
        try {
          const loginResponse = await axios.post(`${API_BASE_URL}/login/`, { email });
          
          if (loginResponse.data.access_token) {
            sessionStorage.setItem('access_token', loginResponse.data.access_token);
            
            // Fetch profile with bearer token
            const profileResponse = await axios.get(`${API_BASE_URL}/profile`, {
              headers: {
                'Authorization': `Bearer ${loginResponse.data.access_token}`
              }
            });
            
            set({
              profile: profileResponse.data.profile,
              isAuthenticated: true,
              loginStatus: 'success',
              onboardingOpen: false
            }, false, 'loginSuccess');
            
            // Show success toast
            if (typeof window !== 'undefined' && window.dispatchEvent) {
              window.dispatchEvent(new CustomEvent('showToast', {
                detail: { message: 'Login successful!', type: 'success' }
              }));
            }
          }
        } catch (error: any) {
          let errorMsg = 'Login failed';
          
          if (error.response?.data?.error) {
            errorMsg = error.response.data.error === 'user_not_found' ? 'User not found. Please check your email.' : error.response.data.error;
          } else if (error.message) {
            errorMsg = error.message;
          }
          
          set({
            loginStatus: 'error',
            loginError: errorMsg
          }, false, 'loginError');
          
          // Show error toast
          if (typeof window !== 'undefined' && window.dispatchEvent) {
            window.dispatchEvent(new CustomEvent('showToast', {
              detail: { message: errorMsg, type: 'error' }
            }));
          }
          throw error;
        }
      },
      
      logout: () => {
        sessionStorage.removeItem('access_token');
        set({
          profile: null,
          isAuthenticated: false,
          loginStatus: 'idle',
          loginError: null,
          planId: null,
          actions: [],
          story: null,
          dataSnapshot: null,
          status: 'idle'
        }, false, 'logout');
      },
      
      loadProfile: async () => {
        const token = sessionStorage.getItem('access_token');
        if (!token) return;
        
        try {
          const response = await axios.get(`${API_BASE_URL}/profile/`, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          
          set({
            profile: response.data.profile,
            isAuthenticated: true
          }, false, 'loadProfile');
        } catch (error) {
          console.error('Failed to load profile:', error);
          sessionStorage.removeItem('access_token');
          set({
            profile: null,
            isAuthenticated: false
          }, false, 'loadProfileError');
        }
      },
      
      sendChatMessage: async (query, chatHistory) => {
        const token = sessionStorage.getItem('access_token');
        if (!token) throw new Error('No authentication token');
        
        const state = get();
        const currentChat = state.getCurrentChat();
        
        if (!currentChat) {
          throw new Error('No active chat session');
        }
         
       set({status : 'generating'});
        try {
          const response = await axios.post(`${API_BASE_URL}/agentic-lesson/`, {
            message : query,
            chat_id: currentChat.id
          }, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
          
          // Handle the full response structure
          const apiResponse = response.data;
          
          if (apiResponse.ok && apiResponse.parsed && apiResponse.plan) {
            // Update state with the new data if available
            const state = get();
            
            // Extract climate data from parsed response (flexible structure)
            const parsed = apiResponse.parsed;
            const airQuality = parsed.air_quality;
            const summary = parsed.summary;
            
            // Create data snapshot from parsed data with flexible handling
            const dataSnapshot: DataSnapshot = {
              ...state.dataSnapshot,
              // Handle air quality data
              aqi: airQuality ? {
                value: airQuality.pm2_5 || airQuality.pm10 || 0,
                category: airQuality['us-epa-index'] <= 1 ? 'Good' : 
                         airQuality['us-epa-index'] <= 2 ? 'Moderate' : 
                         airQuality['us-epa-index'] <= 3 ? 'Unhealthy for Sensitive Groups' : 'Unhealthy',
                source: 'API',
                timestamp: new Date().toISOString(),
                details: {
                  pm2_5: airQuality.pm2_5,
                  pm10: airQuality.pm10,
                  co: airQuality.co,
                  no2: airQuality.no2,
                  o3: airQuality.o3,
                  so2: airQuality.so2
                }
              } : state.dataSnapshot?.aqi,
              // Handle temperature data from summary
              temperature: summary ? {
                current: parseFloat(summary.split('°C')[0]) || 0,
                unit: '°C',
                description: summary
              } : state.dataSnapshot?.temperature,
              // Handle any additional climate data from parsed response
              ...Object.keys(parsed).reduce((acc, key) => {
                if (key !== 'air_quality' && key !== 'summary') {
                  acc[key] = parsed[key];
                }
                return acc;
              }, {} as any)
            };
            
            // Extract actions from plan
            const actions = apiResponse.plan.actions || [];
            if (apiResponse.plan.bonus_action) {
              actions.push(apiResponse.plan.bonus_action);
            }
            
            // Extract stories
            const story: StorySet = {
              child: apiResponse.plan.story_child || '',
              teen: apiResponse.plan.story_teen || '',
              adult: apiResponse.plan.story_adult || '',
              illustrationPrompt: apiResponse.plan.illustration_prompt || ''
            };
            
            // Update the store with new data
            set(state => {
              const currentChat = state.getCurrentChat();
              return {
                actions,
                story,
                dataSnapshot,
                status: 'ready',
                chatSessions: currentChat ? state.chatSessions.map(chat =>
                  chat.id === currentChat.id
                    ? { ...chat, actions, story, dataSnapshot }
                    : chat
                ) : state.chatSessions
              };
            }, false, 'updateFromChatResponse');
          }
          
          const responseText = apiResponse.plan?.detailed_explanation?.overview || 
                              apiResponse.plan?.detailed_explanation || 
                              'Sorry, I could not process your request.';
          
          // Add agent response to current chat
          const updatedState = get();
          const updatedCurrentChat = updatedState.getCurrentChat();
          if (updatedCurrentChat) {
            const agentMessage = {
              id: `msg_${Date.now()}_agent`,
              type: 'agent' as const,
              content: responseText,
              timestamp: new Date(),
              detailedExplanation: apiResponse.plan?.detailed_explanation ? {
                overview: apiResponse.plan.detailed_explanation.overview || '',
                local_examples: apiResponse.plan.detailed_explanation.local_examples || []
              } : undefined
            };
            
            set(state => ({
              chatSessions: updatedState.chatSessions.map(chat =>
                chat.id === updatedCurrentChat.id
                  ? { ...chat, messages: [...chat.messages, agentMessage] }
                  : chat
              ),
              status: 'idle'
            }));
          }
          
          return responseText;
        } catch (error) {
          console.error('Chat API failed:', error);
          // Reset status on error
          set({ status: 'idle' });
          throw new Error('Failed to get response from chat API');
        }
      },
      
      startGeneration: async (context) => {
        set({ status: 'generating', errorMsg: null }, false, 'startGeneration');
        
        try {
          const result = await mockGenerateActions(context);
          
          set({
            planId: result.planId,
            actions: result.actions,
            story: result.story,
            dataSnapshot: result.dataSnapshot,
            status: 'ready'
          }, false, 'generationSuccess');
          
          return result.planId;
        } catch (error) {
          set({
            status: 'error',
            errorMsg: error instanceof Error ? error.message : 'Generation failed'
          }, false, 'generationError');
          
          throw error;
        }
      },
      
      markActionDone: (actionId, proofUrl) =>
        set((state) => ({
          actions: state.actions.map(action =>
            action.id === actionId
              ? { ...action, completed: true, proofUrl }
              : action
          )
        }), false, 'markActionDone'),
      
      loadPlan: async (planId) => {
        // Mock load plan implementation
        set({ status: 'generating' }, false, 'loadPlan');
        
        // In real implementation, fetch plan data from API
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        set({ status: 'ready' }, false, 'planLoaded');
      },
      
      setCurrentStoryTab: (tab) =>
        set({ currentStoryTab: tab }, false, 'setCurrentStoryTab'),
      
      setShareModalOpen: (open) =>
        set({ shareModalOpen: open }, false, 'setShareModalOpen'),
      
      setOnboardingOpen: (open) =>
        set({ onboardingOpen: open }, false, 'setOnboardingOpen'),
      
      followPlan: () => {
        // Mark plan as being followed and scroll to actions
        const actions = get().actions;
        if (actions.length > 0) {
          // You can add additional logic here like tracking
          console.log('Following plan with actions:', actions.length);
        }
      },
      
      followActionPlan: async (chatId: string) => {
        const token = sessionStorage.getItem('access_token');
        if (!token) throw new Error('No authentication token');
        
        try {
          const response = await axios.post(`${API_BASE_URL}/follow-plan/`, {
            chat_id: chatId
          }, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
          
          if (response.data.ok) {
            // Show success toast
            if (typeof window !== 'undefined' && window.dispatchEvent) {
              window.dispatchEvent(new CustomEvent('showToast', {
                detail: { message: 'Action plan followed successfully!', type: 'success' }
              }));
            }
          }
        } catch (error) {
          console.error('Failed to follow action plan:', error);
          // Show error toast
          if (typeof window !== 'undefined' && window.dispatchEvent) {
            window.dispatchEvent(new CustomEvent('showToast', {
              detail: { message: 'You have already followed this action plan.', type: 'error' }
            }));
          }
          throw error;
        }
      },
      
      getFollowedActions: async (chatId: string) => {
        const token = sessionStorage.getItem('access_token');
        if (!token) throw new Error('No authentication token');
        
        try {
          const response = await axios.get(`${API_BASE_URL}/actions/?chat_id=${chatId}`, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          
          return response.data.actions || [];
        } catch (error) {
          console.error('Failed to get followed actions:', error);
          return [];
        }
      },
      
      updateActionStatus: async (chatId: string, actionId: string, completed: boolean) => {
        const token = sessionStorage.getItem('access_token');
        if (!token) throw new Error('No authentication token');
        
        try {
          const response = await axios.put(`${API_BASE_URL}/actions/`, {
            chat_id: chatId,
            action_id: actionId,
            completed
          }, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
          
          return response.data.actions;
        } catch (error) {
          console.error('Failed to update action status:', error);
          throw error;
        }
      },
      
      getAllFollowedPlans: async () => {
        const token = sessionStorage.getItem('access_token');
        if (!token) throw new Error('No authentication token');
        
        try {
          const response = await axios.get(`${API_BASE_URL}/all-followed-plans/`, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          
          return response.data.plans || [];
        } catch (error) {
          console.error('Failed to get all followed plans:', error);
          return [];
        }
      },
      
      reset: () =>
        set({
          planId: null,
          actions: [],
          story: null,
          dataSnapshot: null,
          status: 'idle',
          errorMsg: null,
          currentStoryTab: 'teen',
          shareModalOpen: false,
        }, false, 'reset'),
      
      // Chat Actions
      loadChats: async () => {
        const token = sessionStorage.getItem('access_token');
        if (!token) return;
        
        try {
          const response = await axios.get(`${API_BASE_URL}/chat/`, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          
          if (response.data.ok) {
            const chatSessions = response.data.chats.map((chat: any) => ({
              id: chat.id,
              title: chat.title,
              messages: [],
              createdAt: new Date(chat.created_at),
              lastActive: new Date(chat.created_at)
            }));
            
            set({ chatSessions }, false, 'loadChats');
          }
        } catch (error) {
          console.error('Failed to load chats:', error);
        }
      },
      
      createNewChat: async () => {
        const token = sessionStorage.getItem('access_token');
        if (!token) throw new Error('No authentication token');
        
        try {
          const response = await axios.post(`${API_BASE_URL}/chat/`, {}, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
          
          const data = response.data.chat || `chat_${Date.now()}`;
          const newChat: ChatSession = {
            id: data.chatId,
            title: data.title||'New Lesson',
            messages: [],
            createdAt: data.created_at,
            lastActive: new Date()
          };
          
          set(state => ({
            chatSessions: [newChat, ...state.chatSessions],
            currentChatId: data.chat_id,
            actions: [],
            story: null,
            dataSnapshot: null,
            status: 'idle'
          }), false, 'createNewChat');
          
          // Show success toast
          if (typeof window !== 'undefined' && window.dispatchEvent) {
            window.dispatchEvent(new CustomEvent('showToast', {
              detail: { message: 'New chat created!', type: 'success' }
            }));
          }
          
          return data.chat_id;
        } catch (error) {
          console.error('Failed to create new chat:', error);
          
          // Show error toast
          if (typeof window !== 'undefined' && window.dispatchEvent) {
            window.dispatchEvent(new CustomEvent('showToast', {
              detail: { message: 'Failed to create chat', type: 'error' }
            }));
          }
          // Fallback to local chat creation
          const chatId = `chat_${Date.now()}`;
          const newChat: ChatSession = {
            id: chatId,
            title: 'New Lesson',
            messages: [],
            createdAt: new Date(),
            lastActive: new Date()
          };
          
          set(state => ({
            chatSessions: [newChat, ...state.chatSessions],
            currentChatId: chatId,
            actions: [],
            story: null,
            dataSnapshot: null,
            status: 'idle'
          }), false, 'createNewChat');
          
          return chatId;
        }
      },
      
      switchToChat: async (chatId) => {
        const token = sessionStorage.getItem('access_token');
        if (!token) return;
        
        try {
          const response = await axios.get(`${API_BASE_URL}/agentic-lesson/?chat_id=${chatId}`, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          
          if (response.data.ok) {
            const chatData = response.data;
            const messages = chatData.messages.map((msg: any, index: number) => {
              if (msg.role === 'user') {
                return {
                  id: `msg_${index}_user`,
                  type: 'user' as const,
                  content: msg.content,
                  timestamp: new Date(chatData.created_at)
                };
              } else {
                const content = msg.content;
                return {
                  id: `msg_${index}_agent`,
                  type: 'agent' as const,
                  content: content.plan?.detailed_explanation?.overview || 'Response received',
                  timestamp: new Date(chatData.created_at),
                  detailedExplanation: content.plan?.detailed_explanation ? {
                    overview: content.plan.detailed_explanation.overview || '',
                    local_examples: content.plan.detailed_explanation.local_examples || []
                  } : undefined
                };
              }
            });
            
            // Extract latest actions and story from last assistant message
            const lastAssistantMsg = chatData.messages.filter((msg: any) => msg.role === 'assistant').pop();
            const actions = lastAssistantMsg?.content?.plan?.actions || [];
            if (lastAssistantMsg?.content?.plan?.bonus_action) {
              actions.push(lastAssistantMsg.content.plan.bonus_action);
            }
            const story = lastAssistantMsg?.content?.plan ? {
              child: lastAssistantMsg.content.plan.story_child || '',
              teen: lastAssistantMsg.content.plan.story_teen || '',
              adult: lastAssistantMsg.content.plan.story_adult || '',
              illustrationPrompt: lastAssistantMsg.content.plan.illustration_prompt || ''
            } : null;
            
            // Extract dataSnapshot from last assistant message
            const dataSnapshot = lastAssistantMsg?.content?.parsed ? {
              aqi: lastAssistantMsg.content.parsed.air_quality ? {
                value: lastAssistantMsg.content.parsed.air_quality.pm2_5 || 0,
                category: lastAssistantMsg.content.parsed.air_quality['us-epa-index'] <= 1 ? 'Good' : 
                         lastAssistantMsg.content.parsed.air_quality['us-epa-index'] <= 2 ? 'Moderate' : 'Unhealthy',
                source: 'API',
                timestamp: new Date().toISOString()
              } : undefined,
              temperature: lastAssistantMsg.content.parsed.summary ? {
                current: parseFloat(lastAssistantMsg.content.parsed.summary.split('°C')[0]) || 0,
                unit: '°C'
              } : undefined
            } : null;
            
            set(state => ({
              currentChatId: chatId,
              chatSessions: state.chatSessions.map(chat =>
                chat.id === chatId
                  ? { ...chat, messages, title: chatData.title, actions, story }
                  : chat
              ),
              actions,
              story,
              dataSnapshot,
              status: actions.length ? 'ready' : 'idle'
            }), false, 'switchToChat');
          }
        } catch (error) {
          console.error('Failed to load chat history:', error);
          // Fallback to local switch
          const state = get();
          const chat = state.chatSessions.find(c => c.id === chatId);
          if (chat) {
            set({
              currentChatId: chatId,
              actions: chat.actions || [],
              story: chat.story || null,
              dataSnapshot: chat.dataSnapshot || null,
              status: chat.actions?.length ? 'ready' : 'idle'
            }, false, 'switchToChat');
          }
        }
      },
      
      getCurrentChat: () => {
        const state = get();
        return state.chatSessions.find(chat => chat.id === state.currentChatId) || null;
      },
      
      deleteChat: async (chatId) => {
        const token = sessionStorage.getItem('access_token');
        if (!token) return;
        
        try {
          await axios.delete(`${API_BASE_URL}/chat/${chatId}/`, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          
          set(state => {
            const newSessions = state.chatSessions.filter(chat => chat.id !== chatId);
            const newCurrentId = state.currentChatId === chatId 
              ? (newSessions.length > 0 ? newSessions[0].id : null)
              : state.currentChatId;
            
            return {
              chatSessions: newSessions,
              currentChatId: newCurrentId
            };
          }, false, 'deleteChat');
        } catch (error) {
          console.error('Failed to delete chat:', error);
        }
      },
    }),
    { name: 'sarthi-store' }
  )
);