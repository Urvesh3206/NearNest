"use client";

import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  X,
  Send,
  Sparkles,
  RotateCcw,
  Wrench,
  Store,
  QrCode,
  ShieldCheck,
  Minus,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/providers/AuthProvider';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

const QUICK_ACTIONS = [
  { label: 'How to book a Service Provider?', icon: Wrench },
  { label: 'How to order from Nearby Businesses?', icon: Store },
  { label: 'How to generate a Visitor Gate Pass?', icon: QrCode },
];

function getTimeLabel() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function FormattedMessage({ text, isUser }: { text: string; isUser: boolean }) {
  const lines = text.split('\n');

  const renderInline = (line: string) => {
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={i} className={isUser ? 'font-bold text-white' : 'font-bold text-text-primary'}>
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={i}
            className={`px-1.5 py-0.5 rounded text-[11px] font-mono ${
              isUser ? 'bg-white/20 text-white' : 'bg-surface-subtle text-brand-600 dark:text-brand-400'
            }`}
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return <React.Fragment key={i}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-1.5">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        if (trimmed.startsWith('* ') || trimmed.startsWith('• ') || trimmed.startsWith('- ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${isUser ? 'bg-white/80' : 'bg-brand-500'}`} />
              <span>{renderInline(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInline(trimmed)}</p>;
      })}
    </div>
  );
}

export function FloatingChatbot() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am **NearNest AI**, your smart community concierge. Ask me anything about booking services, ordering from nearby businesses, or navigating your dashboard.',
      timestamp: 'Now',
    },
  ]);

  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isLoading]);

  const sendMessage = async (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query || isLoading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: getTimeLabel(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!textToSend) setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: query,
          userRole: user?.role || 'RESIDENT',
          messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content:
            data?.content ||
            "I'm here to help! Try asking about **Service Providers**, **Nearby Businesses**, or your **Profile**.",
          timestamp: getTimeLabel(),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'assistant',
          content: 'Connection hiccup — please try again in a moment.',
          timestamp: getTimeLabel(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const resetChat = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: `Welcome back, **${user?.name || 'Neighbor'}**! How can I assist you on NearNest today?`,
        timestamp: getTimeLabel(),
      },
    ]);
  };

  const roleLabel =
    user?.role === 'ADMIN'
      ? 'Admin'
      : user?.role === 'BUSINESS'
      ? 'Business'
      : user?.role === 'SERVICE_PROVIDER'
      ? 'Service Pro'
      : 'Resident';

  return (
    <div className="fixed bottom-20 md:bottom-6 right-5 z-50 flex flex-col items-end">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="mb-3.5 w-[calc(100vw-2rem)] sm:w-[400px] h-[540px] max-h-[78vh] bg-surface border border-border-hairline rounded-3xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Professional Header */}
            <div className="px-5 py-4 bg-gradient-to-r from-slate-900 via-emerald-950 to-emerald-900 text-white flex items-center justify-between shrink-0 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="relative w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-emerald-300" />
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-slate-900" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold tracking-tight">NearNest Concierge</h3>
                    <span className="px-1.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[9px] font-semibold uppercase tracking-wider text-emerald-200">
                      {roleLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-200/80 flex items-center gap-1 mt-0.5">
                    <Sparkles className="w-3 h-3 text-amber-300" />
                    <span>Gemini 3.8 Flash • Online</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={resetChat}
                  title="New Conversation"
                  className="p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  title="Minimize"
                  className="p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Conversation Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-canvas/60">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className="w-7 h-7 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0 mb-4">
                        <Bot className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      </div>
                    )}

                    <div className={`max-w-[82%] flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                          isUser
                            ? 'bg-gradient-to-br from-brand-500 to-emerald-600 text-white rounded-br-sm shadow-sm'
                            : 'bg-surface border border-border-hairline text-text-secondary rounded-bl-sm shadow-sm'
                        }`}
                      >
                        <FormattedMessage text={msg.content} isUser={isUser} />
                      </div>
                      <span className="text-[10px] text-text-tertiary mt-1 px-1">
                        {msg.timestamp}
                      </span>
                    </div>
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex items-end gap-2 justify-start">
                  <div className="w-7 h-7 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div className="bg-surface border border-border-hairline rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-bounce" />
                  </div>
                </div>
              )}

              {/* Quick Suggested Actions */}
              {messages.length <= 1 && !isLoading && (
                <div className="pt-2 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-text-tertiary block px-1">
                    Suggested Topics
                  </span>
                  <div className="space-y-1.5">
                    {QUICK_ACTIONS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => sendMessage(item.label)}
                          className="w-full flex items-center gap-2.5 text-left text-xs font-medium px-3.5 py-2.5 rounded-xl bg-surface hover:bg-brand-50 dark:hover:bg-brand-950/30 border border-border-hairline hover:border-brand-400/50 text-text-primary transition-all shadow-sm"
                        >
                          <Icon className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <div ref={endRef} />
            </div>

            {/* Footer Input */}
            <div className="p-3.5 border-t border-border-hairline bg-surface shrink-0 space-y-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask NearNest AI anything..."
                  className="flex-1 px-4 py-2.5 rounded-xl bg-surface-subtle border border-border-hairline text-xs text-text-primary placeholder:text-text-tertiary focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition-all"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className="p-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-40 text-white transition-all shadow-sm shrink-0"
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
              <div className="flex items-center justify-center gap-1 text-[10px] text-text-tertiary">
                <ShieldCheck className="w-3 h-3 text-emerald-500" />
                <span>NearNest AI Assistant • Instant Community Support</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sleek Floating Launcher */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="group flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white border border-white/15 shadow-[0_10px_30px_rgba(0,0,0,0.28)] transition-all hover:-translate-y-0.5 active:scale-95"
        aria-label="Toggle NearNest AI Concierge"
      >
        {isOpen ? (
          <X className="w-5 h-5" />
        ) : (
          <>
            <div className="w-7 h-7 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
              <Bot className="w-4 h-4 text-emerald-300 dark:text-white" />
            </div>
            <div className="text-left pr-1">
              <span className="block text-xs font-bold leading-none">NearNest AI</span>
              <span className="block text-[10px] text-emerald-300 dark:text-emerald-100 mt-0.5">
                How can I help?
              </span>
            </div>
          </>
        )}
      </button>
    </div>
  );
}
