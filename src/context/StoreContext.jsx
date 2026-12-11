import { useState, useEffect, useRef, useCallback } from 'react';
import { StoreContext } from './storeContextValue';
import { DEFAULT_CATEGORIES, DEFAULT_PRODUCTS, DEFAULT_SETTINGS } from './storeDefaults';
import { getFirebaseDbUrl, getFirebaseWebApiKey, GITHUB_REPO, GITHUB_BRANCH } from '../config/cloudConfig';

// BroadcastChannel for instant 0ms tab-to-tab sync on the same device
const syncChannel = typeof window !== 'undefined' && 'BroadcastChannel' in window
  ? new BroadcastChannel('pik_store_channel')
  : null;

let toastTimer = null;
const showToast = (message) => {
  if (typeof document === 'undefined') return;
  let toast = document.getElementById('pik-toast-notification');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'pik-toast-notification';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.className = 'show';
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    if (toast) toast.className = '';
  }, 4500);
};

// Sanitize & normalize product image arrays before saving/syncing
const MAX_B64_CHARS = 600000; // ~450KB per compressed photo
const sanitizeProducts = (productList) => {
  if (!Array.isArray(productList)) return [];
  return productList.map((product) => {
    const rawUrls = Array.isArray(product.imageUrls) && product.imageUrls.length > 0
      ? product.imageUrls
      : (product.imageUrl ? [product.imageUrl] : []);

    const cleanUrls = rawUrls
      .map((url) => {
        if (!url || typeof url !== 'string') return null;
        const trimmed = url.trim();
        if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('//')) {
          return trimmed;
        }
        if (trimmed.startsWith('data:image/') && trimmed.length <= MAX_B64_CHARS) {
          return trimmed;
        }
        return null;
      })
      .filter(Boolean);

    const safeImageUrl = cleanUrls[0] || '';
    return {
      ...product,
      price: Number(product.price) || 0,
      inStock: product.inStock !== false,
      imageUrl: safeImageUrl,
      imageUrls: cleanUrls
    };
  });
};

const isValidCloudPayload = (data) => {
  return Boolean(
    data &&
    typeof data === 'object' &&
    typeof data.v === 'number' &&
    (data.products === undefined || Array.isArray(data.products))
  );
};

const safeParseJson = (raw, fallback) => {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

const safeSetStorage = (key, value) => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (err) {
    console.warn(`[PIK Storage] Could not cache ${key} locally:`, err);
    return false;
  }
};

// Never persist or expose admin credentials in public settings JSON
const stripPrivateSettings = (sets) => {
  if (!sets || typeof sets !== 'object') return {};
  const cleaned = { ...sets };
  delete cleaned.adminPasscode;
  return cleaned;
};

const FALLBACK_ADMIN_HASH = 'c2e182f4f2da2c31f9b1e1793136342e32f713afb5c375e1641f6a1dadc45fb7';

const sha256Hex = async (text) => {
  if (typeof crypto === 'undefined' || !crypto.subtle) return '';
  const data = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
};

