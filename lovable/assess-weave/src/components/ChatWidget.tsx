import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useChat } from '@/contexts/ChatContext';
import { cn } from '@/lib/utils';
import { validateTextInput, INPUT_LIMITS, RateLimiter } from '@/utils/inputValidation';

export function ChatWidget() {
  const { messages, isOpen, isTyping, addMessage, toggleChat, clearChat } = useChat();
  const [inputValue, setInputValue] = useState('');
  const [inputError, setInputError] = useState<string>('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const rateLimiter = useRef(new RateLimiter(15, 60000));

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const handleSend = () => {
    if (!inputValue.trim()) return;

    if (!rateLimiter.current.isAllowed('chat')) {
      setInputError('Too many messages. Please wait a moment.');
      return;
    }

    const validation = validateTextInput(inputValue, INPUT_LIMITS.LONG_TEXT);

    if (!validation.isValid) {
      setInputError(validation.error || 'Invalid input');
      return;
    }

    if (validation.sanitized.length === 0) {
      setInputError('Message cannot be empty');
      return;
    }

    setInputError('');
    addMessage(validation.sanitized, 'user');
    setInputValue('');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {/* Chat Toggle Button — smaller, subtler */}
      {!isOpen && (
        <Tooltip delayDuration={300}>
          <TooltipTrigger asChild>
            <Button
              onClick={toggleChat}
              size="icon"
              className="rounded-full h-11 w-11 shadow-md hover:shadow-lg transition-all duration-300 bg-primary/90 hover:bg-primary"
            >
              <MessageCircle className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left">AI Assistant</TooltipContent>
        </Tooltip>
      )}

      {/* Chat Window */}
      {isOpen && (
        <Card className="w-80 h-96 flex flex-col shadow-2xl border-2">
          <div className="flex items-center justify-between p-4 border-b bg-muted/50">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-primary" />
              <span className="font-semibold">AI Assistant</span>
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" onClick={clearChat} className="h-8 w-8 p-0">
                <Trash2 className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={toggleChat} className="h-8 w-8 p-0">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    "flex",
                    message.sender === 'user' ? "justify-end" : "justify-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[85%] rounded-lg px-3 py-2 text-sm",
                      message.sender === 'user'
                        ? "bg-primary text-primary-foreground ml-4"
                        : "bg-muted mr-4"
                    )}
                  >
                    {message.content}
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-muted rounded-lg px-3 py-2 mr-4">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-muted-foreground/60 rounded-full animate-bounce" />
                      <div className="w-2 h-2 bg-muted-foreground/60 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                      <div className="w-2 h-2 bg-muted-foreground/60 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          <div className="p-4 border-t">
            <div className="flex gap-2">
              <div className="flex-1 space-y-1">
                <Input
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    if (inputError) setInputError('');
                  }}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask me anything..."
                  className={`${inputError ? 'border-destructive' : ''}`}
                  maxLength={INPUT_LIMITS.LONG_TEXT}
                />
                {inputError && (
                  <p className="text-xs text-destructive">{inputError}</p>
                )}
              </div>
              <Button
                onClick={handleSend}
                disabled={!inputValue.trim() || isTyping}
                size="sm"
                className="px-3"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
