'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { useRouter } from 'next/navigation';

export default function ChatPage() {
  const { token, logout, isAuthenticated, isAuthLoading } = useAuth();
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  const [sessions, setSessions] = useState<any[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<number | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<number | null>(null);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchSessions();
  }, [isAuthenticated, isAuthLoading]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchSessions = async () => {
    try {
      const data = await api.get('/sessions', token);
      setSessions(data);
    } catch (err) {
      console.error('Failed to fetch sessions', err);
    }
  };

  const createSession = async () => {
    try {
      const session = await api.post('/sessions', { title: '' }, token);
      setSessions([...sessions, session]);
      setCurrentSessionId(session.id);
      setMessages([]);
      setTimeout(() => inputRef.current?.focus(), 100);
    } catch (err) {
      console.error('Failed to create session', err);
    }
  };

  const selectSession = async (id: number) => {
    setCurrentSessionId(id);
    setMessages([]);
    try {
      const data = await api.get(`/sessions/${id}`, token);
      setMessages(data);
    } catch (err) {
      console.error('Failed to fetch messages', err);
    }
  };

  const deleteSession = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setShowDeleteConfirm(null);
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !currentSessionId) return;

    const userMsg = { role: 'user', content: input };
    setMessages((prev) => [...prev, userMsg]);
    const sentInput = input;
    setInput('');
    setIsLoading(true);

    try {
      const response = await api.post(`/sessions/${currentSessionId}/message`, { content: sentInput }, token);
      setMessages((prev) => [...prev, response]);
      fetchSessions();
    } catch (err) {
      console.error('Failed to send message', err);
      setMessages((prev) => [...prev, { role: 'assistant', content: 'Error: Could not get response from AI.' }]);
    } finally {
      setIsLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="flex h-screen bg-[#0a0a1a] overflow-hidden">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-72' : 'w-0'} transition-all duration-300 flex-shrink-0 overflow-hidden bg-[#0d0d24] border-r border-[rgba(255,255,255,0.04)] flex flex-col`}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-[rgba(255,255,255,0.04)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#6c5ce7] to-[#a29bfe] flex items-center justify-center shadow-lg shadow-[#6c5ce7]/20">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </div>
            <span className="font-semibold text-white text-sm tracking-tight">Chatbot</span>
          </div>
          <button onClick={logout} className="text-[#6868a0] hover:text-[#ff6b6b] transition-colors p-1.5 rounded-lg hover:bg-[rgba(255,255,255,0.04)]">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>

        <div className="px-4 py-3">
          <button
            onClick={createSession}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-[#6c5ce7] to-[#a29bfe] text-white text-sm font-medium hover:shadow-lg hover:shadow-[#6c5ce7]/25 transition-all duration-300 active:scale-[0.98]"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Chat
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-1">
          {sessions.map((s, i) => (
            <div
              key={s.id}
              onClick={() => selectSession(s.id)}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all duration-200 ${
                currentSessionId === s.id
                  ? 'bg-[rgba(108,92,231,0.12)] border border-[rgba(108,92,231,0.2)]'
                  : 'hover:bg-[rgba(255,255,255,0.03)] border border-transparent'
              }`}
              style={{ animationDelay: `${i * 30}ms` }}
            >
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                currentSessionId === s.id ? 'bg-[#6c5ce7]' : 'bg-[#6868a0]'
              }`} />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-[#c8c8e0] truncate">
                  {s.title || 'New Chat'}
                </p>
                <p className="text-xs text-[#6868a0] mt-0.5">
                  {s.created_at ? formatTime(s.created_at) : ''}
                </p>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); setShowDeleteConfirm(s.id); }}
                className="opacity-0 group-hover:opacity-100 text-[#6868a0] hover:text-[#ff6b6b] transition-all p-1"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Main chat area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <div className="flex items-center gap-3 px-5 py-3 border-b border-[rgba(255,255,255,0.04)] bg-[rgba(10,10,26,0.6)] backdrop-blur-md">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-[#6868a0] hover:text-white transition-colors p-1.5 rounded-lg hover:bg-[rgba(255,255,255,0.04)]"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={sidebarOpen ? "M11 19l-7-7 7-7m8 14l-7-7 7-7" : "M13 5l7 7-7 7M5 5l7 7-7 7"} />
            </svg>
          </button>
          {currentSessionId && (
            <div className="flex items-center gap-2 text-sm">
              <div className="w-1.5 h-1.5 rounded-full bg-[#51cf66]" />
              <span className="text-[#9898b0]">Mistral AI</span>
            </div>
          )}
        </div>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <div className="max-w-3xl mx-auto space-y-1">
            {currentSessionId ? (
              <>
                {messages.length === 0 && !isLoading && (
                  <div className="flex flex-col items-center justify-center py-20 text-center animate-fade-in">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#6c5ce7]/20 to-[#a29bfe]/10 flex items-center justify-center mb-5 border border-[rgba(108,92,231,0.15)]">
                      <svg className="w-8 h-8 text-[#6c5ce7]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-medium text-white mb-1">Start a conversation</h3>
                    <p className="text-sm text-[#6868a0] max-w-xs">Type a message below to begin chatting with Mistral AI</p>
                  </div>
                )}
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}
                    style={{ animationDelay: `${i * 50}ms` }}
                  >
                    <div className={`max-w-[75%] px-4 py-3 ${
                      m.role === 'user'
                        ? 'bg-gradient-to-br from-[#6c5ce7] to-[#5849d6] text-white rounded-2xl rounded-br-md shadow-lg shadow-[#6c5ce7]/15'
                        : 'glass-light text-[#c8c8e0] rounded-2xl rounded-bl-md'
                    }`}>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{m.content}</p>
                      <p className={`text-xs mt-1.5 ${m.role === 'user' ? 'text-white/50' : 'text-[#6868a0]'}`}>
                        {m.timestamp ? formatTime(m.timestamp) : ''}
                      </p>
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex justify-start animate-fade-in">
                    <div className="glass-light rounded-2xl rounded-bl-md px-5 py-4">
                      <div className="flex items-center gap-2">
                        {[0, 1, 2].map((i) => (
                          <div
                            key={i}
                            className="w-2 h-2 rounded-full bg-[#6c5ce7]"
                            style={{
                              animation: 'dot-pulse 1.4s ease-in-out infinite',
                              animationDelay: `${i * 0.16}s`
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center animate-fade-in">
                <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#6c5ce7]/15 to-[#a29bfe]/10 flex items-center justify-center mb-6 border border-[rgba(108,92,231,0.12)]">
                  <svg className="w-10 h-10 text-[#6c5ce7]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                  </svg>
                </div>
                <h3 className="text-xl font-medium text-white mb-2">Select a conversation</h3>
                <p className="text-sm text-[#6868a0] max-w-xs">Choose an existing chat from the sidebar or start a new one</p>
                <button
                  onClick={createSession}
                  className="mt-6 flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#6c5ce7] to-[#a29bfe] text-white text-sm font-medium hover:shadow-lg hover:shadow-[#6c5ce7]/25 transition-all duration-300 active:scale-[0.98]"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  New Chat
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Input area */}
        {currentSessionId && (
          <div className="px-4 py-4 border-t border-[rgba(255,255,255,0.04)] bg-[rgba(10,10,26,0.6)] backdrop-blur-md">
            <div className="max-w-3xl mx-auto">
              <form onSubmit={sendMessage} className="flex items-end gap-2">
                <div className="flex-1 relative">
                  <input
                    ref={inputRef}
                    type="text"
                    className="w-full px-4 py-3 pr-12 bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.08)] rounded-xl text-white placeholder-[#6868a0] focus:outline-none focus:border-[#6c5ce7] focus:ring-1 focus:ring-[#6c5ce7]/30 transition-all duration-200 text-sm"
                    placeholder="Type a message..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={isLoading}
                  />
                </div>
                <button
                  type="submit"
                  disabled={isLoading || !input.trim()}
                  className="flex-shrink-0 p-3 rounded-xl bg-gradient-to-r from-[#6c5ce7] to-[#a29bfe] text-white hover:shadow-lg hover:shadow-[#6c5ce7]/25 transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.95]"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19V5m0 0l-7 7m7-7l7 7" />
                  </svg>
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
