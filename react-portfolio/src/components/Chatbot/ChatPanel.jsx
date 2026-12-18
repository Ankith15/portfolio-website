import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  X,
  RotateCcw,
  AlertCircle,
  Sparkles,
  Activity,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react';
import { sendMessageToAssistant, submitChatFeedback } from '../../services/chatService';
import FormattedMessage from './FormattedMessage';

const SUGGESTED_QUESTIONS = [
  "Tell me about your skills.",
  "What projects have you built?",
  "Tell me about your experience.",
  "What technologies do you use?"
];

const INITIAL_MESSAGE = {
  id: 'init-1',
  sender: 'assistant',
  text: "Hi! 👋 I'm Ankith's AI assistant. Feel free to ask me about my skills, projects, experience, or anything else you'd like to know!",
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
};

export default function ChatPanel({
  isOpen,
  onClose,
  onOpenEvalDashboard,
  avatarImage = "/assets/portfolio-chatbot-avatar.png"
}) {
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [lastUserMessage, setLastUserMessage] = useState(null);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Auto scroll to latest message
  const scrollToBottom = (behavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom('auto');
      // Focus input field when chat opens
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    scrollToBottom('smooth');
  }, [messages, isTyping, errorMessage]);

  // Handle escape key to close
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Handle sending a message
  const handleSend = async (textToSend) => {
    const text = (typeof textToSend === 'string' ? textToSend : inputText).trim();
    if (!text || isTyping) return;

    setErrorMessage(null);
    setLastUserMessage(text);
    setInputText("");

    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text,
      timestamp
    };

    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setIsTyping(true);

    try {
      const response = await sendMessageToAssistant(newHistory, text);
      const assistantMsg = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        text: response.reply,
        timestamp: response.timestamp,
        logId: response.logId,
        feedback: response.feedback || null,
        feedbackSaving: false,
        provider: response.provider,
        model: response.model,
        status: response.status,
        latencyMs: response.latencyMs,
        totalTokens: response.totalTokens,
        cacheHit: response.cacheHit,
        tokensSaved: response.tokensSaved,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setErrorMessage(err?.message || "Failed to send message. Please try again.");
    } finally {
      setIsTyping(false);
    }
  };

  // Persist thumbs-up / thumbs-down feedback on an assistant reply
  const handleFeedback = async (msgId, logId, vote) => {
    if (!logId) return;
    const targetMsg = messages.find((m) => m.id === msgId);
    const prevFeedback = targetMsg?.feedback || null;
    const nextFeedback = prevFeedback === vote ? null : vote;

    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId ? { ...m, feedback: nextFeedback, feedbackSaving: true } : m
      )
    );

    try {
      const saved = await submitChatFeedback(logId, nextFeedback);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId
            ? { ...m, feedback: saved.feedback ?? nextFeedback, feedbackSaving: false }
            : m
        )
      );
    } catch (err) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId ? { ...m, feedback: prevFeedback, feedbackSaving: false } : m
        )
      );
      setErrorMessage(err?.message || 'Unable to save feedback right now.');
    }
  };

  // Retry sending the last user message
  const handleRetry = () => {
    if (lastUserMessage) {
      handleSend(lastUserMessage);
    }
  };

  // Reset conversation to initial state
  const handleReset = () => {
    setMessages([
      {
        ...INITIAL_MESSAGE,
        id: `init-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    setErrorMessage(null);
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ask Me Anything AI Chat"
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 w-[calc(100vw-32px)] sm:w-[380px] h-[520px] max-h-[85vh] bg-[#FAF7F0] rounded-3xl shadow-2xl border border-[#D9CFB8] flex flex-col overflow-hidden animate-panel-open focus:outline-none"
    >
      {/* 1. Dark Forest-Green Header */}
      <header className="bg-[#12301F] text-white px-5 py-3.5 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          {/* Avatar with glowing online status */}
          <div className="relative flex-shrink-0">
            <img
              src={avatarImage}
              alt="Ankith's AI Avatar"
              className="w-10 h-10 rounded-full object-cover object-top border-2 border-emerald-400 bg-[#1A442C] shadow-[0_0_12px_rgba(74,222,128,0.55)]"
            />
            <span
              className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-400 rounded-full ring-2 ring-[#12301F] shadow-[0_0_8px_#34D399]"
              title="Online"
              aria-label="Online"
            />
          </div>

          {/* Title & Status */}
          <div>
            <h2 className="text-base font-bold text-white tracking-wide leading-tight flex items-center gap-1.5">
              Ask Me Anything
              <Sparkles className="w-3.5 h-3.5 text-[#A3B899]" />
            </h2>
            <p className="text-xs text-[#D5DECE] flex items-center gap-1.5">
              <span>AI Assistant</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span className="text-[11px] text-emerald-300 font-medium">Ready</span>
            </p>
          </div>
        </div>

        {/* Action Controls: Eval, Reset & Close */}
        <div className="flex items-center gap-1">
          {onOpenEvalDashboard && (
            <button
              type="button"
              onClick={onOpenEvalDashboard}
              aria-label="Open LLM evaluation dashboard"
              title="LLM Evaluation Dashboard"
              className="relative overflow-hidden h-8 px-2.5 rounded-full text-emerald-100 border border-emerald-400/75 flex items-center gap-1.5 text-[11px] font-bold transition-transform hover:scale-105 cursor-pointer animate-eval-focus"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 animate-eval-sheen"
              />
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-85" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
              <Activity className="w-3.5 h-3.5 text-emerald-300 relative z-10" />
              <span className="relative z-10">Eval</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            aria-label="Restart conversation"
            title="Restart conversation"
            className="w-8 h-8 rounded-full text-white/70 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat window"
            title="Close chat"
            className="w-8 h-8 rounded-full text-white/70 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* 2. Scrollable Conversation Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5 chat-scrollbar bg-[#FAF7F0]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div className="flex items-end gap-2 max-w-[85%]">
              {/* Assistant avatar thumbnail on the left */}
              {msg.sender === 'assistant' && (
                <img
                  src={avatarImage}
                  alt=""
                  aria-hidden="true"
                  className="w-6 h-6 rounded-full object-cover object-top border border-[#D9CFB8] bg-[#1A442C] flex-shrink-0 mb-1"
                />
              )}

              {/* Message bubble */}
              <div
                className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed break-words ${
                  msg.sender === 'user'
                    ? 'bg-[#12301F] text-white rounded-br-xs shadow-sm whitespace-pre-line'
                    : 'bg-white text-[#12301F] border border-[#E8DFCB] rounded-bl-xs shadow-sm'
                }`}
              >
                {msg.sender === 'assistant' ? (
                  <FormattedMessage text={msg.text} />
                ) : (
                  msg.text
                )}
              </div>
            </div>

            {/* Timestamp, Telemetry Badge & User Feedback */}
            <div className="flex flex-wrap items-center gap-1.5 mt-1 px-1">
              <span className="text-[10px] text-[#718778]">
                {msg.timestamp}
              </span>
              {msg.sender === 'assistant' && msg.provider && (
                <button
                  type="button"
                  onClick={onOpenEvalDashboard}
                  title="View full LLM telemetry in Evaluation Dashboard"
                  className="inline-flex items-center gap-1 text-[10px] font-['JetBrains_Mono',monospace] px-1.5 py-0.5 rounded bg-[#EAE1CF] hover:bg-[#DDD1B8] text-[#12301F] transition-colors cursor-pointer"
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      msg.provider === 'cache'
                        ? 'bg-cyan-600'
                        : msg.status === 'primary'
                        ? 'bg-emerald-600'
                        : msg.status === 'backup_llm'
                        ? 'bg-amber-500'
                        : 'bg-sky-600'
                    }`}
                  />
                  <span>
                    {msg.provider === 'cache'
                      ? 'Cache Hit'
                      : msg.provider === 'cohere'
                      ? 'Cohere'
                      : msg.provider === 'workers_ai'
                      ? 'Workers AI'
                      : 'Retrieval'}
                    {msg.latencyMs ? ` • ${msg.latencyMs}ms` : ''}
                    {msg.provider === 'cache'
                      ? ` • 0 tok${msg.tokensSaved ? ` (${msg.tokensSaved} saved)` : ''}`
                      : msg.totalTokens
                      ? ` • ${msg.totalTokens} tok`
                      : ''}
                  </span>
                </button>
              )}
              {msg.sender === 'assistant' && msg.logId && (
                <div className="inline-flex items-center gap-1 ml-0.5" role="group" aria-label="Rate assistant response">
                  <button
                    type="button"
                    disabled={msg.feedbackSaving}
                    onClick={() => handleFeedback(msg.id, msg.logId, 'up')}
                    aria-label="Thumbs up helpful answer"
                    aria-pressed={msg.feedback === 'up'}
                    title="Helpful response"
                    className={`p-1 rounded-md border transition-colors cursor-pointer disabled:opacity-50 ${
                      msg.feedback === 'up'
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : 'bg-white/80 text-[#5A7365] border-[#E0D7C3] hover:text-[#12301F] hover:border-[#35604A]'
                    }`}
                  >
                    <ThumbsUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={msg.feedbackSaving}
                    onClick={() => handleFeedback(msg.id, msg.logId, 'down')}
                    aria-label="Thumbs down unhelpful answer"
                    aria-pressed={msg.feedback === 'down'}
                    title="Not satisfied — flag for developer review"
                    className={`p-1 rounded-md border transition-colors cursor-pointer disabled:opacity-50 ${
                      msg.feedback === 'down'
                        ? 'bg-rose-100 text-rose-700 border-rose-300'
                        : 'bg-white/80 text-[#5A7365] border-[#E0D7C3] hover:text-rose-700 hover:border-rose-300'
                    }`}
                  >
                    <ThumbsDown className="w-3 h-3" />
                  </button>
                  {msg.feedback === 'up' && (
                    <span className="text-[10px] text-emerald-700 font-medium">Helpful</span>
                  )}
                  {msg.feedback === 'down' && (
                    <span className="text-[10px] text-rose-700 font-medium">Flagged for review</span>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Typing Indicator */}
        {isTyping && (
          <div className="flex items-end gap-2 max-w-[85%] animate-fade-in">
            <img
              src={avatarImage}
              alt=""
              aria-hidden="true"
              className="w-6 h-6 rounded-full object-cover object-top border border-[#D9CFB8] bg-[#1A442C] flex-shrink-0 mb-1"
            />
            <div className="px-4 py-3 bg-white text-[#12301F] border border-[#E8DFCB] rounded-2xl rounded-bl-xs shadow-sm flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#35604A] typing-dot-1" />
              <span className="w-2 h-2 rounded-full bg-[#35604A] typing-dot-2" />
              <span className="w-2 h-2 rounded-full bg-[#35604A] typing-dot-3" />
              <span className="text-xs text-[#5A7365] ml-2 font-medium">Thinking...</span>
            </div>
          </div>
        )}

        {/* Error notification bar */}
        {errorMessage && (
          <div className="flex items-center justify-between p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={handleRetry}
              className="font-bold underline text-red-700 hover:text-red-900 ml-2 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Suggested Questions (only displayed if conversation has few messages) */}
        {messages.length <= 2 && !isTyping && (
          <div className="pt-2">
            <p className="text-[11px] font-semibold text-[#5A7365] uppercase tracking-wider mb-2">
              Suggested Questions
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_QUESTIONS.map((question, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSend(question)}
                  className="text-xs bg-white hover:bg-[#F2EBDC] text-[#12301F] border border-[#D9CFB8] hover:border-[#35604A] py-1.5 px-3 rounded-full text-left transition-colors cursor-pointer shadow-xs font-medium"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* 3. Input Form Area */}
      <footer className="p-3 bg-white border-t border-[#E8DFCB]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          <input
            ref={inputRef}
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Ask me anything..."
            disabled={isTyping}
            className="flex-1 bg-[#FAF7F0] text-[#12301F] text-sm px-4 py-2.5 rounded-full border border-[#D9CFB8] focus:border-[#2E6A47] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2E6A47]/20 transition-all placeholder:text-[#8D9B8E]"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isTyping}
            aria-label="Send message"
            className="w-10 h-10 rounded-full bg-[#12301F] text-white flex items-center justify-center hover:bg-[#2E6A47] active:scale-95 disabled:opacity-40 disabled:hover:bg-[#12301F] disabled:active:scale-100 transition-all cursor-pointer shadow-sm flex-shrink-0"
          >
            <Send className="w-4 h-4 ml-0.5" />
          </button>
        </form>
        <div className="mt-1.5 text-center">
          <span className="text-[10px] text-[#718778]">
            Connected to Portfolio AI • Live Backend API &amp; Query Cache
          </span>
        </div>
      </footer>
    </div>
  );
}
