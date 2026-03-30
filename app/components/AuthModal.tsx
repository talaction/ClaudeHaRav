"use client";

import { signIn } from "next-auth/react";

interface AuthModalProps {
  onClose: () => void;
}

export default function AuthModal({ onClose }: AuthModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-sepia/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative sefer-frame bg-page p-8 max-w-md w-full mx-4 animate-fade-up text-center">
        {/* Top ornament */}
        <div className="ornament-sep justify-center mb-5">
          <span className="text-gold text-lg">&#10070;</span>
        </div>

        <h2 className="text-gold-dark font-bold text-xl mb-2">
          הצטרף כדי להמשיך לשאול
        </h2>
        <p className="text-sepia-muted text-sm mb-6 leading-relaxed">
          שאלת שתי שאלות חינם.
          <br />
          התחבר כדי להמשיך לשאול את קלוד הרב.
        </p>

        {/* Google Sign In */}
        <button
          onClick={() => signIn("google", { callbackUrl: "/" })}
          className="w-full flex items-center justify-center gap-3 bg-white border border-frame rounded-md px-6 py-3 text-sepia hover:border-gold-pale hover:shadow-[0_2px_8px_rgba(184,150,46,0.1)] transition-all"
        >
          <svg viewBox="0 0 24 24" width="20" height="20">
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
          <span className="font-bold text-sm">התחבר עם Google</span>
        </button>

        {/* Bottom ornament */}
        <div className="ornament-sep justify-center mt-6">
          <span className="text-sepia-faint text-[10px]">&#10070;</span>
        </div>

        <p className="text-sepia-faint text-[11px] mt-3">
          בהתחברות אתה מסכים לתנאי השימוש
        </p>
      </div>
    </div>
  );
}
