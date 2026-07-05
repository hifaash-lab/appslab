import React, { useState, useRef, useEffect } from "react";
import { 
  MessageSquare, 
  Send, 
  X, 
  Sparkles, 
  Bot, 
  User, 
  Loader2, 
  HelpCircle,
  CornerDownLeft,
  ArrowDown
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import ReactMarkdown from "react-markdown";
import { AppItem } from "../types";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
}

interface GeminiChatbotProps {
  apps: AppItem[];
}

const SUGGESTED_QUESTIONS = [
  { text: "Recommend a Super App for productivity", label: "App Recommendation" },
  { text: "How do I search or filter applications?", label: "Portal Help" },
  { text: "Can you list all Useful Links?", label: "Resource Links" },
  { text: "How can I rate and review an app?", label: "Review Guide" },
];

export default function GeminiChatbot({ apps }: GeminiChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Hello! I am your LGA Portal Assistant powered by Gemini. Ask me for app recommendations based on your needs, or ask how to use and navigate around this system!",
      createdAt: Date.now(),
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatBodyRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => scrollToBottom("auto"), 100);
    }
  }, [isOpen]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleScroll = () => {
    if (!chatBodyRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatBodyRef.current;
    // Show button if user is scrolled up by more than 150px
    setShowScrollBtn(scrollHeight - scrollTop - clientHeight > 150);
  };

  const handleSendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isLoading) return;

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
      createdAt: Date.now(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      // Map frontend messages into backend format (role & content)
      const formattedHistory = [...messages, userMsg].map(m => ({
        role: m.role,
        content: m.content
      }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          messages: formattedHistory,
          apps: apps
        })
      });

      if (!response.ok) {
        throw new Error("Chat response status not OK");
      }

      const data = await response.json();
      
      const assistantMsg: Message = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: data.text || "I apologize, but I received an empty response. How else can I assist you?",
        createdAt: Date.now(),
      };

      setMessages(prev => [...prev, assistantMsg]);
    } catch (error) {
      console.error("Error communicating with AI Assistant:", error);
      const errorMsg: Message = {
        id: `error-${Date.now()}`,
        role: "assistant",
        content: "Sorry, I am having trouble connecting right now. Please make sure the server is fully started and try again.",
        createdAt: Date.now(),
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendMessage(input);
  };

  return (
    <>
      {/* Floating Action Button */}
      <div className="fixed bottom-6 right-6 z-50">
        <motion.button
          id="gemini-chat-toggle"
          onClick={() => setIsOpen(!isOpen)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-900 text-white shadow-xl hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-300 relative cursor-pointer group"
          title="Ask Gemini Portal Assistant"
        >
          <AnimatePresence mode="wait">
            {isOpen ? (
              <motion.div
                key="close"
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 90, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <X className="h-6 w-6" />
              </motion.div>
            ) : (
              <motion.div
                key="open"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.5, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="flex items-center justify-center"
              >
                <Bot className="h-6 w-6 stroke-[2]" />
                <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white ring-2 ring-white">
                  AI
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.button>
      </div>

      {/* Chat Dialog Box */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="gemini-chat-box"
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ type: "spring", damping: 25, stiffness: 350 }}
            className="fixed bottom-24 right-6 z-50 flex h-[550px] w-[380px] max-w-[calc(100vw-2rem)] flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center">
                  <Sparkles className="h-4.5 w-4.5 text-white animate-pulse" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold tracking-tight">Portal Assistant</h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="h-1.5 w-1.5 bg-emerald-400 rounded-full animate-ping" />
                    <span className="text-[10px] font-semibold text-slate-300 uppercase tracking-wider">Gemini 3.5 Flash</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-md hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Chat Content Body */}
            <div 
              ref={chatBodyRef}
              onScroll={handleScroll}
              className="flex-1 overflow-y-auto p-4 bg-slate-50 space-y-4 scrollbar-thin scrollbar-thumb-slate-200"
            >
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div 
                    key={msg.id} 
                    className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                  >
                    <div className={`h-7 w-7 rounded-full flex items-center justify-center shrink-0 ${
                      isUser ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-800 text-white'
                    }`}>
                      {isUser ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
                    </div>
                    <div className={`max-w-[80%] rounded-2xl p-3.5 shadow-xs text-xs leading-relaxed ${
                      isUser 
                        ? 'bg-slate-900 text-white rounded-tr-xs' 
                        : 'bg-white border border-slate-200 text-slate-800 rounded-tl-xs'
                    }`}>
                      {/* Format and render markdown elements dynamically */}
                      <div className="break-words">
                        <ReactMarkdown
                          components={{
                            p: ({ children }) => <p className="mb-2 last:mb-0 font-medium">{children}</p>,
                            strong: ({ children }) => (
                              <strong className={`font-extrabold ${isUser ? 'text-indigo-200' : 'text-indigo-600'}`}>
                                {children}
                              </strong>
                            ),
                            em: ({ children }) => <em className="italic">{children}</em>,
                            ul: ({ children }) => <ul className="list-disc pl-4 mb-2 space-y-1">{children}</ul>,
                            ol: ({ children }) => <ol className="list-decimal pl-4 mb-2 space-y-1">{children}</ol>,
                            li: ({ children }) => <li className="font-medium">{children}</li>,
                            a: ({ href, children }) => (
                              <a href={href} target="_blank" rel="noopener noreferrer" className={`${isUser ? 'text-indigo-200 underline' : 'text-indigo-600 hover:underline'} font-bold`}>
                                {children}
                              </a>
                            ),
                            h1: ({ children }) => <h1 className="text-sm font-black mt-2 mb-1">{children}</h1>,
                            h2: ({ children }) => <h2 className="text-xs font-bold mt-2 mb-1">{children}</h2>,
                            h3: ({ children }) => <h3 className="text-[11px] font-bold mt-2 mb-1">{children}</h3>,
                          }}
                        >
                          {msg.content}
                        </ReactMarkdown>
                      </div>
                    </div>
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex items-start gap-2.5">
                  <div className="h-7 w-7 rounded-full bg-slate-800 text-white flex items-center justify-center shrink-0">
                    <Bot className="h-3.5 w-3.5" />
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-xs rounded-tl-xs">
                    <div className="flex items-center gap-1">
                      <span className="h-1.5 w-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="h-1.5 w-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="h-1.5 w-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}

              {/* Suggestions Helper (Only shown when there are few messages) */}
              {messages.length === 1 && !isLoading && (
                <div className="pt-2 animate-fade-in">
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold uppercase tracking-wider mb-2">
                    <HelpCircle className="h-3.5 w-3.5" />
                    <span>Quick-Start Suggestions</span>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {SUGGESTED_QUESTIONS.map((q, i) => (
                      <button
                        key={i}
                        onClick={() => handleSendMessage(q.text)}
                        className="text-left text-xs bg-white hover:bg-slate-100 border border-slate-200 hover:border-slate-300 p-2.5 rounded-xl transition-all duration-200 text-slate-600 font-medium flex items-center justify-between group cursor-pointer"
                      >
                        <div>
                          <span className="block text-[9px] font-bold text-indigo-600 uppercase tracking-wider mb-0.5">{q.label}</span>
                          <span>{q.text}</span>
                        </div>
                        <CornerDownLeft className="h-3 w-3 text-slate-300 group-hover:text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Scroll Down Floating Indicator */}
            {showScrollBtn && (
              <button
                onClick={() => scrollToBottom()}
                className="absolute bottom-20 left-1/2 -translate-x-1/2 flex items-center justify-center p-2 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-slate-900 shadow-md transition-all cursor-pointer z-10"
              >
                <ArrowDown className="h-4 w-4 animate-bounce" />
              </button>
            )}

            {/* Input Form */}
            <form 
              onSubmit={handleFormSubmit}
              className="p-3 border-t border-slate-200 bg-white flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Portal Assistant anything..."
                disabled={isLoading}
                className="flex-1 px-3 py-2 bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-200 focus:border-slate-900 rounded-xl text-xs font-medium placeholder-slate-400 focus:outline-none transition-all disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white hover:bg-slate-800 disabled:bg-slate-100 disabled:text-slate-300 transition-all cursor-pointer"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
