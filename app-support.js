// Seamless App Support, PWA Install & 1-Click Native Notification Prompt
let deferredPrompt;

const firebaseConfig = {
  apiKey: "AIzaSyBRQU2V576OXBWKq8nHUJMiW0YUsWBgaW4",
  authDomain: "yuvraj-properties.firebaseapp.com",
  projectId: "yuvraj-properties",
  storageBucket: "yuvraj-properties.firebasestorage.app",
  messagingSenderId: "591264229381",
  appId: "1:591264229381:web:3b07a4fdb355c22816d46c"
};

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  setTimeout(() => {
    showAppInstallBanner();
  }, 1500);
});

window.addEventListener('DOMContentLoaded', () => {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/firebase-messaging-sw.js').catch((err) => {
      console.error("SW Registration error:", err);
    });
  }

  if ('Notification' in window && Notification.permission === 'granted') {
    syncFCMTokenSilently();
  } else {
    createNotificationBellTrigger();
  }

  // Force show install banner after 2.5 seconds for high visibility
  setTimeout(() => {
    if (!window.matchMedia('(display-mode: standalone)').matches) {
      showAppInstallBanner();
    }
  }, 2500);
});

function createNotificationBellTrigger() {
  if (document.getElementById('notifBellBtn')) return;
  if ('Notification' in window && Notification.permission === 'granted') return;

  const bell = document.createElement('div');
  bell.id = 'notifBellBtn';
  bell.innerHTML = '🔔';
  bell.title = 'Enable Property Notifications';
  bell.style.cssText = `
    position: fixed;
    bottom: 145px;
    right: 18px;
    width: 48px;
    height: 48px;
    background: #0f172a;
    border: 2px solid #c5a059;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 22px;
    cursor: pointer;
    z-index: 1000;
    box-shadow: 0 4px 16px rgba(0,0,0,0.6);
    transition: transform 0.15s ease;
    user-select: none;
  `;

  bell.onmouseenter = () => bell.style.transform = 'scale(1.08)';
  bell.onmouseleave = () => bell.style.transform = 'scale(1)';
  bell.onclick = (e) => {
    e.stopPropagation();
    requestNativeNotificationPermission();
  };

  document.body.appendChild(bell);
}

async function syncFCMTokenSilently() {
  try {
    const { initializeApp, getApps, getApp } = await import("https://www.gstatic.com/firebasejs/9.17.1/firebase-app.js");
    const { getMessaging, getToken } = await import("https://www.gstatic.com/firebasejs/9.17.1/firebase-messaging.js");
    const { getFirestore, doc, setDoc } = await import("https://www.gstatic.com/firebasejs/9.17.1/firebase-firestore.js");

    const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    const db = getFirestore(app);
    const messaging = getMessaging(app);
    const registration = await navigator.serviceWorker.ready;

    const currentToken = await getToken(messaging, {
      vapidKey: "BEPGAyC_7JG0wEnBZXqdQv9PdIlwhFct3Ia5e-ifYKNyXcXajyq2Ju8eLd9OgQEKG3UDd8J0vRnNBOecisdjtjA",
      serviceWorkerRegistration: registration
    });

    if (currentToken) {
      await setDoc(doc(db, "fcm_tokens", currentToken), {
        token: currentToken,
        lastSeen: new Date(),
        userAgent: navigator.userAgent
      }, { merge: true });
    }
  } catch (err) {
    console.error("Token sync error:", err);
  }
}

async function requestNativeNotificationPermission() {
  if (!('Notification' in window)) {
    alert("Aapka browser notifications support nahi karta.");
    return;
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      const bell = document.getElementById('notifBellBtn');
      if (bell) bell.remove();
      await syncFCMTokenSilently();
    } else if (permission === 'denied') {
      alert("Notification blocked hai. Upar URL bar me Lock (🔒) icon par tap karke 'Allow' karein.");
    }
  } catch (err) {
    console.error("Permission request error:", err);
  }
}

function showAppInstallBanner() {
  if (document.getElementById('pwaInstallBanner')) return;
  if (window.matchMedia('(display-mode: standalone)').matches) return;
  
  // Check if dismissed in last 48 hours
  const dismissedTime = localStorage.getItem('yp_pwa_dismissed');
  if (dismissedTime && (Date.now() - Number(dismissedTime)) < (48 * 60 * 60 * 1000)) {
    return;
  }

  const banner = document.createElement('div');
  banner.id = 'pwaInstallBanner';

  // Responsive, non-intrusive installation banner fixed right above bottom nav bar (64px)
  banner.style.cssText = `
    position: fixed;
    bottom: 64px;
    left: 10px;
    right: 10px;
    max-width: 480px;
    margin: 0 auto;
    background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%);
    border: 1.5px solid #c5a059;
    border-radius: 14px;
    padding: 10px 14px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    box-shadow: 0 10px 30px rgba(0,0,0,0.95);
    z-index: 9999;
    animation: slideUpBanner 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  `;

  banner.innerHTML = `
    <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
      <img src="/android-chrome-192x192.png" alt="Yuvraj App" style="width: 38px; height: 38px; border-radius: 50%; border: 1.5px solid #c5a059; object-fit: cover; flex-shrink: 0;">
      <div style="min-width: 0;">
        <b style="color: #c5a059; font-size: 12px; display: block; text-transform: uppercase; letter-spacing: 0.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">Install Yuvraj App</b>
        <span style="font-size: 10.5px; color: #cbd5e1; font-weight: 500; display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">Instant property alerts &amp; fast access</span>
      </div>
    </div>
    <div style="display: flex; gap: 6px; align-items: center; flex-shrink: 0;">
      <button id="installAppBtn" style="background: #c5a059; color: #020617; border: none; font-weight: 800; font-size: 11px; padding: 7px 12px; border-radius: 6px; cursor: pointer; box-shadow: 0 4px 12px rgba(197,160,89,0.4);">Install</button>
      <button id="closeInstallBannerBtn" aria-label="Dismiss banner" style="background: none; border: none; color: #94a3b8; font-size: 16px; cursor: pointer; padding: 4px 6px; line-height: 1; border-radius: 4px;">✕</button>
    </div>
  `;

  if (!document.getElementById('installBannerStyles')) {
    const style = document.createElement('style');
    style.id = 'installBannerStyles';
    style.innerHTML = `
      @keyframes slideUpBanner {
        from { transform: translateY(100px); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
      }
    `;
    document.head.appendChild(style);
  }

  document.body.appendChild(banner);

  document.getElementById('closeInstallBannerBtn').onclick = () => {
    banner.remove();
    localStorage.setItem('yp_pwa_dismissed', String(Date.now()));
  };

  document.getElementById('installAppBtn').onclick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === 'accepted') {
        banner.remove();
      }
      deferredPrompt = null;
    } else {
      alert('App install karne ke liye browser menu (⋮) me "Add to Home screen" ya "Install App" select karein.');
    }
  };
}
