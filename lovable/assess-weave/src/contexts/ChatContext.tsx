import React, { createContext, useContext, useState, ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

interface Message {
  id: string;
  content: string;
  sender: 'user' | 'assistant';
  timestamp: Date;
}

interface ChatContextType {
  messages: Message[];
  isOpen: boolean;
  isTyping: boolean;
  addMessage: (content: string, sender: 'user' | 'assistant') => void;
  toggleChat: () => void;
  clearChat: () => void;
  getStartingMessage: () => string;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

const startingMessages: Record<string, string> = {
  '/': 'Welcome! I can help you understand your analytics maturity journey. Ask me about getting started with assessments or any specific area you\'d like to explore.',
  '/dashboard': 'Hi! I can help you interpret your dashboard metrics, explain completion rates, or suggest next steps based on your current progress.',
  '/assessment': 'Ready to dive into your assessment? I can explain scoring methodology, help with specific modules, or guide you through the evaluation process.',
  '/playbook': 'Looking for guidance? I can help you understand playbook recommendations, explain implementation strategies, or suggest priorities based on your assessment.',
  '/initiatives': 'Need help with your initiatives? I can assist with planning, prioritization, tracking progress, or connecting initiatives to your assessment results.',
  '/organization': 'Questions about organizational maturity? I can help explain organizational capabilities, structure recommendations, or alignment strategies.',
  '/team': 'Team-related questions? I can assist with team structure, skill development, role definitions, or team performance optimization.'
};

export function ChatProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const location = useLocation();

  const sanitizeInput = (input: string): string => {
    return input
      .trim()
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<[^>]*>/g, '')
      .substring(0, 1000); // Limit length
  };

  const addMessage = (content: string, sender: 'user' | 'assistant') => {
    const sanitizedContent = sender === 'user' ? sanitizeInput(content) : content;
    
    const newMessage: Message = {
      id: Date.now().toString(),
      content: sanitizedContent,
      sender,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, newMessage]);

    // Simulate assistant response for user messages
    if (sender === 'user') {
      setIsTyping(true);
      setTimeout(() => {
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          content: 'I\'m here to help! (This is a placeholder response. Full AI integration coming soon.)',
          sender: 'assistant',
          timestamp: new Date()
        };
        setMessages(prev => [...prev, assistantMessage]);
        setIsTyping(false);
      }, 1500);
    }
  };

  const toggleChat = () => {
    setIsOpen(prev => {
      if (!prev && messages.length === 0) {
        // Add starting message when opening for the first time
        const startingMessage: Message = {
          id: 'starting-message',
          content: getStartingMessage(),
          sender: 'assistant',
          timestamp: new Date()
        };
        setMessages([startingMessage]);
      }
      return !prev;
    });
  };

  const clearChat = () => {
    setMessages([]);
  };

  const getStartingMessage = (): string => {
    return startingMessages[location.pathname] || startingMessages['/'];
  };

  return (
    <ChatContext.Provider value={{
      messages,
      isOpen,
      isTyping,
      addMessage,
      toggleChat,
      clearChat,
      getStartingMessage
    }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
}