// Global Real-Time Cloud Sync configuration
// To enable instant worldwide real-time updates (India + abroad) on sachinnov.com:
// 1. Create a free Firebase project at https://console.firebase.google.com
// 2. Enable Realtime Database (Start in test mode or allow public read / auth write)
// 3. Copy your database URL (e.g. https://your-app-default-rtdb.firebaseio.com)
// 4. Paste it below or set VITE_FIREBASE_DB_URL in .env / GitHub Actions secrets

export const DEFAULT_FIREBASE_DB_URL = (
  import.meta.env.VITE_FIREBASE_DB_URL ||
  'https://pik-bags-and-covers-default-rtdb.asia-southeast1.firebasedatabase.app'
).trim().replace(/\/+$/, '');

export const GITHUB_REPO = 'Preet1405/PIK';
export const GITHUB_BRANCH = 'main';

export function getFirebaseDbUrl() {
  if (DEFAULT_FIREBASE_DB_URL) return DEFAULT_FIREBASE_DB_URL;
  if (typeof window !== 'undefined') {
    const localOverride = (localStorage.getItem('pik_firebase_db_url') || '').trim().replace(/\/+$/, '');
    if (localOverride && localOverride.startsWith('https://')) {
      return localOverride;
    }
  }
  return '';
}
