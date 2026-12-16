'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Download } from 'lucide-react';

interface InstallPrompt extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const InstallContext = createContext({ installed: false, canPrompt: false, install: async () => false });

export function InstallProvider({ children }: { children: ReactNode }) {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)');
    const update = () => setInstalled(standalone.matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    const registerPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
    };
    const finish = () => { setPrompt(null); setInstalled(true); };
    update();
    standalone.addEventListener('change', update);
    window.addEventListener('beforeinstallprompt', registerPrompt);
    window.addEventListener('appinstalled', finish);
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js').catch(error => console.warn('App installation service worker unavailable.', error));
    }
    return () => {
      standalone.removeEventListener('change', update);
      window.removeEventListener('beforeinstallprompt', registerPrompt);
      window.removeEventListener('appinstalled', finish);
    };
  }, []);

  async function install() {
    if (!prompt) return false;
    setPrompt(null);
    try {
      const { outcome } = await prompt.prompt();
      if (outcome === 'accepted') setInstalled(true);
      return true;
    } catch { return false; }
  }

  return <InstallContext.Provider value={{ installed, canPrompt: !!prompt, install }}>{children}</InstallContext.Provider>;
}

export function InstallApp() {
  const { installed, canPrompt, install } = useContext(InstallContext);
  const [showHelp, setShowHelp] = useState(false);

  if (installed) return null;
  return <div className="install-app">
    <button type="button" className="secondary" aria-expanded={!canPrompt ? showHelp : undefined}
      onClick={async () => {
        if (canPrompt && await install()) return;
        setShowHelp(!showHelp);
      }}>
      <Download size={16} aria-hidden="true" /> Install app
    </button>
    {showHelp && <div className="install-help">
      <p><strong>Android</strong> · Chrome menu → Add to Home screen → Install app</p>
      <p><strong>iPhone or iPad</strong> · Safari → Share → Add to Home Screen</p>
      <p><strong>Desktop</strong> · Use the install icon in Chrome or Edge, or Safari → File → Add to Dock.</p>
    </div>}
  </div>;
}
