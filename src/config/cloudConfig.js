// Global Real-Time Cloud Sync & Firebase Auth configuration
export const DEFAULT_FIREBASE_DB_URL = (
  import.meta.env.VITE_FIREBASE_DB_URL ||
  'https://pik-bags-and-covers-default-rtdb.asia-southeast1.firebasedatabase.app'
).trim().replace(/\/+$/, '');

// Public Firebase Web API Key (publishable client key from Firebase Project Settings -> Web App)
export const DEFAULT_FIREBASE_WEB_API_KEY = (
  import.meta.env.VITE_FIREBASE_WEB_API_KEY ||
  'AIzaSyAQVHqvg7-B_q7dyc0glKVa1yTLdx2HJyE'
).trim();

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

export function getFirebaseWebApiKey() {
  if (DEFAULT_FIREBASE_WEB_API_KEY) return DEFAULT_FIREBASE_WEB_API_KEY;
  if (typeof window !== 'undefined') {
    return (localStorage.getItem('pik_firebase_api_key') || '').trim();
  }
  return '';
}
