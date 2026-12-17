import { useEffect, useState } from 'react';
import { Check, LogOut, ShieldCheck, UserCheck, X } from 'lucide-react';
import { useAuth, type SocialProviderKind } from '../lib/authContext';
import { AVATAR_OPTIONS } from '../shared/types';
import { AvatarMark } from './AvatarMark';
import { KitengeBorderStrip } from './art/EastAfricanPatterns';

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function SocialGlyph({ provider }: { provider: SocialProviderKind }) {
  if (provider === 'discord') {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 fill-[#5865F2]" aria-hidden="true">
        <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
      </svg>
    );
  }
  if (provider === 'twitch') {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 fill-[#9146FF]" aria-hidden="true">
        <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 fill-[#f6f2ea]" aria-hidden="true">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

export function AuthModal() {
  const {
    modalOpen,
    closeAuthModal,
    activeUser,
    socialProviders,
    busyProvider,
    authError,
    authNotice,
    signInGoogle,
    connectSocial,
    savePreferences,
    signOutAll,
  } = useAuth();

  const [editName, setEditName] = useState('');
  const [editAvatar, setEditAvatar] = useState('simba');
  const [savingPrefs, setSavingPrefs] = useState(false);

  useEffect(() => {
    if (activeUser) {
      setEditName(activeUser.displayName.slice(0, 18));
      setEditAvatar(activeUser.avatarId || 'simba');
    }
  }, [activeUser]);

  if (!modalOpen) return null;

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      await savePreferences(editName, editAvatar);
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto bg-[#201d1a] border border-[#f6f2ea]/15 rounded-t-3xl sm:rounded-2xl shadow-2xl">
        <KitengeBorderStrip />

        <div className="p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#e09f3e]">Player Account</p>
              <h2 id="auth-modal-title" className="text-2xl font-extrabold font-display text-[#f6f2ea]">
                {activeUser ? 'Your Touch Grass Profile' : 'Sign in or Sign up'}
              </h2>
            </div>
            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="Close sign-in dialog"
              className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-[#a89f91] hover:text-[#f6f2ea]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {authError && (
            <p
              role="alert"
              className="p-3.5 rounded-xl bg-[#c83e37]/15 border border-[#c83e37]/50 text-xs text-[#f6f2ea] leading-relaxed"
            >
              {authError}
            </p>
          )}

          {authNotice && (
            <p className="p-3.5 rounded-xl bg-[#2d936c]/15 border border-[#2d936c]/45 text-xs text-[#f6f2ea] leading-relaxed flex items-start gap-2">
              <Check className="w-4 h-4 text-[#2d936c] shrink-0 mt-0.5" />
              <span>{authNotice}</span>
            </p>
          )}

          {!activeUser ? (
            <div className="space-y-5">
              <p className="text-sm text-[#a89f91] leading-relaxed">
                Save your player name and favorite safari emblem across game nights. Joining a room as a guest is always free without an account.
              </p>

              {/* Primary Google Sign-In */}
              <button
                type="button"
                onClick={() => void signInGoogle()}
                disabled={busyProvider !== null}
                className="w-full min-h-[52px] px-4 rounded-xl bg-[#f6f2ea] text-[#13110f] font-bold text-sm flex items-center justify-center gap-3 hover:bg-white transition-colors disabled:opacity-60"
              >
                <GoogleGlyph />
                <span>
                  {busyProvider === 'google' ? 'Opening Google Sign-In...' : 'Continue with Google'}
                </span>
              </button>

              <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-[#a89f91]">
                <div className="h-px flex-1 bg-[#f6f2ea]/10" />
                <span>Or sign up with social media</span>
                <div className="h-px flex-1 bg-[#f6f2ea]/10" />
              </div>

              {/* 3P Social OAuth Providers */}
              <div className="space-y-2.5">
                {socialProviders.map((prov) => {
                  const isBusy = busyProvider === prov.id;
                  return (
                    <button
                      key={prov.id}
                      type="button"
                      onClick={() => void connectSocial(prov.id)}
                      disabled={busyProvider !== null}
                      className="w-full min-h-[48px] px-4 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-[#f6f2ea] font-semibold text-sm flex items-center justify-between gap-3 hover:border-[#e09f3e]/60 transition-colors disabled:opacity-60"
                    >
                      <span className="flex items-center gap-3">
                        <SocialGlyph provider={prov.id} />
                        <span>
                          {isBusy
                            ? `Connecting ${prov.label}...`
                            : `Continue with ${prov.label}`}
                        </span>
                      </span>
                      <span className="text-[11px] text-[#a89f91]">
                        {prov.configured ? 'Ready' : 'Setup needed'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="p-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/10 flex items-start gap-2.5 text-xs text-[#a89f91]">
                <ShieldCheck className="w-4 h-4 text-[#2d936c] shrink-0 mt-0.5" />
                <span>
                  OAuth sign-ins open in a secure popup window and never share passwords with Touch Grass.
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Signed-In Summary Card */}
              <div className="p-4 rounded-2xl bg-[#13110f] border border-[#f6f2ea]/10 flex items-center gap-3.5">
                {activeUser.avatarUrl ? (
                  <img
                    src={activeUser.avatarUrl}
                    alt={activeUser.displayName}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover border border-[#e09f3e]/50 shrink-0"
                  />
                ) : (
                  <AvatarMark avatarId={activeUser.avatarId} size={48} />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2d936c]">
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Signed in with {activeUser.providerLabel}</span>
                  </div>
                  <p className="text-base font-bold text-[#f6f2ea] truncate">
                    {activeUser.displayName}
                  </p>
                  <p className="text-xs text-[#a89f91] truncate">
                    {activeUser.email || activeUser.handle || 'Ready to play'}
                  </p>
                </div>
              </div>

              {/* Player Nickname & Emblem Sync Form */}
              <form onSubmit={handleSavePrefs} className="space-y-4">
                <div>
                  <label htmlFor="profile-nickname" className="block text-xs font-medium text-[#a89f91] mb-1.5">
                    Default Name on TV &amp; Phone
                  </label>
                  <input
                    id="profile-nickname"
                    type="text"
                    required
                    maxLength={18}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="e.g. Wanjiku"
                    className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm text-[#f6f2ea] focus:outline-none focus:border-[#e09f3e]"
                  />
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-medium text-[#a89f91]">
                    Favorite Animal Emblem
                  </span>
                  <div className="grid grid-cols-4 gap-2">
                    {AVATAR_OPTIONS.map((av) => (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setEditAvatar(av.id)}
                        className={`min-h-[54px] p-1.5 rounded-xl border flex flex-col items-center justify-center gap-1 transition-colors ${
                          editAvatar === av.id
                            ? 'bg-[#2a2622] border-[#e09f3e]'
                            : 'bg-[#13110f] border-[#f6f2ea]/10 hover:border-[#f6f2ea]/30'
                        }`}
                      >
                        <AvatarMark avatarId={av.id} size={26} />
                        <span className="text-[10px] text-[#a89f91]">{av.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={savingPrefs}
                    className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-sm hover:bg-[#ebb156] transition-colors disabled:opacity-60"
                  >
                    {savingPrefs
                      ? 'Saving...'
                      : activeUser.canSyncCloudProfile
                      ? 'Save to Cloud Profile'
                      : 'Save Player Profile'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOutAll()}
                    className="min-h-[46px] px-4 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-xs font-semibold text-[#a89f91] hover:text-[#f6f2ea] flex items-center gap-1.5"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign out
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
