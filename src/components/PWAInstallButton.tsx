import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../lib/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'footer' | 'panel';
}

export function PWAInstallButton({ variant = 'footer' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else {
      setShowGuide(true);
    }
  };

  const buttonClass =
    variant === 'panel'
      ? 'h-9 px-3.5 rounded-lg bg-[#1B4D3E] hover:bg-[#153E32] dark:bg-[#2F7D63] dark:hover:bg-[#3A9174] text-white text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer'
      : 'hover:text-[#111827] dark:hover:text-[#F3F4F6] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer';

  const label = isInstallable
    ? 'Install app'
    : isIOS
      ? 'Add to Home Screen'
      : 'Install on phone';

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClass}>
        {isInstallable ? (
          <Download className="w-3.5 h-3.5" />
        ) : (
          <Smartphone className="w-3.5 h-3.5" />
        )}
        {label}
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#141921] border border-[#E5E7EB] dark:border-[#242C38] p-6 shadow-xl text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="install-guide-title"
                  className="text-base font-semibold text-[#111827] dark:text-[#F3F4F6]"
                >
                  Install Cadence on your device
                </h2>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">
                  Runs offline in its own full-screen window from your home screen.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#111827] dark:hover:text-[#F3F4F6] hover:bg-[#F3F4F6] dark:hover:bg-[#1E2530] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-[#374151] dark:text-[#D1D5DB] list-decimal list-inside">
                <li>Open this link in Safari on your iPhone or iPad.</li>
                <li>Tap the Share button in the browser toolbar.</li>
                <li>Scroll down and tap Add to Home Screen.</li>
                <li>Tap Add in the top-right corner.</li>
              </ol>
            ) : (
              <div className="mt-4 space-y-4 text-sm text-[#374151] dark:text-[#D1D5DB]">
                <div>
                  <p className="text-xs font-medium text-[#111827] dark:text-[#F3F4F6] mb-1">
                    Android (Chrome / Edge)
                  </p>
                  <ol className="space-y-1.5 text-xs text-[#4B5563] dark:text-[#9CA3AF] list-decimal list-inside">
                    <li>Open Cadence in Chrome using the shared link.</li>
                    <li>Tap the three-dot menu in the top-right corner.</li>
                    <li>Select Install app or Add to Home screen.</li>
                  </ol>
                </div>
                <div className="pt-3 border-t border-[#ECEEF1] dark:border-[#222933]">
                  <p className="text-xs font-medium text-[#111827] dark:text-[#F3F4F6] mb-1">
                    Need an Android APK file?
                  </p>
                  <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
                    This app is a web app (PWA), so you can install it directly without an APK. If you need a standalone `.apk` package, paste your public app URL into a Trusted Web Activity packager such as PWABuilder (`pwabuilder.com`).
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full h-10 rounded-lg bg-[#1B4D3E] hover:bg-[#153E32] dark:bg-[#2F7D63] dark:hover:bg-[#3A9174] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
}
