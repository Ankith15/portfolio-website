import React, { useState, useRef, useEffect } from 'react';
import { Send, X, RotateCcw, AlertCircle, Sparkles } from 'lucide-react';
import { sendMessageToAssistant } from '../../services/chatService';

const SUGGESTED_QUESTIONS = [
  "Tell me about my skills.",
  "What projects have I built?",
  "Tell me about my experience.",
  "What technologies do I use?"
];

const INITIAL_MESSAGE = {
  id: 'init-1',
  sender: 'assistant',
  text: "Hi! 👋 I'm your AI assistant. Feel free to ask me about my skills, projects, experience, or anything else you'd like to know!",
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
};

export default function ChatPanel({
  isOpen,
  onClose,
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
        timestamp: response.timestamp
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setErrorMessage(err?.message || "Failed to send message. Please try again.");
    } finally {
      setIsTyping(false);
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
              className="w-10 h-10 rounded-full object-cover object-top border-2 border-[#A3B899] bg-[#1A442C]"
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

        {/* Action Controls: Reset & Close */}
        <div className="flex items-center gap-1">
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
                className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-line break-words ${
                  msg.sender === 'user'
                    ? 'bg-[#12301F] text-white rounded-br-xs shadow-sm'
                    : 'bg-white text-[#12301F] border border-[#E8DFCB] rounded-bl-xs shadow-sm'
                }`}
              >
                {msg.text}
              </div>
            </div>

            {/* Timestamp */}
            <span className="text-[10px] text-[#718778] mt-1 px-1">
              {msg.timestamp}
            </span>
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
            Connected to Portfolio AI • Powered by Ankith's Resume Data
          </span>
        </div>
      </footer>
    </div>
  );
}
