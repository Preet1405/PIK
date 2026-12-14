// Global Real-Time Cloud Sync & Firebase Auth configuration (PIK Storefront)
export const DEFAULT_FIREBASE_DB_URL = (
  import.meta.env.VITE_FIREBASE_DB_URL ||
  'https://pik-bags-and-covers-default-rtdb.asia-southeast1.firebasedatabase.app'
).trim().replace(/\/+$/, '');

// Public Firebase Web API Key (publishable client key from Firebase Project Settings -> Web App)
export const DEFAULT_FIREBASE_WEB_API_KEY = (
  import.meta.env.VITE_FIREBASE_WEB_API_KEY ||
  'AIzaSyAQVHqvg7-B_q7dyc0glKVa1yTLdx2HJyE'
).trim();

// Optional Admin Firebase UID override (verified dynamically against Firebase RTDB rules when unset)
export const ADMIN_UID = (import.meta.env.VITE_ADMIN_UID || '').trim();

// Build complete Firebase RTDB security rules JSON using the exact Firebase UID
export function buildFirebaseRulesJson(uid) {
  const safeUid = (uid || '').trim() || 'YOUR_ADMIN_UID';
  return JSON.stringify(
    {
      rules: {
        store: {
          '.read': true,
          '.write': `auth != null && auth.uid == '${safeUid}'`
        },
        orders: {
          '.read': `auth != null && auth.uid == '${safeUid}'`,
          $orderId: {
            '.write': `(!data.exists() && newData.hasChildren(['orderId', 'customer', 'items', 'total', 'createdAt'])) || (auth != null && auth.uid == '${safeUid}')`
          }
        },
        orderTracking: {
          $trackingKey: {
            '.read': true,
            '.write': `(!data.exists() && newData.hasChildren(['orderId', 'status']) && !newData.hasChild('customer')) || (auth != null && auth.uid == '${safeUid}')`
          }
        },
        customers: {
          $uid: {
            '.read': `auth != null && (auth.uid == $uid || auth.uid == '${safeUid}')`,
            '.write': `auth != null && (auth.uid == $uid || auth.uid == '${safeUid}')`
          }
        },
        adminSecrets: {
          '.read': `auth != null && auth.uid == '${safeUid}'`,
          '.write': `auth != null && auth.uid == '${safeUid}'`
        }
      }
    },
    null,
    2
  );
}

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

// Restrict external links to http/https only (blocks javascript: / data: / vbscript:)
export function getSafeHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return '';
  }
  return '';
}
