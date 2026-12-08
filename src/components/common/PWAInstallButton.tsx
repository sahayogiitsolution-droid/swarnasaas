import React, { useState } from 'react';
import { Download, Smartphone, X, Share, MoreVertical } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title="Install Swarna SaaS ERP App"
        className="bg-amber-600 hover:bg-amber-500 text-white px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow transition whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Install App</span>
      </button>

      {showGuideModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-amber-500/30 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-base text-slate-900">
                <Smartphone className="w-5 h-5 text-amber-600" />
                <span>App Install Karein (PWA)</span>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="text-xs text-slate-600 space-y-2 leading-relaxed">
                <p>iPhone / iPad Safari mein install karne ke liye:</p>
                <p className="flex items-center gap-1.5 bg-slate-50 p-2.5 rounded-xl border">
                  <Share className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>1. Niche <b>Share</b> icon par tap karein.</span>
                </p>
                <p className="bg-slate-50 p-2.5 rounded-xl border">
                  2. Scroll karke <b>Add to Home Screen</b> par tap karein.
                </p>
              </div>
            ) : (
              <div className="text-xs text-slate-600 space-y-2 leading-relaxed">
                <p>Chrome / Android / Desktop par install karne ke liye:</p>
                <p className="flex items-center gap-1.5 bg-slate-50 p-2.5 rounded-xl border">
                  <MoreVertical className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>1. Browser ke top-right menu (<b>⋮</b>) par tap karein.</span>
                </p>
                <p className="bg-slate-50 p-2.5 rounded-xl border">
                  2. <b>Install app</b> ya <b>Add to Home screen</b> par click karein — icon home screen par aa jayega!
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full bg-amber-600 hover:bg-amber-700 text-white py-2.5 rounded-xl text-xs font-bold transition"
            >
              Samajh Gaya
            </button>
          </div>
        </div>
      )}
    </>
  );
};
