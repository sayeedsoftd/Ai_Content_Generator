import React, { useState } from 'react';
import { useGoogleLogin, GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../../hooks/useAuth';
import { Button } from './Button';
import { AlertCircle, ExternalLink, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';

interface GoogleLoginButtonProps {
  onSuccess?: (user?: any) => void;
  onError?: (error: any) => void;
  label?: string;
  className?: string;
}

export const GoogleLoginButton: React.FC<GoogleLoginButtonProps> = ({
  onSuccess,
  onError,
  label = 'Continue with Google',
  className = '',
}) => {
  const { loginWithGoogle } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [showConfigHelp, setShowConfigHelp] = useState(false);

  const rawClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const isConfigured = Boolean(
    rawClientId &&
    rawClientId.trim() !== '' &&
    !rawClientId.includes('your_google_client_id') &&
    rawClientId.includes('.apps.googleusercontent.com')
  );

  // Official Google OAuth 2.0 popup trigger
  const triggerGooglePopup = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setIsLoading(true);
      try {
        const loggedInUser = await loginWithGoogle({ access_token: tokenResponse.access_token });
        if (onSuccess) onSuccess(loggedInUser);
      } catch (err: any) {
        if (onError) onError(err);
      } finally {
        setIsLoading(false);
      }
    },
    onError: (errorResponse) => {
      setIsLoading(false);
      toast.error('Google Sign-In was cancelled or closed.');
      if (onError) onError(errorResponse);
    },
  });

  const handleClick = () => {
    if (!isConfigured) {
      setShowConfigHelp(true);
      return;
    }
    setIsLoading(true);
    triggerGooglePopup();
  };

  return (
    <div className="w-full space-y-3">
      {/* Real Google OAuth 2.0 Button */}
      <button
        type="button"
        onClick={handleClick}
        disabled={isLoading}
        className={`w-full flex items-center justify-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-200 glass-card hover:bg-white/10 hover:border-white/20 transition-all duration-200 cursor-pointer disabled:opacity-50 select-none shadow-sm ${className}`}
      >
        {/* Official Google Multicolor Vector */}
        <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.9c2.27-2.09 3.645-5.17 3.645-9.15z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.9-3.05c-1.08.72-2.45 1.16-4.03 1.16-3.1 0-5.72-2.09-6.65-4.9H1.32v3.13C3.33 21.36 7.37 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.35 14.3c-.24-.72-.38-1.49-.38-2.3s.14-1.58.38-2.3V6.57H1.32C.48 8.24 0 10.06 0 12s.48 3.76 1.32 5.43l4.03-3.13z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.33 2.64 1.32 6.57l4.03 3.13c.93-2.81 3.55-4.95 6.65-4.95z"
          />
        </svg>
        <span>{isLoading ? 'Opening Google Sign-In...' : label}</span>
      </button>

      {/* Alternative Official Google Identity Services button when Client ID is configured */}
      {isConfigured && (
        <div className="hidden sm:flex justify-center w-full overflow-hidden rounded-xl">
          <GoogleLogin
            onSuccess={async (credentialResponse) => {
              if (credentialResponse.credential) {
                setIsLoading(true);
                try {
                  const loggedInUser = await loginWithGoogle({ credential: credentialResponse.credential });
                  if (onSuccess) onSuccess(loggedInUser);
                } catch (err: any) {
                  if (onError) onError(err);
                } finally {
                  setIsLoading(false);
                }
              }
            }}
            onError={() => {
              toast.error('Google Sign-In failed.');
            }}
            theme="filled_black"
            shape="pill"
            size="large"
            text="continue_with"
            width="380"
          />
        </div>
      )}

      {/* Real OAuth 2.0 Setup Guide Modal (Displayed only if Google Client ID is unconfigured) */}
      {showConfigHelp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl glass-panel p-6 border border-white/10 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Google OAuth 2.0 Setup</h3>
                <p className="text-xs text-slate-400">Google Cloud Console Integration</p>
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-300 leading-relaxed bg-slate-900/60 p-3.5 rounded-xl border border-white/5 font-mono text-[11px]">
              <p className="text-slate-200 font-semibold mb-1">To enable real Google authentication:</p>
              <ol className="list-decimal list-inside space-y-1 text-slate-400">
                <li>Go to <span className="text-indigo-400">console.cloud.google.com</span> &rarr; APIs & Services &rarr; Credentials</li>
                <li>Create an <strong className="text-white">OAuth 2.0 Client ID</strong> (Web Application)</li>
                <li>Add Authorized JavaScript Origin: <span className="text-emerald-400">http://localhost:5173</span></li>
                <li>Add Authorized Redirect URI: <span className="text-emerald-400">http://localhost:5173</span></li>
                <li>Copy the Client ID into <code className="text-indigo-300">frontend/.env</code>:
                  <div className="p-1.5 bg-black/40 rounded mt-1 text-amber-300">
                    VITE_GOOGLE_CLIENT_ID=your_id.apps.googleusercontent.com
                  </div>
                </li>
                <li>And into <code className="text-indigo-300">backend/.env</code>:
                  <div className="p-1.5 bg-black/40 rounded mt-1 text-amber-300">
                    GOOGLE_CLIENT_ID=your_id.apps.googleusercontent.com
                  </div>
                </li>
              </ol>
            </div>

            <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 p-2.5 rounded-xl border border-emerald-500/20">
              <ShieldCheck className="w-4 h-4 flex-shrink-0" />
              <span>Once configured, Google accounts signed into your browser will be prompted automatically with zero manual entry.</span>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="primary" size="sm" onClick={() => setShowConfigHelp(false)}>
                Got it
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
