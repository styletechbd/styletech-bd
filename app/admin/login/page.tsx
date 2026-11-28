
'use client';

import { useState, type FormEvent } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { useRouter } from 'next/navigation';

export default function AdminLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError('');
    setLoading(true);

    try {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const { error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError) {
        setError('ইমেইল অথবা পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।');
        setLoading(false);
        return;
      }

      // Final admin authorization is handled server-side by requireAdmin().
      router.replace('/admin');
      router.refresh();
    } catch {
      setError('Login করা যায়নি। আবার চেষ্টা করুন।');
      setLoading(false);
    }
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        background: '#080808',
        color: '#f5f0e6',
      }}
    >
      <section
        style={{
          width: '100%',
          maxWidth: '440px',
          padding: '42px 34px',
          background: '#111',
          border: '1px solid #38301e',
          borderRadius: '16px',
          boxShadow: '0 20px 70px rgba(0,0,0,.45)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '34px' }}>
          <div
            style={{
              color: '#d6b56d',
              fontSize: '28px',
              fontWeight: 800,
              letterSpacing: '3px',
            }}
          >
            STYLETECH <span style={{ color: '#fff' }}>BD</span>
          </div>

          <p
            style={{
              color: '#b69a60',
              fontSize: '11px',
              letterSpacing: '3px',
              marginTop: '9px',
            }}
          >
            ADMIN CONTROL PANEL
          </p>

          <h1 style={{ fontSize: '25px', marginTop: '30px' }}>
            Welcome Back
          </h1>

          <p style={{ color: '#999', fontSize: '13px', marginTop: '8px' }}>
            আপনার Admin Account দিয়ে Login করুন
          </p>
        </div>

        <form onSubmit={handleLogin}>
          <label
            htmlFor="email"
            style={{ display: 'block', marginBottom: '9px', fontSize: '13px' }}
          >
            Email Address
          </label>

          <input
            id="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="আপনার Admin Email"
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '14px',
              marginBottom: '22px',
              color: '#fff',
              background: '#080808',
              border: '1px solid #454545',
              borderRadius: '8px',
              outline: 'none',
            }}
          />

          <label
            htmlFor="password"
            style={{ display: 'block', marginBottom: '9px', fontSize: '13px' }}
          >
            Password
          </label>

          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="আপনার Password"
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '14px',
              marginBottom: '20px',
              color: '#fff',
              background: '#080808',
              border: '1px solid #454545',
              borderRadius: '8px',
              outline: 'none',
            }}
          />

          {error && (
            <p
              role="alert"
              style={{
                color: '#ff8585',
                fontSize: '13px',
                marginBottom: '18px',
                lineHeight: 1.6,
              }}
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '15px',
              border: 'none',
              borderRadius: '8px',
              background: loading ? '#8b7548' : '#c5a45e',
              color: '#111',
              fontWeight: 800,
              fontSize: '14px',
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'PLEASE WAIT...' : 'LOGIN TO DASHBOARD →'}
          </button>
        </form>

        <p
          style={{
            textAlign: 'center',
            color: '#777',
            fontSize: '11px',
            marginTop: '30px',
          }}
        >
          © 2026 STYLETECH BD · SECURE ADMIN ACCESS
        </p>
      </section>
    </main>
  );
}
