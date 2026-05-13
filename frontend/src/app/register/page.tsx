'use client';

import React, { useState } from 'react';
import { api } from '@/services/api';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function Register() {
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/register', form);
      router.push('/login');
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen overflow-hidden bg-[#0a0a1a]">
      {/* Background orbs */}
      <div className="absolute top-[-15%] right-[-10%] w-[450px] h-[450px] rounded-full bg-[#a29bfe] opacity-[0.07] blur-[120px] animate-float" style={{ animationDelay: '-2s' }} />
      <div className="absolute bottom-[-15%] left-[-10%] w-[350px] h-[350px] rounded-full bg-[#6c5ce7] opacity-[0.05] blur-[100px] animate-float" style={{ animationDelay: '-4s' }} />

      {/* Grid overlay */}
      <div className="absolute inset-0 opacity-[0.03]" 
        style={{
          backgroundImage: 'linear-gradient(rgba(108, 92, 231, 0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(108, 92, 231, 0.3) 1px, transparent 1px)',
          backgroundSize: '60px 60px'
        }}
      />

      <div className="relative z-10 w-full max-w-md px-6 animate-fade-in">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-[#6c5ce7] to-[#a29bfe] mb-5 shadow-lg shadow-[#6c5ce7]/25">
            <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Create account</h1>
          <p className="text-[#9898b0] text-sm mt-2">Start your journey with the AI chatbot</p>
        </div>

        {/* Card */}
        <div className="glass rounded-2xl p-8 glow-border">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-[#c8c8e0] mb-1.5">Username</label>
              <input
                type="text"
                className="w-full px-4 py-3 bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.08)] rounded-xl text-white placeholder-[#6868a0] focus:outline-none focus:border-[#6c5ce7] focus:ring-1 focus:ring-[#6c5ce7]/30 transition-all duration-200"
                placeholder="Choose a username"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#c8c8e0] mb-1.5">Password</label>
              <input
                type="password"
                className="w-full px-4 py-3 bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.08)] rounded-xl text-white placeholder-[#6868a0] focus:outline-none focus:border-[#6c5ce7] focus:ring-1 focus:ring-[#6c5ce7]/30 transition-all duration-200"
                placeholder="Create a password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
            </div>

            {error && (
              <div className="px-4 py-3 rounded-xl bg-[rgba(255,107,107,0.1)] border border-[rgba(255,107,107,0.2)] text-[#ff6b6b] text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#6c5ce7] to-[#a29bfe] text-white font-medium text-sm hover:shadow-lg hover:shadow-[#6c5ce7]/30 transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.98]"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Creating...
                </span>
              ) : (
                'Create Account'
              )}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-sm text-[#6868a0]">
          Already have an account?{' '}
          <Link href="/login" className="text-[#a29bfe] hover:text-[#c8c8ff] transition-colors font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
