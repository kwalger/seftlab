import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  Auth,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
} from 'firebase/auth';
import {
  Firestore,
  getFirestore,
  initializeFirestore,
} from 'firebase/firestore';

/**
 * Firebase web config. These values are public identifiers (they ship in the
 * client bundle anyway); the env vars override them. The fallbacks keep builds
 * that run without the env vars (e.g. Cloudflare preview builds) from failing
 * while prerendering with auth/invalid-api-key.
 */
const PUBLIC_DEFAULTS = {
  apiKey: 'AIzaSyBa_B71uvrjeNOOrR0o7oZ7zgfmcENZJ8o',
  authDomain: 'seftlab.firebaseapp.com',
  projectId: 'seftlab',
  storageBucket: 'seftlab.firebasestorage.app',
  messagingSenderId: '974517930241',
  appId: '1:974517930241:web:c5fa65ead74bf8eb567300',
  measurementId: 'G-NWJ8N9RQK7',
};

const env = (value: string | undefined, fallback: string) => (value || '').trim() || fallback;

function resolveAuthDomain(): string {
  const configuredDomain = env(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, PUBLIC_DEFAULTS.authDomain);
  if (
    typeof window !== 'undefined' &&
    process.env.NEXT_PUBLIC_FIREBASE_USE_SAME_ORIGIN_AUTH === 'true'
  ) {
    const host = window.location?.hostname;
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return window.location.host;
    }
  }
  return configuredDomain;
}

export const firebaseConfig = {
  apiKey: env(process.env.NEXT_PUBLIC_FIREBASE_API_KEY, PUBLIC_DEFAULTS.apiKey),
  authDomain: resolveAuthDomain(),
  projectId: env(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, PUBLIC_DEFAULTS.projectId),
  storageBucket: env(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET, PUBLIC_DEFAULTS.storageBucket),
  messagingSenderId: env(process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID, PUBLIC_DEFAULTS.messagingSenderId),
  appId: env(process.env.NEXT_PUBLIC_FIREBASE_APP_ID, PUBLIC_DEFAULTS.appId),
  measurementId: env(process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID, PUBLIC_DEFAULTS.measurementId),
};

export const app =
  getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function createFirebaseAuth(): Auth {
  if (typeof window === 'undefined') {
    return getAuth(app);
  }
  try {
    return initializeAuth(app, {
      persistence: [
        indexedDBLocalPersistence,
        browserLocalPersistence,
        browserSessionPersistence,
      ],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch {
    return getAuth(app);
  }
}

function createFirestoreDb(): Firestore {
  if (typeof window === 'undefined') {
    return getFirestore(app);
  }
  try {
    return initializeFirestore(app, {
      experimentalAutoDetectLongPolling: true,
    });
  } catch {
    return getFirestore(app);
  }
}

export const auth = createFirebaseAuth();
export const db = createFirestoreDb();

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export default app;