export const StoreProvider = ({ children }) => {
  const [categories, setCategories] = useState(() => {
    const parsed = safeParseJson(localStorage.getItem('pik_categories'), null);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_CATEGORIES;
  });

  const [products, setProducts] = useState(() => {
    const parsed = safeParseJson(localStorage.getItem('pik_products'), null);
    if (Array.isArray(parsed)) return parsed;
    return getFirebaseDbUrl() ? [] : DEFAULT_PRODUCTS;
  });

  const [isInitialLoading, setIsInitialLoading] = useState(() => {
    return Boolean(getFirebaseDbUrl() && !localStorage.getItem('pik_products'));
  });

  const [settings, setSettings] = useState(() => {
    const parsed = safeParseJson(localStorage.getItem('pik_settings'), null);
    return parsed && typeof parsed === 'object'
      ? { ...DEFAULT_SETTINGS, ...stripPrivateSettings(parsed) }
      : DEFAULT_SETTINGS;
  });

  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(() => {
    if (sessionStorage.getItem('pik_admin_logged') !== 'true') return false;
    if (getFirebaseWebApiKey() && !sessionStorage.getItem('pik_fb_id_token')) return false;
    return true;
  });
  const [adminEmail, setAdminEmail] = useState(() => sessionStorage.getItem('pik_fb_email') || '');
  const loginFailuresRef = useRef({ count: 0, lockedUntil: 0 });

  const [isSyncing, setIsSyncing] = useState(false);
  const [cloudStatus, setCloudStatus] = useState(() => (getFirebaseDbUrl() ? 'connecting' : 'not_configured'));
  const [cloudError, setCloudError] = useState('');
  const [pendingSync, setPendingSync] = useState(false);
  const [dbUrlVersion, setDbUrlVersion] = useState(0);

  // Refs always hold latest state to eliminate stale closures during async sync & SSE callbacks
  const productsRef = useRef(products);
  const categoriesRef = useRef(categories);
  const settingsRef = useRef(settings);
  const lastSyncVersionRef = useRef(
    localStorage.getItem('pik_products')
      ? (parseInt(localStorage.getItem('pik_synced_cloud_v') || localStorage.getItem('pik_last_local_update') || '0', 10) || 0)
      : 0
  );
  const hasPendingLocalWriteRef = useRef(
    localStorage.getItem('pik_pending_sync') === 'true'
  );
  const inFlightFetchRef = useRef(null);

  useEffect(() => {
    productsRef.current = products;
    safeSetStorage('pik_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    categoriesRef.current = categories;
    safeSetStorage('pik_categories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    settingsRef.current = settings;
    safeSetStorage('pik_settings', JSON.stringify(settings));
  }, [settings]);

  const applyRemoteSnapshot = useCallback((cloudData, forceApply = false) => {
    if (!isValidCloudPayload(cloudData)) return false;

    // If this device has unpushed local admin edits, only overwrite if remote is strictly newer
    if (!forceApply && hasPendingLocalWriteRef.current && cloudData.v <= lastSyncVersionRef.current) {
      return false;
    }

    // If already applied this exact cloud version, skip redundant state updates
    if (!forceApply && cloudData.v === lastSyncVersionRef.current) {
      return false;
    }

    lastSyncVersionRef.current = cloudData.v;
    hasPendingLocalWriteRef.current = false;
    localStorage.removeItem('pik_pending_sync');

    // Note: Firebase RTDB omits empty arrays ([]), so undefined products means an empty catalog []
    const incomingProducts = Array.isArray(cloudData.products) ? cloudData.products : [];
    const cleanProds = sanitizeProducts(incomingProducts);
    productsRef.current = cleanProds;
    setProducts(cleanProds);

    const cachedOk = safeSetStorage('pik_products', JSON.stringify(cleanProds));
    if (cachedOk) {
      safeSetStorage('pik_synced_cloud_v', String(cloudData.v));
      safeSetStorage('pik_last_local_update', String(cloudData.v));
    } else {
      // Avoid stale version mismatch when large base64 payloads exceed 5MB localStorage quota
      localStorage.removeItem('pik_products');
      localStorage.removeItem('pik_synced_cloud_v');
    }

    if (Array.isArray(cloudData.categories) && cloudData.categories.length > 0) {
      categoriesRef.current = cloudData.categories;
      setCategories(cloudData.categories);
    }

    if (cloudData.settings && typeof cloudData.settings === 'object') {
      const mergedSettings = { ...settingsRef.current, ...stripPrivateSettings(cloudData.settings) };
      settingsRef.current = mergedSettings;
      setSettings(mergedSettings);
    }

    setIsInitialLoading(false);
    setPendingSync(false);
    return true;
  }, []);

  const buildPayload = useCallback((prods, cats, sets, version) => ({
    v: version,
    products: sanitizeProducts(prods),
    categories: cats,
    settings: stripPrivateSettings(sets)
  }), []);

  const getValidFirebaseIdToken = useCallback(async () => {
    const apiKey = getFirebaseWebApiKey();
    if (!apiKey) return '';
    const idToken = sessionStorage.getItem('pik_fb_id_token') || '';
    const refreshToken = sessionStorage.getItem('pik_fb_refresh_token') || '';
    const expiresAt = parseInt(sessionStorage.getItem('pik_fb_expires_at') || '0', 10) || 0;

    if (idToken && Date.now() < expiresAt - 60000) {
      return idToken;
    }
    if (!refreshToken) return idToken;

    try {
      const res = await fetch(`https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(refreshToken)}`
      });
      if (!res.ok) return '';
      const data = await res.json();
      if (data.id_token) {
        sessionStorage.setItem('pik_fb_id_token', data.id_token);
        if (data.refresh_token) sessionStorage.setItem('pik_fb_refresh_token', data.refresh_token);
        sessionStorage.setItem('pik_fb_expires_at', String(Date.now() + (Number(data.expires_in) || 3600) * 1000));
        return data.id_token;
      }
    } catch {
      return '';
    }
    return '';
  }, []);

  const broadcastLocally = useCallback((payload) => {
    if (!syncChannel) return;
    try {
      syncChannel.postMessage({ type: 'PIK_STORE_UPDATE', payload });
    } catch {
      // Ignore BroadcastChannel serialization errors
    }
  }, []);

  // Write store state to Firebase Realtime Database (and broadcast locally)
  const pushStateToCloud = useCallback(async (newProducts, newCategories, newSettings, explicitVersion) => {
    const prods = newProducts !== undefined ? newProducts : productsRef.current;
    const cats = newCategories !== undefined ? newCategories : categoriesRef.current;
    const sets = newSettings !== undefined ? newSettings : settingsRef.current;
    const version = explicitVersion || Math.max(Date.now(), lastSyncVersionRef.current + 1);

    lastSyncVersionRef.current = version;
    safeSetStorage('pik_last_local_update', String(version));
    hasPendingLocalWriteRef.current = true;
    safeSetStorage('pik_pending_sync', 'true');

    const payload = buildPayload(prods, cats, sets, version);
    broadcastLocally(payload);

    const dbUrl = getFirebaseDbUrl();
    if (!dbUrl) {
      setCloudStatus('not_configured');
      setCloudError('Global Real-Time Cloud DB URL is not configured.');
      setPendingSync(true);
      return { ok: false, reason: 'not_configured' };
    }

    setIsSyncing(true);
    try {
      const idToken = await getValidFirebaseIdToken();
      const writeUrl = idToken
        ? `${dbUrl}/store.json?auth=${encodeURIComponent(idToken)}`
        : `${dbUrl}/store.json`;
      const res = await fetch(writeUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        let reason = `Cloud server error (${res.status})${errText ? `: ${errText.slice(0, 120)}` : ''}`;
        if (res.status === 401) {
          if (!idToken && getFirebaseWebApiKey()) {
            setIsAdminLoggedIn(false);
            sessionStorage.removeItem('pik_admin_logged');
            reason = 'Session expired — please sign in with your Firebase Admin Email & Password.';
          } else {
            const uid = sessionStorage.getItem('pik_fb_uid') || 'YOUR_ADMIN_UID';
            reason = `Permission denied (401). Check Firebase Rules: ".write": "auth != null && auth.uid == '${uid}'"`;
          }
        }
        setCloudStatus('error');
        setCloudError(reason);
        setPendingSync(true);
        return { ok: false, reason };
      }

      hasPendingLocalWriteRef.current = false;
      localStorage.removeItem('pik_pending_sync');
      safeSetStorage('pik_synced_cloud_v', String(version));
      setCloudStatus('connected');
      setCloudError('');
      setPendingSync(false);
      return { ok: true };
    } catch (err) {
      const reason = err?.message || 'Network error while saving to cloud.';
      setCloudStatus('error');
      setCloudError(reason);
      setPendingSync(true);
      return { ok: false, reason };
    } finally {
      setIsSyncing(false);
    }
  }, [buildPayload, broadcastLocally, getValidFirebaseIdToken]);

  // Fetch latest store snapshot from Firebase RTDB (15-byte version check first to avoid redundant multi-MB downloads)
  const fetchCloudData = useCallback(async (silent = false, forceFull = false) => {
    if (silent && typeof document !== 'undefined' && document.hidden) {
      return true;
    }

    if (inFlightFetchRef.current) {
      return inFlightFetchRef.current;
    }

    const dbUrl = getFirebaseDbUrl();
    if (!silent) setIsSyncing(true);

    const runFetch = (async () => {
      try {
        if (dbUrl) {
          const hasCachedProducts = Boolean(localStorage.getItem('pik_products'));
          if (!forceFull && !hasPendingLocalWriteRef.current && lastSyncVersionRef.current > 0 && hasCachedProducts) {
            try {
              const vRes = await fetch(`${dbUrl}/store/v.json?t=${Date.now()}`, { cache: 'no-store' });
              if (vRes.ok) {
                const remoteV = await vRes.json();
                if (typeof remoteV === 'number' && remoteV === lastSyncVersionRef.current) {
                  setCloudStatus('connected');
                  setCloudError('');
                  setIsInitialLoading(false);
                  return true;
                }
              }
            } catch {
              // Fall through to full fetch
            }
          }

          const res = await fetch(`${dbUrl}/store.json?t=${Date.now()}`, { cache: 'no-store' });
          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }
          const cloudData = await res.json();

          if (isValidCloudPayload(cloudData)) {
            const canWrite = !getFirebaseWebApiKey() || Boolean(sessionStorage.getItem('pik_fb_id_token'));
            if (hasPendingLocalWriteRef.current && lastSyncVersionRef.current > cloudData.v && !silent && canWrite) {
              await pushStateToCloud(
                productsRef.current,
                categoriesRef.current,
                settingsRef.current,
                lastSyncVersionRef.current
              );
            } else {
              applyRemoteSnapshot(cloudData, !silent || !hasCachedProducts);
            }
            setCloudStatus('connected');
            setCloudError('');
            setIsInitialLoading(false);
            return true;
          }

          // Firebase DB exists but /store.json is empty (first-time initialization)
          if (cloudData === null) {
            if (!silent) {
              const seedResult = await pushStateToCloud(
                productsRef.current,
                categoriesRef.current,
                settingsRef.current
              );
              setIsInitialLoading(false);
              return seedResult.ok;
            }
            setCloudStatus('connected');
            setCloudError('');
            setIsInitialLoading(false);
            return true;
          }
        } else {
          setCloudStatus('not_configured');
          setCloudError('');
          const hasLocalEdits = Boolean(localStorage.getItem('pik_last_local_update'));
          if (!hasLocalEdits) {
            const sources = [
              `https://raw.githubusercontent.com/${GITHUB_REPO}/${GITHUB_BRANCH}/public/data/store.json?t=${Date.now()}`,
              `/data/store.json?t=${Date.now()}`
            ];
            for (const url of sources) {
              try {
                const res = await fetch(url, { cache: 'no-store' });
                if (res.ok) {
                  const seedData = await res.json();
                  if (isValidCloudPayload(seedData)) {
                    applyRemoteSnapshot(seedData);
                    break;
                  }
                }
              } catch {
                // Try next fallback seed
              }
            }
          }
          setIsInitialLoading(false);
          return true;
        }
        setIsInitialLoading(false);
        return true;
      } catch (err) {
        setCloudStatus('error');
        setCloudError(err?.message || 'Unable to reach cloud database.');
        setIsInitialLoading(false);
        return false;
      } finally {
        if (!silent) setIsSyncing(false);
        inFlightFetchRef.current = null;
      }
    })();

    inFlightFetchRef.current = runFetch;
    return runFetch;
  }, [applyRemoteSnapshot, pushStateToCloud]);

  // Real-time subscription via lightweight 15-byte Firebase SSE (/store/v.json) + focus/online sync
  useEffect(() => {
    let isCancelled = false;
    let eventSource = null;
    let fallbackPollId = null;
    let reconnectTimer = null;

    const dbUrl = getFirebaseDbUrl();

    // Initial async sync (never calls setState synchronously in effect body)
    Promise.resolve().then(() => {
      if (!isCancelled) {
        fetchCloudData(false);
      }
    });

    const connectEventStream = () => {
      if (isCancelled || !dbUrl || typeof EventSource === 'undefined') return;
      if (eventSource) {
        eventSource.close();
        eventSource = null;
      }

      try {
        // Subscribe only to the 15-byte version number so initial load never downloads store.json twice
        eventSource = new EventSource(`${dbUrl}/store/v.json`);

        const handleSseVersion = (event) => {
          if (isCancelled || !event?.data) return;
          try {
            const parsed = JSON.parse(event.data);
            const remoteV = typeof parsed?.data === 'number' ? parsed.data : null;
            if (remoteV !== null && remoteV !== lastSyncVersionRef.current) {
              fetchCloudData(true, true);
            }
          } catch {
            // Ignore malformed keep-alive frames
          }
        };

        eventSource.addEventListener('put', handleSseVersion);
        eventSource.addEventListener('patch', handleSseVersion);
        eventSource.addEventListener('open', () => {
          if (!isCancelled) {
            setCloudStatus('connected');
            setCloudError('');
          }
        });
        eventSource.onerror = () => {
          if (isCancelled) return;
          if (eventSource) {
            eventSource.close();
            eventSource = null;
          }
          // Reconnect after 5s if tab is active
          if (reconnectTimer) clearTimeout(reconnectTimer);
          reconnectTimer = setTimeout(() => {
            if (!isCancelled && !document.hidden) {
              fetchCloudData(true);
              connectEventStream();
            }
          }, 5000);
        };
      } catch {
        // Fallback polling will cover environments without EventSource
      }
    };

    if (dbUrl) {
      connectEventStream();
      // Safety net background check every 15s (only while tab is visible)
      fallbackPollId = setInterval(() => {
        if (!document.hidden) {
          fetchCloudData(true);
        }
      }, 15000);
    }

    const handleVisibilityOrFocus = () => {
      if (!document.hidden) {
        fetchCloudData(true);
        if (dbUrl && !eventSource) {
          connectEventStream();
        }
      }
    };

    const handleOnline = () => {
      fetchCloudData(true);
      if (dbUrl && !eventSource) {
        connectEventStream();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('online', handleOnline);

    let channelListener = null;
    if (syncChannel) {
      channelListener = (e) => {
        if (e.data && e.data.type === 'PIK_STORE_UPDATE' && e.data.payload) {
          applyRemoteSnapshot(e.data.payload);
        }
      };
      syncChannel.addEventListener('message', channelListener);
    }

    return () => {
      isCancelled = true;
      if (eventSource) eventSource.close();
      if (fallbackPollId) clearInterval(fallbackPollId);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('online', handleOnline);
      if (syncChannel && channelListener) {
        syncChannel.removeEventListener('message', channelListener);
      }
    };
  }, [dbUrlVersion, fetchCloudData, applyRemoteSnapshot]);

  // Cross-tab localStorage fallback listener
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'pik_products' && e.newValue) {
        const parsed = safeParseJson(e.newValue, null);
        if (Array.isArray(parsed)) {
          productsRef.current = parsed;
          setProducts(parsed);
        }
      }
      if (e.key === 'pik_categories' && e.newValue) {
        const parsed = safeParseJson(e.newValue, null);
        if (Array.isArray(parsed)) {
          categoriesRef.current = parsed;
          setCategories(parsed);
        }
      }
      if (e.key === 'pik_settings' && e.newValue) {
        const parsed = safeParseJson(e.newValue, null);
        if (parsed && typeof parsed === 'object') {
          settingsRef.current = parsed;
          setSettings(parsed);
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const reconnectCloud = useCallback(() => {
    setDbUrlVersion((v) => v + 1);
  }, []);

  const retryCloudSync = useCallback(async () => {
    const res = await pushStateToCloud(
      productsRef.current,
      categoriesRef.current,
      settingsRef.current
    );
    if (res.ok) {
      showToast('✓ Synced live to all devices worldwide!');
    } else if (res.reason === 'not_configured') {
      showToast('Configure Global Cloud DB URL in Settings to sync across devices.');
    } else {
      showToast(`Cloud sync failed: ${res.reason}`);
    }
    return res.ok;
  }, [pushStateToCloud]);

  // Optional backup commit of public/data/store.json to GitHub repo
  const publishBackupToGitHub = useCallback(async (token) => {
    if (!token) {
      showToast('Please enter your GitHub Token in Settings first.');
      return { ok: false, reason: 'missing_token' };
    }
    const apiUrl = `https://api.github.com/repos/${GITHUB_REPO}/contents/public/data/store.json`;
    const payload = buildPayload(
      productsRef.current,
      categoriesRef.current,
      settingsRef.current,
      Math.max(Date.now(), lastSyncVersionRef.current)
    );
    const jsonString = JSON.stringify(payload, null, 2);
    const base64Content = btoa(unescape(encodeURIComponent(jsonString)));

    try {
      let sha = undefined;
      const getRes = await fetch(`${apiUrl}?ref=${GITHUB_BRANCH}`, {
        headers: {
          Authorization: `token ${token}`,
          Accept: 'application/vnd.github.v3+json'
        }
      });
      if (getRes.ok) {
        const existing = await getRes.json();
        sha = existing.sha;
      }

      const putRes = await fetch(apiUrl, {
        method: 'PUT',
        headers: {
          Authorization: `token ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/vnd.github.v3+json'
        },
        body: JSON.stringify({
          message: 'chore: publish store catalog backup',
          content: base64Content,
          branch: GITHUB_BRANCH,
          ...(sha ? { sha } : {})
        })
      });

      if (!putRes.ok) {
        const msg = await putRes.text().catch(() => '');
        showToast(`GitHub backup failed (${putRes.status}).`);
        return { ok: false, reason: msg || `HTTP ${putRes.status}` };
      }

      showToast('✓ Catalog published to GitHub website repository!');
      return { ok: true };
    } catch (err) {
      showToast('GitHub backup error: ' + (err?.message || 'Network error'));
      return { ok: false, reason: err?.message || 'Network error' };
    }
  }, [buildPayload]);

  // ──────────────────────────────────────────────
  // Product CRUD
  // ──────────────────────────────────────────────

  const addProduct = async (product) => {
    const cleanUrls = Array.isArray(product.imageUrls)
      ? product.imageUrls.filter(Boolean)
      : (product.imageUrl ? [product.imageUrl] : []);
    const newProduct = {
      ...product,
      id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      price: Number(product.price) || 0,
      imageUrl: cleanUrls[0] || product.imageUrl || '',
      imageUrls: cleanUrls,
      inStock: product.inStock !== false
    };

    const updatedList = sanitizeProducts([newProduct, ...productsRef.current]);
    productsRef.current = updatedList;
    setProducts(updatedList);
    safeSetStorage('pik_products', JSON.stringify(updatedList));

    const result = await pushStateToCloud(updatedList, categoriesRef.current, settingsRef.current);
    if (result.ok) {
      showToast('✓ Product added & synced live!');
    } else if (result.reason === 'not_configured') {
      showToast('✓ Saved on this device (set up Cloud DB for global sync).');
    } else {
      showToast(`Saved locally, but cloud sync failed: ${result.reason}`);
    }
    return true;
  };

  const updateProduct = async (updatedProduct) => {
    const cleanUrls = Array.isArray(updatedProduct.imageUrls)
      ? updatedProduct.imageUrls.filter(Boolean)
      : (updatedProduct.imageUrl ? [updatedProduct.imageUrl] : []);

    const normalized = {
      ...updatedProduct,
      price: Number(updatedProduct.price) || 0,
      imageUrl: cleanUrls[0] || '',
      imageUrls: cleanUrls,
      inStock: updatedProduct.inStock !== false
    };

    const updatedList = sanitizeProducts(
      productsRef.current.map((p) => (p.id === normalized.id ? normalized : p))
    );
    productsRef.current = updatedList;
    setProducts(updatedList);
    safeSetStorage('pik_products', JSON.stringify(updatedList));

    const result = await pushStateToCloud(updatedList, categoriesRef.current, settingsRef.current);
    if (result.ok) {
      showToast('✓ Product updated & synced live!');
    } else if (result.reason === 'not_configured') {
      showToast('✓ Updated on this device (set up Cloud DB for global sync).');
    } else {
      showToast(`Updated locally, but cloud sync failed: ${result.reason}`);
    }
    return true;
  };

  const deleteProduct = async (id) => {
    const updatedList = productsRef.current.filter((p) => p.id !== id);
    productsRef.current = updatedList;
    setProducts(updatedList);
    safeSetStorage('pik_products', JSON.stringify(updatedList));

    const result = await pushStateToCloud(updatedList, categoriesRef.current, settingsRef.current);
    if (result.ok) {
      showToast('✓ Product deleted & synced live!');
    } else if (result.reason === 'not_configured') {
      showToast('✓ Deleted on this device (set up Cloud DB for global sync).');
    } else {
      showToast(`Deleted locally, but cloud sync failed: ${result.reason}`);
    }
    return true;
  };

  // ──────────────────────────────────────────────
  // Category CRUD
  // ──────────────────────────────────────────────

  const addCategory = async (categoryName) => {
    const cleanedName = categoryName.trim();
    if (!cleanedName) return false;
    if (categoriesRef.current.includes(cleanedName)) return false;

    const updatedList = [...categoriesRef.current, cleanedName];
    categoriesRef.current = updatedList;
    setCategories(updatedList);
    localStorage.setItem('pik_categories', JSON.stringify(updatedList));

    const result = await pushStateToCloud(productsRef.current, updatedList, settingsRef.current);
    if (result.ok) showToast('✓ Category added & synced live!');
    return true;
  };

  const renameCategory = async (oldName, newName) => {
    const cleanedNewName = newName.trim();
    if (!cleanedNewName || oldName === cleanedNewName) return false;

    const updatedCats = categoriesRef.current.map((cat) => (cat === oldName ? cleanedNewName : cat));
    categoriesRef.current = updatedCats;
    setCategories(updatedCats);
    localStorage.setItem('pik_categories', JSON.stringify(updatedCats));

    const updatedProds = productsRef.current.map((prod) =>
      prod.category === oldName ? { ...prod, category: cleanedNewName } : prod
    );
    productsRef.current = updatedProds;
    setProducts(updatedProds);
    localStorage.setItem('pik_products', JSON.stringify(updatedProds));

    const result = await pushStateToCloud(updatedProds, updatedCats, settingsRef.current);
    if (result.ok) showToast('✓ Category renamed & synced live!');
    return true;
  };

  const deleteCategory = async (categoryName) => {
    const updatedCats = categoriesRef.current.filter((cat) => cat !== categoryName);
    categoriesRef.current = updatedCats;
    setCategories(updatedCats);
    localStorage.setItem('pik_categories', JSON.stringify(updatedCats));

    const defaultCat = updatedCats[0] || 'Uncategorized';
    const updatedProds = productsRef.current.map((prod) =>
      prod.category === categoryName
        ? { ...prod, category: defaultCat }
        : prod
    );
    productsRef.current = updatedProds;
    setProducts(updatedProds);
    localStorage.setItem('pik_products', JSON.stringify(updatedProds));

    const result = await pushStateToCloud(updatedProds, updatedCats, settingsRef.current);
    if (result.ok) showToast('✓ Category deleted & synced live!');
    return true;
  };

  // ──────────────────────────────────────────────
  // Settings
  // ──────────────────────────────────────────────

  const updateSettings = async (newSettings) => {
    const updated = stripPrivateSettings({ ...settingsRef.current, ...newSettings });
    settingsRef.current = updated;
    setSettings(updated);
    safeSetStorage('pik_settings', JSON.stringify(updated));

    const result = await pushStateToCloud(productsRef.current, categoriesRef.current, updated);
    if (result.ok) {
      showToast('✓ Settings saved & synced live!');
    } else if (result.reason === 'not_configured') {
      showToast('✓ Settings saved on this device.');
    } else {
      showToast(`Settings saved locally, but cloud sync failed: ${result.reason}`);
    }
    return true;
  };

  // Admin Login/Logout (Firebase Email/Password Auth when configured; hashed check + brute-force lockout otherwise)
  const loginAdmin = async (passcodeOrEmail, optionalPassword) => {
    const now = Date.now();
    if (loginFailuresRef.current.lockedUntil > now) {
      const secs = Math.ceil((loginFailuresRef.current.lockedUntil - now) / 1000);
      return { ok: false, error: `Too many failed attempts. Wait ${secs}s and try again.` };
    }

    const recordFailure = (msg) => {
      const nextCount = loginFailuresRef.current.count + 1;
      loginFailuresRef.current = {
        count: nextCount,
        lockedUntil: nextCount >= 5 ? Date.now() + 30000 : 0
      };
      return { ok: false, error: msg };
    };

    const apiKey = getFirebaseWebApiKey();
    if (apiKey && optionalPassword !== undefined) {
      const email = (passcodeOrEmail || '').trim();
      if (!email || !optionalPassword) {
        return recordFailure('Enter both admin email and password.');
      }
      try {
        const res = await fetch(
          `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password: optionalPassword, returnSecureToken: true })
          }
        );
        const data = await res.json();
        if (!res.ok || !data.idToken) {
          return recordFailure('Invalid admin email or password.');
        }
        loginFailuresRef.current = { count: 0, lockedUntil: 0 };
        sessionStorage.setItem('pik_fb_id_token', data.idToken);
        sessionStorage.setItem('pik_fb_refresh_token', data.refreshToken || '');
        sessionStorage.setItem('pik_fb_expires_at', String(Date.now() + (Number(data.expiresIn) || 3600) * 1000));
        sessionStorage.setItem('pik_fb_email', data.email || email);
        sessionStorage.setItem('pik_fb_uid', data.localId || '');
        sessionStorage.setItem('pik_admin_logged', 'true');
        setAdminEmail(data.email || email);
        setIsAdminLoggedIn(true);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while verifying admin login.' };
      }
    }

    const cleanInput = (passcodeOrEmail || '').toString().trim().toLowerCase();
    if (!cleanInput) return recordFailure('Invalid passcode. Please try again.');

    const inputHash = await sha256Hex(cleanInput);
    const customHash = localStorage.getItem('pik_local_admin_pass_hash') || '';
    const isValid = Boolean(
      inputHash && (inputHash === FALLBACK_ADMIN_HASH || (customHash && inputHash === customHash))
    );

    if (isValid) {
      loginFailuresRef.current = { count: 0, lockedUntil: 0 };
      setIsAdminLoggedIn(true);
      sessionStorage.setItem('pik_admin_logged', 'true');
      return { ok: true };
    }
    return recordFailure('Invalid passcode. Please try again.');
  };

  const updateLocalPasscode = async (newPasscode) => {
    const clean = (newPasscode || '').toString().trim().toLowerCase();
    if (clean.length < 6) return false;
    const hash = await sha256Hex(clean);
    if (!hash) return false;
    safeSetStorage('pik_local_admin_pass_hash', hash);
    return true;
  };

  const logoutAdmin = () => {
    setIsAdminLoggedIn(false);
    setAdminEmail('');
    sessionStorage.removeItem('pik_admin_logged');
    sessionStorage.removeItem('pik_fb_id_token');
    sessionStorage.removeItem('pik_fb_refresh_token');
    sessionStorage.removeItem('pik_fb_expires_at');
    sessionStorage.removeItem('pik_fb_email');
    sessionStorage.removeItem('pik_fb_uid');
  };

  // Clipboard Helper to copy product images
  const copyImageToClipboard = async (imageUrl) => {
    try {
      if (!imageUrl) return false;
      const res = await fetch(imageUrl);
      const blob = await res.blob();
      let finalBlob = blob;
      if (blob.type !== 'image/png') {
        const img = new Image();
        const objectUrl = URL.createObjectURL(blob);
        try {
          img.src = objectUrl;
          await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
          });
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          finalBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        } finally {
          URL.revokeObjectURL(objectUrl);
        }
      }
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': finalBlob })]);
      return true;
    } catch (err) {
      console.warn('Failed to copy image to clipboard:', err);
      return false;
    }
  };

  // Migrate heavy base64 photos from Firebase JSON to fast GitHub CDN URLs
  const migrateBase64ImagesToGitHub = useCallback(async (token) => {
    if (!token) {
      showToast('Enter your GitHub Image Token in Settings first.');
      return { ok: false, migrated: 0 };
    }

    let migratedCount = 0;
    const updatedProducts = [];

    for (const prod of productsRef.current) {
      const rawUrls = Array.isArray(prod.imageUrls) && prod.imageUrls.length > 0
        ? prod.imageUrls
        : (prod.imageUrl ? [prod.imageUrl] : []);

      const nextUrls = [];
      for (const url of rawUrls) {
        if (typeof url === 'string' && url.startsWith('data:image/') && url.includes(',')) {
          const mimeMatch = url.match(/^data:image\/([a-zA-Z0-9+]+);base64,/);
          const ext = mimeMatch ? mimeMatch[1].replace('jpeg', 'jpg') : 'jpg';
          const base64Content = url.split(',')[1];
          const uniqueSuffix = Math.random().toString(36).slice(2, 7);
          const filename = `img_${Date.now()}_${uniqueSuffix}.${ext}`;

          try {
            const res = await fetch(
              `https://api.github.com/repos/${GITHUB_REPO}/contents/public/images/${filename}`,
              {
                method: 'PUT',
                headers: {
                  Authorization: `token ${token}`,
                  'Content-Type': 'application/json',
                  Accept: 'application/vnd.github.v3+json'
                },
                body: JSON.stringify({
                  message: `Optimize product photo: ${filename}`,
                  content: base64Content,
                  branch: GITHUB_BRANCH
                })
              }
            );
            if (res.ok) {
              nextUrls.push(`https://raw.githubusercontent.com/${GITHUB_REPO}/${GITHUB_BRANCH}/public/images/${filename}`);
              migratedCount += 1;
              continue;
            }
          } catch {
            // Keep original if upload fails
          }
        }
        nextUrls.push(url);
      }

      updatedProducts.push({
        ...prod,
        imageUrl: nextUrls[0] || '',
        imageUrls: nextUrls
      });
    }

    if (migratedCount > 0) {
      productsRef.current = updatedProducts;
      setProducts(updatedProducts);
      safeSetStorage('pik_products', JSON.stringify(updatedProducts));
      const syncRes = await pushStateToCloud(updatedProducts, categoriesRef.current, settingsRef.current);
      if (syncRes.ok) {
        showToast(`✓ Moved ${migratedCount} photos to fast CDN! Sync is now instant.`);
      }
      return { ok: syncRes.ok, migrated: migratedCount };
    }

    showToast('All product photos are already optimized!');
    return { ok: true, migrated: 0 };
  }, [pushStateToCloud]);

  const base64ImageCount = products.reduce((count, prod) => {
    const urls = Array.isArray(prod.imageUrls) ? prod.imageUrls : (prod.imageUrl ? [prod.imageUrl] : []);
    return count + urls.filter((u) => typeof u === 'string' && u.startsWith('data:image/')).length;
  }, 0);

  // WhatsApp order helper
  const orderProductViaWhatsapp = async (product) => {
    let copied = false;
    if (product.imageUrl) {
      showToast('Copying product photo to clipboard...');
      copied = await copyImageToClipboard(product.imageUrl);
    }
    const cleanNumber = settingsRef.current.whatsappNumber.replace(/\D/g, '');
    const isWebImage = product.imageUrl && (product.imageUrl.startsWith('http') || product.imageUrl.startsWith('//'));
    const photoLine = isWebImage ? `*Product Photo:* ${product.imageUrl}\n` : '';
    const message = `Hello! I would like to order this product from *${settingsRef.current.storeName}*:\n\n` +
      `*Product Name:* ${product.name}\n` +
      `*Category:* ${product.category}\n` +
      `*Price:* ${settingsRef.current.currency}${(Number(product.price) || 0).toLocaleString()}\n` +
      `*Details:* ${product.description}\n` +
      photoLine + '\n' +
      'Please let me know its availability and payment/delivery details. Thank you!';
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${cleanNumber}?text=${encodedMessage}`;
    if (copied) {
      showToast('Photo copied! When WhatsApp opens, click PASTE (Ctrl+V) in chat to attach the image.');
      setTimeout(() => { window.open(whatsappUrl, '_blank'); }, 2000);
    } else {
      window.open(whatsappUrl, '_blank');
    }
  };

  return (
    <StoreContext.Provider value={{
      categories,
      products,
      settings,
      isAdminLoggedIn,
      adminEmail,
      isSyncing,
      isInitialLoading,
      base64ImageCount,
      cloudStatus,
      cloudError,
      pendingSync,
      addProduct,
      updateProduct,
      deleteProduct,
      addCategory,
      renameCategory,
      deleteCategory,
      updateSettings,
      updateLocalPasscode,
      loginAdmin,
      logoutAdmin,
      orderProductViaWhatsapp,
      fetchCloudData,
      retryCloudSync,
      reconnectCloud,
      publishBackupToGitHub,
      migrateBase64ImagesToGitHub,
      showToast
    }}>
      {children}
    </StoreContext.Provider>
  );
};
