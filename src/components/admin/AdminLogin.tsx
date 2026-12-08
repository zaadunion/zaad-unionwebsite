import { useState, useEffect } from 'react';
import { Lock, Loader2, ArrowLeft, ShieldAlert, ShieldCheck } from 'lucide-react';

interface AdminLoginProps {
  onPasscodeSuccess: (token: string) => void;
  onNavigateHome: () => void;
}

interface PasscodeStatus {
  configured: boolean;
  source: 'env' | 'claimed' | 'none';
}

export function AdminLogin({ onPasscodeSuccess, onNavigateHome }: AdminLoginProps) {
  const [passcodeStatus, setPasscodeStatus] = useState<PasscodeStatus | null>(null);
  const [panelPassword, setPanelPassword] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [confirmSetupPassword, setConfirmSetupPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/passcode-status')
      .then((res) => (res.ok ? res.json() : { configured: false, source: 'none' }))
      .then((data: PasscodeStatus) => {
        if (active) setPasscodeStatus(data);
      })
      .catch(() => {
        if (active) setPasscodeStatus({ configured: false, source: 'none' });
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSetupPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (setupPassword.length < 8) {
      setError('Admin password must be at least 8 characters long.');
      return;
    }
    if (setupPassword !== confirmSetupPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/admin/setup-passcode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password: setupPassword,
          confirmPassword: confirmSetupPassword,
        }),
      });
      const body = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !body.token) {
        if (res.status === 409) {
          setPasscodeStatus({ configured: true, source: 'claimed' });
        }
        setError(body.error || 'Could not create admin password.');
        return;
      }
      onPasscodeSuccess(body.token);
    } catch {
      setError('Network error while creating admin password.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/admin/verify-passcode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: panelPassword }),
      });
      const body = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !body.token) {
        setError(body.error || 'Incorrect admin password.');
        return;
      }
      onPasscodeSuccess(body.token);
    } catch {
      setError('Network error while verifying admin password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#071124] px-4 py-12 text-white">
      <div className="w-full max-w-md space-y-6">
        <button
          type="button"
          onClick={onNavigateHome}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#BDBDBD] hover:text-[#51C4E5] transition"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Public Website
        </button>

        <div className="glass-panel rounded-3xl p-8 glow-blue space-y-6">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-saath-gradient text-white">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="font-display text-2xl font-bold text-white">
              ZAAD Admin Portal
            </h1>
            <p className="mt-1.5 text-xs text-[#BDBDBD]">
              Enter the admin password to manage all union content, media, and messages
            </p>
          </div>

          {passcodeStatus === null ? (
            <div className="flex items-center justify-center py-6 text-xs text-[#BDBDBD] gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-[#51C4E5]" />
              Checking admin security configuration...
            </div>
          ) : !passcodeStatus.configured ? (
            <form onSubmit={handleSetupPasscode} className="space-y-3.5">
              <div className="rounded-xl border border-[#51C4E5]/30 bg-[#327DBB]/10 p-3.5 text-xs text-[#BDBDBD] space-y-1">
                <p className="font-semibold text-[#51C4E5] flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4" /> Set Admin Password
                </p>
                <p className="text-[11px] leading-relaxed">
                  Create the master password (minimum 8 characters) to lock and unlock your
                  admin portal.
                </p>
              </div>
              <input
                type="password"
                required
                minLength={8}
                maxLength={128}
                placeholder="New Admin Password (min 8 characters)"
                value={setupPassword}
                onChange={(e) => setSetupPassword(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#071124] px-4 py-3 text-sm text-white placeholder:text-[#BDBDBD]/60 focus:border-[#51C4E5] focus:outline-none"
              />
              <input
                type="password"
                required
                minLength={8}
                maxLength={128}
                placeholder="Confirm Admin Password"
                value={confirmSetupPassword}
                onChange={(e) => setConfirmSetupPassword(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#071124] px-4 py-3 text-sm text-white placeholder:text-[#BDBDBD]/60 focus:border-[#51C4E5] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-saath-gradient py-3 px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 transition"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Password &amp; Enter Admin
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyPasscode} className="space-y-3.5">
              <label className="block text-xs font-medium text-[#BDBDBD]">
                Admin Password
              </label>
              <input
                type="password"
                required
                maxLength={128}
                placeholder="Enter Admin Password"
                value={panelPassword}
                onChange={(e) => setPanelPassword(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#071124] px-4 py-3 text-sm text-white placeholder:text-[#BDBDBD]/60 focus:border-[#51C4E5] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-saath-gradient py-3 px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 transition"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Unlock Admin Portal
              </button>
            </form>
          )}

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-300">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
