import { useState, useContext } from 'react';
import { StoreContext } from '../context/storeContextValue';
import { DEFAULT_SETTINGS } from '../context/storeDefaults';
import { DEFAULT_FIREBASE_DB_URL, DEFAULT_FIREBASE_WEB_API_KEY, getFirebaseWebApiKey, GITHUB_REPO, GITHUB_BRANCH, buildFirebaseRulesJson } from '../config/cloudConfig';
import {
  Package,
  FolderPlus,
  Settings,
  Plus,
  Edit,
  Trash2,
  Lock,
  Check,
  X,
  RefreshCw,
  Phone,
  UploadCloud,
  AlertTriangle,
  Wifi,
  Star,
  Search,
  FileText,
  ClipboardList,
  Copy,
  Eye,
  EyeOff
} from 'lucide-react';
import AdminOrdersTab from '../components/AdminOrdersTab';

const ADMIN_PAGE_SIZE = 30;

export default function AdminDashboard() {
  const {
    categories,
    products,
    settings,
    isAdminLoggedIn,
    addProduct,
    updateProduct,
    deleteProduct,
    addCategory,
    renameCategory,
    deleteCategory,
    updateSettings,
    updateLocalPasscode,
    loginAdmin,
    adminEmail,
    fetchCloudData,
    retryCloudSync,
    reconnectCloud,
    publishBackupToGitHub,
    migrateBase64ImagesToGitHub,
    adminGithubToken,
    adminGithubSyncStatus,
    saveAdminGithubToken,
    showToast,
    isSyncing,
    base64ImageCount,
    cloudStatus,
    cloudError,
    pendingSync,
    adminOrders
  } = useContext(StoreContext);

  const [adminEmailInput, setAdminEmailInput] = useState(() => adminEmail || '');
  const [passcode, setPasscode] = useState('');
  const [loginError, setLoginError] = useState('');
  const [rulesMismatchUid, setRulesMismatchUid] = useState('');
  const [copiedRules, setCopiedRules] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [newLocalPasscode, setNewLocalPasscode] = useState('');

  // Tab State: 'products' | 'categories' | 'settings'
  const [activeTab, setActiveTab] = useState('products');

  // Sub-view for products: 'list' | 'add' | 'edit'
  const [productMode, setProductMode] = useState('list');
  const [editingProduct, setEditingProduct] = useState(null);
  const [adminSearch, setAdminSearch] = useState('');
  const [adminCategoryFilter, setAdminCategoryFilter] = useState('All');
  const [adminVisibleCount, setAdminVisibleCount] = useState(ADMIN_PAGE_SIZE);

  // Image input option: 'upload' | 'url'
  const [imageOption, setImageOption] = useState('upload');
  const [webUrlInput, setWebUrlInput] = useState('');
  const [isUploadingImages, setIsUploadingImages] = useState(false);

  // Saving state to prevent overlapping CRUD operations
  const [isSaving, setIsSaving] = useState(false);

  // GitHub image token (localStorage + Admin-only Firebase /adminSecrets cloud backup)
  const [githubTokenDraft, setGithubTokenDraft] = useState(null);
  const githubToken = githubTokenDraft !== null ? githubTokenDraft : (adminGithubToken || '');
  const [showGithubToken, setShowGithubToken] = useState(false);
  const [githubVerifyInfo, setGithubVerifyInfo] = useState(null);
  const [isVerifyingGithub, setIsVerifyingGithub] = useState(false);

  // Optional local override for Firebase RTDB URL & Web API Key
  const [firebaseUrlInput, setFirebaseUrlInput] = useState(
    () => localStorage.getItem('pik_firebase_db_url') || DEFAULT_FIREBASE_DB_URL || ''
  );
  const [firebaseApiKeyInput, setFirebaseApiKeyInput] = useState(
    () => localStorage.getItem('pik_firebase_api_key') || DEFAULT_FIREBASE_WEB_API_KEY || ''
  );
  const [orderWebhookInput, setOrderWebhookInput] = useState(
    () => localStorage.getItem('pik_order_webhook') || ''
  );

  // Upload full-quality image to GitHub repository
  const uploadImageToGitHub = (file, token) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onerror = () => resolve({ url: null, error: 'Could not read image file.' });
      reader.onload = async (event) => {
        const result = event.target?.result;
        if (typeof result !== 'string' || !result.includes(',')) {
          resolve({ url: null, error: 'Invalid image data.' });
          return;
        }
        const base64Content = result.split(',')[1];
        const rawExt = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
        const ext = rawExt || 'jpg';
        const uniqueSuffix = Math.random().toString(36).slice(2, 7);
        const filename = `img_${Date.now()}_${uniqueSuffix}.${ext}`;

        try {
          const res = await fetch(
            `https://api.github.com/repos/${GITHUB_REPO}/contents/public/images/${filename}`,
            {
              method: 'PUT',
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
                Accept: 'application/vnd.github.v3+json'
              },
              body: JSON.stringify({
                message: `Upload product image: ${filename}`,
                content: base64Content,
                branch: GITHUB_BRANCH
              })
            }
          );

          if (res.ok) {
            resolve({
              url: `https://raw.githubusercontent.com/${GITHUB_REPO}/${GITHUB_BRANCH}/public/images/${filename}`,
              error: null
            });
          } else {
            const errBody = await res.text().catch(() => '');
            console.warn('GitHub upload failed:', res.status, errBody);
            resolve({ url: null, error: `GitHub upload failed (${res.status})` });
          }
        } catch (err) {
          console.warn('GitHub upload error:', err);
          resolve({ url: null, error: err?.message || 'GitHub upload network error' });
        }
      };
      reader.readAsDataURL(file);
    });
  };

  // Async local image resizing & compression (800px max, crisp JPEG ~40-90KB)
  const processFileLocally = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
      reader.onload = (event) => {
        const rawResult = event.target?.result;
        if (typeof rawResult !== 'string') {
          reject(new Error(`Invalid file data for ${file.name}`));
          return;
        }

        const img = new Image();
        img.onload = () => {
          try {
            const MAX_DIM = 900;
            let w = img.width;
            let h = img.height;
            if (w > MAX_DIM || h > MAX_DIM) {
              if (w > h) {
                h = Math.round((h * MAX_DIM) / w);
                w = MAX_DIM;
              } else {
                w = Math.round((w * MAX_DIM) / h);
                h = MAX_DIM;
              }
            }
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, w, h);

            let dataUrl = canvas.toDataURL('image/jpeg', 0.72);
            if (dataUrl.length > 160000) {
              dataUrl = canvas.toDataURL('image/jpeg', 0.55);
            }
            resolve(dataUrl);
          } catch {
            reject(new Error(`Could not process ${file.name}. Try JPG or PNG.`));
          }
        };
        img.onerror = () => {
          reject(new Error(`Unsupported image format (${file.name}). Please choose JPG, PNG, or WebP.`));
        };
        img.src = rawResult;
      };
      reader.readAsDataURL(file);
    });
  };

  // Main image upload handler — awaits every file before allowing form submit
  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    e.target.value = '';

    const token = (githubToken || adminGithubToken || localStorage.getItem('pik_gh_token') || '').trim();
    setIsUploadingImages(true);
    const addedUrls = [];
    let githubWarned = false;

    try {
      for (const file of files) {
        if (token) {
          const { url, error } = await uploadImageToGitHub(file, token);
          if (url) {
            addedUrls.push(url);
            continue;
          }
          if (!githubWarned && error) {
            githubWarned = true;
            showToast(`${error} — compressing locally instead.`);
          }
        }

        try {
          const compressedUrl = await processFileLocally(file);
          addedUrls.push(compressedUrl);
        } catch (err) {
          showToast(err?.message || `Skipped ${file.name}`);
        }
      }

      if (addedUrls.length > 0) {
        setProductForm((prev) => {
          const updatedUrls = [...prev.imageUrls, ...addedUrls];
          return {
            ...prev,
            imageUrl: updatedUrls[0] || '',
            imageUrls: updatedUrls
          };
        });
      }
    } finally {
      setIsUploadingImages(false);
    }
  };

  const handleRemoveImage = (idxToRemove) => {
    setProductForm((prev) => {
      const updatedUrls = prev.imageUrls.filter((_, i) => i !== idxToRemove);
      return {
        ...prev,
        imageUrl: updatedUrls[0] || '',
        imageUrls: updatedUrls
      };
    });
  };

  const handleMakePrimaryImage = (idxToPromote) => {
    setProductForm((prev) => {
      if (idxToPromote <= 0 || idxToPromote >= prev.imageUrls.length) return prev;
      const target = prev.imageUrls[idxToPromote];
      const rest = prev.imageUrls.filter((_, i) => i !== idxToPromote);
      const updatedUrls = [target, ...rest];
      return {
        ...prev,
        imageUrl: updatedUrls[0] || '',
        imageUrls: updatedUrls
      };
    });
  };

  const handleAddWebUrl = () => {
    const val = webUrlInput.trim();
    if (!val) return;
    setProductForm((prev) => {
      const updatedUrls = prev.imageUrls.includes(val)
        ? prev.imageUrls
        : [...prev.imageUrls, val];
      return {
        ...prev,
        imageUrl: updatedUrls[0] || '',
        imageUrls: updatedUrls
      };
    });
    setWebUrlInput('');
  };

  // Forms States
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    imageUrl: '',
    imageUrls: [],
    inStock: true
  });

  const [newCatName, setNewCatName] = useState('');
  const [renamingCat, setRenamingCat] = useState(null);
  const [renamingCatName, setRenamingCatName] = useState('');

  const [settingsForm, setSettingsForm] = useState(() => ({
    ...DEFAULT_SETTINGS,
    ...settings
  }));

  const [settingsSuccess, setSettingsSuccess] = useState(false);

  const syncSettingsFormFromContext = () => {
    setSettingsForm({
      ...DEFAULT_SETTINGS,
      ...settings
    });
  };

  const handleResetLegalDefaults = () => {
    if (!window.confirm('Restore default Privacy Policy, Terms, About, and Pricing text?')) return;
    setSettingsForm((prev) => ({
      ...prev,
      grievanceSlaNote: DEFAULT_SETTINGS.grievanceSlaNote,
      aboutHeadline: DEFAULT_SETTINGS.aboutHeadline,
      aboutWhatWeMake: DEFAULT_SETTINGS.aboutWhatWeMake,
      aboutServiceNote: DEFAULT_SETTINGS.aboutServiceNote,
      pricingProductNote: DEFAULT_SETTINGS.pricingProductNote,
      pricingBulkNote: DEFAULT_SETTINGS.pricingBulkNote,
      pricingShippingDetails: DEFAULT_SETTINGS.pricingShippingDetails,
      pricingPaymentNote: DEFAULT_SETTINGS.pricingPaymentNote,
      privacyIntro: DEFAULT_SETTINGS.privacyIntro,
      privacyThirdPartyNote: DEFAULT_SETTINGS.privacyThirdPartyNote,
      privacyCookiesNote: DEFAULT_SETTINGS.privacyCookiesNote,
      privacyRightsNote: DEFAULT_SETTINGS.privacyRightsNote,
      termsAcceptance: DEFAULT_SETTINGS.termsAcceptance,
      termsPricing: DEFAULT_SETTINGS.termsPricing,
      termsProducts: DEFAULT_SETTINGS.termsProducts,
      termsNoRefund: DEFAULT_SETTINGS.termsNoRefund,
      termsLaw: DEFAULT_SETTINGS.termsLaw
    }));
  };

  // Authentication Handler
  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError('');
    setRulesMismatchUid('');
    setCopiedRules(false);
    try {
      const usingFirebaseAuth = Boolean(getFirebaseWebApiKey());
      const res = usingFirebaseAuth
        ? await loginAdmin(adminEmailInput, passcode)
        : await loginAdmin(passcode);

      if (res?.ok) {
        setPasscode('');
        syncSettingsFormFromContext();
      } else {
        if (res?.rulesUidMismatch && res?.uid) {
          setRulesMismatchUid(res.uid);
        }
        setLoginError(res?.error || 'Invalid credentials. Please try again.');
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleCopyMismatchRules = async () => {
    const json = buildFirebaseRulesJson(rulesMismatchUid);
    try {
      await navigator.clipboard.writeText(json);
      setCopiedRules(true);
      showToast('Exact Firebase Rules copied! Paste them into Firebase Console -> Realtime Database -> Rules -> Publish.');
    } catch {
      showToast('Select the rules box below and copy manually.');
    }
  };

  // Product Add / Edit Handlers
  const handleOpenAddProduct = () => {
    setProductForm({
      name: '',
      description: '',
      price: '',
      category: categories[0] || 'Uncategorized',
      imageUrl: '',
      imageUrls: [],
      inStock: true
    });
    setWebUrlInput('');
    setImageOption('upload');
    setProductMode('add');
  };

  const handleOpenEditProduct = (prod) => {
    setEditingProduct(prod);
    const resolvedUrls = Array.isArray(prod.imageUrls) && prod.imageUrls.length > 0
      ? prod.imageUrls.filter(Boolean)
      : (prod.imageUrl ? [prod.imageUrl] : []);
    setProductForm({
      name: prod.name,
      description: prod.description,
      price: prod.price,
      category: prod.category,
      imageUrl: resolvedUrls[0] || '',
      imageUrls: resolvedUrls,
      inStock: prod.inStock !== false
    });
    setWebUrlInput('');

    const mainImg = resolvedUrls[0] || '';
    if (mainImg && (mainImg.startsWith('http') || mainImg.startsWith('//'))) {
      setImageOption('url');
    } else {
      setImageOption('upload');
    }
    setProductMode('edit');
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    if (isUploadingImages) {
      showToast('Please wait for photos to finish uploading...');
      return;
    }

    const parsedPrice = parseFloat(productForm.price) || 0;
    const pastedUrl = webUrlInput.trim();

    let validImageUrls = (productForm.imageUrls || []).filter(Boolean);
    if (pastedUrl && !validImageUrls.includes(pastedUrl)) {
      validImageUrls = [pastedUrl, ...validImageUrls];
    }

    const primaryImageUrl = validImageUrls[0] || '';

    if (!primaryImageUrl) {
      alert('Please upload or add at least one photo for the product before saving.');
      return;
    }

    const finalForm = {
      ...productForm,
      name: productForm.name.trim(),
      description: productForm.description.trim(),
      price: parsedPrice,
      imageUrl: primaryImageUrl,
      imageUrls: validImageUrls
    };

    setIsSaving(true);
    let success = false;
    try {
      if (productMode === 'add') {
        success = await addProduct(finalForm);
      } else if (productMode === 'edit' && editingProduct) {
        success = await updateProduct({
          ...finalForm,
          id: editingProduct.id
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }

    if (success) {
      setWebUrlInput('');
      setProductMode('list');
      setEditingProduct(null);
    }
  };

  // Toggle quick in-stock status
  const handleToggleStock = async (prod) => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await updateProduct({
        ...prod,
        inStock: !prod.inStock
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Category Add / Rename Handlers
  const handleAddCategorySubmit = async (e) => {
    e.preventDefault();
    if (newCatName.trim()) {
      setIsSaving(true);
      try {
        await addCategory(newCatName);
        setNewCatName('');
      } catch (err) {
        console.error(err);
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleStartRenameCategory = (cat) => {
    setRenamingCat(cat);
    setRenamingCatName(cat);
  };

  const handleSaveRenameCategory = async () => {
    if (renamingCatName.trim() && renamingCat) {
      setIsSaving(true);
      try {
        await renameCategory(renamingCat, renamingCatName);
        setRenamingCat(null);
      } catch (err) {
        console.error(err);
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (window.confirm(`Are you sure you want to delete the category "${cat}"? Products in this category will be re-assigned.`)) {
      setIsSaving(true);
      try {
        await deleteCategory(cat);
      } catch (err) {
        console.error(err);
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleDeleteProduct = async (id) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      setIsSaving(true);
      try {
        await deleteProduct(id);
      } catch (err) {
        console.error(err);
      } finally {
        setIsSaving(false);
      }
    }
  };

  // Settings Save Handler
  const handleSettingsSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const cleanedDbUrl = firebaseUrlInput.trim().replace(/\/+$/, '');
      if (cleanedDbUrl) {
        localStorage.setItem('pik_firebase_db_url', cleanedDbUrl);
      } else {
        localStorage.removeItem('pik_firebase_db_url');
      }

      const cleanedApiKey = firebaseApiKeyInput.trim();
      if (cleanedApiKey) {
        localStorage.setItem('pik_firebase_api_key', cleanedApiKey);
      } else {
        localStorage.removeItem('pik_firebase_api_key');
      }

      const cleanedWebhook = orderWebhookInput.trim();
      if (cleanedWebhook) {
        localStorage.setItem('pik_order_webhook', cleanedWebhook);
      } else {
        localStorage.removeItem('pik_order_webhook');
      }
      reconnectCloud();

      await saveAdminGithubToken(githubToken);
      setGithubTokenDraft(null);

      if (newLocalPasscode.trim()) {
        const updatedPass = await updateLocalPasscode(newLocalPasscode);
        if (!updatedPass) {
          showToast('Passcode must be at least 6 characters.');
        } else {
          setNewLocalPasscode('');
        }
      }

      await updateSettings(settingsForm);
      setSettingsSuccess(true);
      setTimeout(() => setSettingsSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublishBackup = async () => {
    setIsSaving(true);
    try {
      await publishBackupToGitHub(githubToken);
    } finally {
      setIsSaving(false);
    }
  };

  const handleMigratePhotos = async () => {
    setIsSaving(true);
    try {
      await migrateBase64ImagesToGitHub(githubToken);
    } finally {
      setIsSaving(false);
    }
  };

  const handleVerifyAndSyncGithubToken = async () => {
    const cleanToken = (githubToken || '').trim();
    if (!cleanToken) {
      setGithubVerifyInfo({ ok: false, msg: 'Paste your GitHub Personal Access Token first.' });
      return;
    }
    setIsVerifyingGithub(true);
    setGithubVerifyInfo(null);
    try {
      const ghRes = await fetch(`https://api.github.com/repos/${GITHUB_REPO}`, {
        headers: {
          Authorization: `Bearer ${cleanToken}`,
          Accept: 'application/vnd.github.v3+json'
        }
      });
      if (ghRes.status === 401) {
        setGithubVerifyInfo({
          ok: false,
          msg: 'GitHub rejected this token (401 Bad credentials). It has expired or was auto-revoked by GitHub. Create a new token with Expiration = "No expiration" and never commit/share it in code or screenshots.'
        });
        return;
      }
      if (!ghRes.ok) {
        setGithubVerifyInfo({
          ok: false,
          msg: `GitHub returned HTTP ${ghRes.status}. Verify the token has "repo" scope for ${GITHUB_REPO}.`
        });
        return;
      }
      const repoInfo = await ghRes.json().catch(() => ({}));
      if (repoInfo?.permissions && repoInfo.permissions.push === false) {
        setGithubVerifyInfo({
          ok: false,
          msg: 'Token can read the repo, but does NOT have write ("repo" / Contents: Read & Write) permission.'
        });
        return;
      }
      const expiryHeader = ghRes.headers.get('github-authentication-token-expiration');
      const syncRes = await saveAdminGithubToken(cleanToken);
      setGithubTokenDraft(null);
      const expiryText = expiryHeader
        ? `Expires: ${expiryHeader}`
        : 'No expiration date detected (recommended)';

      if (syncRes.cloudSynced) {
        setGithubVerifyInfo({
          ok: true,
          msg: `Token verified & synced to your Admin Cloud! (${expiryText}). It will automatically restore on all your devices even if Safari clears local cache.`
        });
        showToast('GitHub Token verified and synced across your Admin devices!');
      } else if (syncRes.reason === 'rules_needed') {
        setGithubVerifyInfo({
          ok: true,
          rulesNeeded: true,
          msg: `Token is valid on GitHub (${expiryText}) and saved on this device, but Firebase Rules need "adminSecrets" to sync it across devices.`
        });
      } else {
        setGithubVerifyInfo({
          ok: true,
          msg: `Token verified on GitHub (${expiryText}) and saved locally on this device.`
        });
      }
    } catch {
      await saveAdminGithubToken(cleanToken);
      setGithubVerifyInfo({
        ok: false,
        msg: 'Network error while reaching GitHub API. Token saved locally.'
      });
    } finally {
      setIsVerifyingGithub(false);
    }
  };

  const filteredAdminProducts = products.filter((prod) => {
    const matchesCat = adminCategoryFilter === 'All' || prod.category === adminCategoryFilter;
    const q = adminSearch.trim().toLowerCase();
    const matchesSearch = !q ||
      (prod.name || '').toLowerCase().includes(q) ||
      (prod.description || '').toLowerCase().includes(q) ||
      (prod.category || '').toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const visibleAdminProducts = filteredAdminProducts.slice(0, adminVisibleCount);

  if (!isAdminLoggedIn) {
    const usingFirebaseAuth = Boolean(getFirebaseWebApiKey());
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 'calc(100vh - 73px)', padding: '2rem' }}>
        <div className="admin-login-card animate-scale">
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem', color: 'var(--accent-gold)' }}>
            <Lock size={40} />
          </div>
          <h2 className="admin-login-title">Admin Access</h2>
          <form onSubmit={handleLogin}>
            {loginError && <div className="alert-error">{loginError}</div>}
            {rulesMismatchUid && (
              <div style={{ background: '#fffbeb', border: '1px solid #f59e0b', borderRadius: '10px', padding: '0.85rem', marginBottom: '1rem', fontSize: '0.82rem', color: '#78350f' }}>
                <div style={{ fontWeight: 600, marginBottom: '0.35rem' }}>
                  Verified Firebase Admin UID (exact copy):
                </div>
                <code style={{ display: 'block', background: '#fef3c7', padding: '0.4rem 0.55rem', borderRadius: '6px', wordBreak: 'break-all', fontWeight: 700, marginBottom: '0.5rem' }}>
                  {rulesMismatchUid}
                </code>
                <p style={{ marginBottom: '0.5rem', lineHeight: 1.4 }}>
                  Click below to copy complete Firebase Rules with your exact UID, paste into Firebase Console → Realtime Database → Rules → Publish, then click Login again.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleCopyMismatchRules}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', marginBottom: '0.5rem' }}
                >
                  <Copy size={14} /> {copiedRules ? 'Copied Exact Firebase Rules!' : 'Copy Exact Firebase Rules'}
                </button>
                <pre style={{ background: '#1f2937', color: '#f9fafb', padding: '0.6rem', borderRadius: '6px', fontSize: '0.7rem', overflowX: 'auto', maxHeight: '160px', margin: 0 }}>
                  {buildFirebaseRulesJson(rulesMismatchUid)}
                </pre>
              </div>
            )}
            {usingFirebaseAuth && (
              <div className="form-group">
                <label className="form-label" htmlFor="admin-email">Admin Email</label>
                <input
                  id="admin-email"
                  type="email"
                  value={adminEmailInput}
                  onChange={(e) => setAdminEmailInput(e.target.value)}
                  placeholder="admin@sachinnov.com"
                  className="form-control"
                  required
                  autoFocus
                />
              </div>
            )}
            <div className="form-group">
              <label className="form-label" htmlFor="passcode">
                {usingFirebaseAuth ? 'Admin Password' : 'Enter Admin Passcode'}
              </label>
              <input
                id="passcode"
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="••••••••"
                className="form-control"
                required
                autoFocus={!usingFirebaseAuth}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={isLoggingIn}>
              {isLoggingIn ? 'Signing in...' : 'Login'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-layout">
      {/* Sidebar Navigation */}
      <aside className="admin-sidebar">
        <button
          className={`admin-tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          <ClipboardList size={18} />
          <span>Orders ({adminOrders.length})</span>
        </button>
        <button
          className={`admin-tab-btn ${activeTab === 'products' ? 'active' : ''}`}
          onClick={() => { setActiveTab('products'); setProductMode('list'); }}
        >
          <Package size={18} />
          <span>Products</span>
        </button>
        <button
          className={`admin-tab-btn ${activeTab === 'categories' ? 'active' : ''}`}
          onClick={() => setActiveTab('categories')}
        >
          <FolderPlus size={18} />
          <span>Categories</span>
        </button>
        <button
          className={`admin-tab-btn ${activeTab === 'legal' ? 'active' : ''}`}
          onClick={() => {
            syncSettingsFormFromContext();
            setActiveTab('legal');
          }}
        >
          <FileText size={18} />
          <span>Legal &amp; Features</span>
        </button>
        <button
          className={`admin-tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => {
            syncSettingsFormFromContext();
            setActiveTab('settings');
          }}
        >
          <Settings size={18} />
          <span>Settings</span>
        </button>
      </aside>

      {/* Main Content Pane */}
      <main className="admin-content animate-fade">
        {/* Global Cloud Sync Status Banner */}
        {cloudStatus === 'not_configured' && (
          <div style={{
            marginBottom: '1.5rem',
            padding: '1rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap'
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', flex: 1 }}>
              <AlertTriangle size={20} style={{ color: '#d97706', flexShrink: 0, marginTop: '2px' }} />
              <div style={{ fontSize: '0.85rem', lineHeight: 1.5 }}>
                <strong>Global Real-Time Sync is not connected yet.</strong> Changes currently save on this device only.
                Go to <strong>Settings → Global Cloud Database</strong> to connect your free Firebase Realtime Database so customers worldwide see every photo &amp; deletion instantly.
              </div>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '0.8rem', padding: '0.45rem 0.9rem' }}
              onClick={() => {
                syncSettingsFormFromContext();
                setActiveTab('settings');
              }}
            >
              Setup Cloud Sync
            </button>
          </div>
        )}

        {(cloudStatus === 'error' || pendingSync) && cloudStatus !== 'not_configured' && (
          <div style={{
            marginBottom: '1.5rem',
            padding: '1rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.85rem' }}>
              <AlertTriangle size={18} style={{ color: '#ef4444', flexShrink: 0 }} />
              <span>
                <strong>Cloud Sync Issue:</strong> {cloudError || 'Changes are saved locally and waiting to sync.'}
              </span>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              style={{ fontSize: '0.8rem', padding: '0.45rem 0.9rem' }}
              onClick={retryCloudSync}
              disabled={isSyncing}
            >
              <RefreshCw size={14} className={isSyncing ? 'animate-spin' : ''} />
              <span>Retry Sync</span>
            </button>
          </div>
        )}

        {cloudStatus === 'connected' && !pendingSync && (
          <div style={{
            marginBottom: '1.25rem',
            padding: '0.6rem 1rem',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(37, 211, 102, 0.08)',
            border: '1px solid rgba(37, 211, 102, 0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.82rem',
            color: '#15803d',
            fontWeight: 500
          }}>
            <Wifi size={15} />
            <span>Global Real-Time Sync Active — updates push live to all visitors worldwide.</span>
          </div>
        )}

        {base64ImageCount > 0 && (
          <div style={{
            marginBottom: '1.25rem',
            padding: '0.9rem 1.15rem',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.85rem',
            flexWrap: 'wrap'
          }}>
            <div style={{ fontSize: '0.83rem', lineHeight: 1.45, flex: '1 1 260px' }}>
              <strong>{base64ImageCount} photo(s) are embedded inside the database</strong> (this makes loading &amp; syncing slower on phones).
              {githubToken
                ? ' Click the button to move them to fast GitHub CDN URLs.'
                : ' Paste your GitHub Image Token in Settings to move them to fast CDN URLs.'}
            </div>
            {githubToken ? (
              <button
                type="button"
                className="btn btn-primary"
                style={{ fontSize: '0.8rem', padding: '0.45rem 0.9rem' }}
                onClick={handleMigratePhotos}
                disabled={isSaving || isSyncing}
              >
                <UploadCloud size={15} />
                <span>{isSaving ? 'Moving Photos...' : 'Fix Slow Sync: Move to CDN'}</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-secondary"
                style={{ fontSize: '0.8rem', padding: '0.45rem 0.9rem' }}
                onClick={() => {
                  syncSettingsFormFromContext();
                  setActiveTab('settings');
                }}
              >
                Add GitHub Token
              </button>
            )}
          </div>
        )}

        {/* Products Tab */}
        {activeTab === 'products' && (
          <div>
            <div className="admin-tab-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
              <span>Catalog Management</span>
              {productMode === 'list' && (
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  {githubToken && (
                    <button
                      className="btn btn-secondary"
                      onClick={handlePublishBackup}
                      disabled={isSyncing || isSaving}
                      title="Save a backup snapshot to GitHub repository"
                    >
                      <UploadCloud size={16} />
                      <span>Backup to GitHub</span>
                    </button>
                  )}
                  <button
                    className="btn btn-secondary"
                    onClick={() => fetchCloudData()}
                    disabled={isSyncing || isSaving}
                    title="Pull latest data from cloud"
                  >
                    <RefreshCw size={16} className={isSyncing ? 'animate-spin' : ''} />
                    <span>{isSyncing ? 'Syncing...' : 'Sync from Cloud'}</span>
                  </button>
                  <button className="btn btn-primary" onClick={handleOpenAddProduct} disabled={isSyncing || isSaving}>
                    <Plus size={16} />
                    <span>Add Product</span>
                  </button>
                </div>
              )}
            </div>

            {productMode === 'list' ? (
              products.length === 0 ? (
                <div className="empty-state">
                  <Package className="empty-state-icon text-muted" size={48} style={{ margin: '0 auto 1rem auto' }} />
                  <p className="empty-state-text">No products in your catalog yet.</p>
                  <button className="btn btn-primary" onClick={handleOpenAddProduct}>
                    Create Your First Product
                  </button>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <div className="search-input-wrap" style={{ flex: '1 1 240px' }}>
                      <Search className="search-icon" size={16} />
                      <input
                        type="text"
                        placeholder="Search products by name, category..."
                        value={adminSearch}
                        onChange={(e) => {
                          setAdminSearch(e.target.value);
                          setAdminVisibleCount(ADMIN_PAGE_SIZE);
                        }}
                        className="search-input"
                      />
                    </div>
                    <select
                      value={adminCategoryFilter}
                      onChange={(e) => {
                        setAdminCategoryFilter(e.target.value);
                        setAdminVisibleCount(ADMIN_PAGE_SIZE);
                      }}
                      className="form-control"
                      style={{ width: 'auto', minWidth: '160px', marginBottom: 0 }}
                    >
                      <option value="All">All Categories ({products.length})</option>
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                    Showing <strong>{visibleAdminProducts.length}</strong> of <strong>{filteredAdminProducts.length}</strong> products
                  </div>

                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Image</th>
                          <th>Name</th>
                          <th>Category</th>
                          <th>Price</th>
                          <th>Stock Status</th>
                          <th style={{ textAlign: 'center' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleAdminProducts.map((prod) => {
                          const thumbUrl = prod.imageUrl || (prod.imageUrls && prod.imageUrls[0]) || '';
                          return (
                            <tr key={prod.id} className="admin-table-row">
                              <td>
                                {thumbUrl ? (
                                  <img
                                    src={thumbUrl}
                                    alt={prod.name}
                                    className="admin-table-img"
                                    loading="lazy"
                                  />
                                ) : (
                                  <div className="admin-table-img" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', color: 'var(--text-muted)', background: 'var(--bg-tertiary)' }}>
                                    No img
                                  </div>
                                )}
                              </td>
                              <td>
                                <strong style={{ display: 'block', color: 'var(--text-primary)' }}>{prod.name}</strong>
                                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                  {prod.description}
                                </span>
                              </td>
                              <td>
                                <span className="category-pill" style={{ fontSize: '0.75rem', padding: '0.25rem 0.625rem', border: 'none', background: 'rgba(255,255,255,0.05)' }}>
                                  {prod.category}
                                </span>
                              </td>
                              <td style={{ fontWeight: '600' }}>
                                {settings.currency}{prod.price}
                              </td>
                              <td>
                                <button
                                  onClick={() => handleToggleStock(prod)}
                                  disabled={isSaving}
                                  className={`btn ${prod.inStock ? 'btn-secondary' : 'btn-primary'}`}
                                  style={{
                                    padding: '0.25rem 0.75rem',
                                    fontSize: '0.75rem',
                                    background: prod.inStock ? 'rgba(37, 211, 102, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                                    border: `1px solid ${prod.inStock ? 'rgba(37, 211, 102, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                                    color: prod.inStock ? 'var(--accent-whatsapp)' : '#f87171',
                                    width: '100px'
                                  }}
                                >
                                  {prod.inStock ? 'In Stock' : 'Out of Stock'}
                                </button>
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                                  <button
                                    className="icon-btn icon-btn-edit"
                                    onClick={() => handleOpenEditProduct(prod)}
                                    title="Edit Product"
                                  >
                                    <Edit size={16} />
                                  </button>
                                  <button
                                    className="icon-btn icon-btn-danger"
                                    onClick={() => handleDeleteProduct(prod.id)}
                                    title="Delete Product"
                                    disabled={isSaving}
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {adminVisibleCount < filteredAdminProducts.length && (
                    <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.25rem' }}>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => setAdminVisibleCount((c) => c + ADMIN_PAGE_SIZE)}
                      >
                        Load More ({filteredAdminProducts.length - visibleAdminProducts.length} remaining)
                      </button>
                    </div>
                  )}
                </>
              )
            ) : (
              /* Add / Edit Form */
              <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: '2.5rem', maxWidth: '700px', margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
                  <h3 style={{ fontSize: '1.25rem', fontFamily: 'var(--font-serif)' }}>
                    {productMode === 'add' ? 'Add New Product' : `Edit: ${editingProduct?.name}`}
                  </h3>
                  <button type="button" className="icon-btn" onClick={() => setProductMode('list')}>
                    <X size={20} />
                  </button>
                </div>

                <form onSubmit={handleProductSubmit}>
                  <div className="form-group">
                    <label className="form-label">Product Name</label>
                    <input
                      type="text"
                      value={productForm.name}
                      onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                      placeholder="e.g. Designer Saree Cover"
                      className="form-control"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea
                      value={productForm.description}
                      onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                      placeholder="Write description detailing craftsmanship, dimensions, and styling suggestions..."
                      className="form-control"
                      style={{ minHeight: '100px' }}
                      required
                    />
                  </div>

                  <div className="form-two-col">
                    <div className="form-group">
                      <label className="form-label">Price ({settings.currency})</label>
                      <input
                        type="number"
                        value={productForm.price}
                        onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                        placeholder="250"
                        className="form-control"
                        required
                        min="0"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Category</label>
                      <select
                        value={productForm.category}
                        onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                        className="form-control"
                      >
                        {categories.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-group" style={{ border: '1px solid var(--border-color)', padding: '1.25rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', background: 'rgba(255,255,255,0.01)' }}>
                    <label className="form-label" style={{ marginBottom: '1rem', display: 'block' }}>Product Image</label>

                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', background: 'var(--bg-primary)', padding: '0.25rem', borderRadius: 'var(--radius-sm)' }}>
                      <button
                        type="button"
                        className={`btn ${imageOption === 'upload' ? 'btn-primary' : 'btn-secondary'}`}
                        style={{ flex: 1, padding: '0.4rem', fontSize: '0.8rem', boxShadow: 'none' }}
                        onClick={() => setImageOption('upload')}
                      >
                        Upload from Device
                      </button>
                      <button
                        type="button"
                        className={`btn ${imageOption === 'url' ? 'btn-primary' : 'btn-secondary'}`}
                        style={{ flex: 1, padding: '0.4rem', fontSize: '0.8rem', boxShadow: 'none' }}
                        onClick={() => setImageOption('url')}
                      >
                        Paste Image URL
                      </button>
                    </div>

                    {imageOption === 'upload' ? (
                      <div>
                        <label className="upload-dropzone">
                          <UploadCloud className="upload-dropzone-icon" size={32} />
                          <div>
                            <p style={{ fontSize: '0.9rem', fontWeight: '600', color: 'var(--text-primary)' }}>
                              {isUploadingImages ? 'Processing & uploading photos...' : 'Tap to open Gallery & pick photos'}
                            </p>
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                              {githubToken
                                ? 'GitHub CDN active — uploads at full HD without slowing sync.'
                                : 'No GitHub Token on this device — photos compressed for speed. Add token in Settings for HD.'}
                            </p>
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageUpload}
                            className="hidden-file-input"
                            disabled={isUploadingImages || isSaving}
                            multiple
                          />
                        </label>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <input
                          type="url"
                          value={webUrlInput}
                          onChange={(e) => setWebUrlInput(e.target.value)}
                          placeholder="https://images.unsplash.com/photo-..."
                          className="form-control"
                          style={{ marginBottom: 0 }}
                        />
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ whiteSpace: 'nowrap', padding: '0 1.25rem' }}
                          onClick={handleAddWebUrl}
                        >
                          Add URL
                        </button>
                      </div>
                    )}

                    {/* Image Previews */}
                    {productForm.imageUrls && productForm.imageUrls.length > 0 && (
                      <div style={{ marginTop: '1.5rem' }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-primary)', display: 'block', marginBottom: '0.75rem' }}>
                          Product Photos ({productForm.imageUrls.length}) - First photo is primary catalog image
                        </span>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(84px, 1fr))', gap: '0.75rem' }}>
                          {productForm.imageUrls.map((url, idx) => (
                            <div key={`${idx}-${url.slice(-20)}`} style={{ position: 'relative', aspectRatio: '1/1', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                              <img
                                src={url}
                                alt={`Preview ${idx + 1}`}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                              <button
                                type="button"
                                style={{
                                  position: 'absolute',
                                  top: '3px',
                                  right: '3px',
                                  background: 'rgba(239, 68, 68, 0.92)',
                                  color: '#fff',
                                  border: 'none',
                                  borderRadius: '50%',
                                  width: '20px',
                                  height: '20px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  cursor: 'pointer',
                                  fontSize: '12px',
                                  fontWeight: 'bold',
                                  lineHeight: '1'
                                }}
                                onClick={() => handleRemoveImage(idx)}
                                title="Remove photo"
                              >
                                &times;
                              </button>
                              {idx === 0 ? (
                                <span style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'rgba(128, 44, 92, 0.88)', color: '#fff', fontSize: '9px', textAlign: 'center', padding: '2px 0', fontWeight: 'bold' }}>
                                  Primary
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleMakePrimaryImage(idx)}
                                  title="Set as Primary photo"
                                  style={{
                                    position: 'absolute',
                                    bottom: 0,
                                    left: 0,
                                    right: 0,
                                    background: 'rgba(0,0,0,0.65)',
                                    color: '#fff',
                                    border: 'none',
                                    fontSize: '9px',
                                    padding: '2px 0',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '2px'
                                  }}
                                >
                                  <Star size={9} /> Set Primary
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '1.5rem' }}>
                    <input
                      id="inStockCheckbox"
                      type="checkbox"
                      checked={productForm.inStock}
                      onChange={(e) => setProductForm({ ...productForm, inStock: e.target.checked })}
                      style={{ width: '18px', height: '18px', accentColor: 'var(--accent-gold)' }}
                      disabled={isSaving}
                    />
                    <label htmlFor="inStockCheckbox" style={{ userSelect: 'none', cursor: 'pointer', fontSize: '0.9rem' }}>
                      Mark product as <strong>In Stock</strong> (Available for ordering)
                    </label>
                  </div>

                  <div style={{ display: 'flex', gap: '1rem', marginTop: '2.5rem' }}>
                    <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={isSaving || isUploadingImages}>
                      {isUploadingImages ? 'Uploading Photos...' : isSaving ? 'Saving & Syncing...' : 'Save Product'}
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => setProductMode('list')} disabled={isSaving}>
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* Categories Tab */}
        {activeTab === 'categories' && (
          <div>
            <div className="admin-tab-title">
              <span>Category Settings</span>
            </div>

            <div className="category-manager-grid">
              <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: '2rem' }}>
                <h3 style={{ fontSize: '1.15rem', fontFamily: 'var(--font-serif)', marginBottom: '1.5rem' }}>Create Category</h3>
                <form onSubmit={handleAddCategorySubmit}>
                  <div className="form-group">
                    <label className="form-label">Category Name</label>
                    <input
                      type="text"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="e.g. Brooches"
                      className="form-control"
                      required
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={isSaving}>
                    <Plus size={16} />
                    <span>{isSaving ? 'Creating...' : 'Create Category'}</span>
                  </button>
                </form>
              </div>

              <div>
                <h3 style={{ fontSize: '1.15rem', fontFamily: 'var(--font-serif)', marginBottom: '1.5rem' }}>Manage Categories</h3>
                {categories.length === 0 ? (
                  <div className="empty-state" style={{ padding: '2rem' }}>
                    <p className="empty-state-text">No custom categories created.</p>
                  </div>
                ) : (
                  <div className="category-list">
                    {categories.map((cat) => (
                      <div key={cat} className="category-item animate-fade">
                        {renamingCat === cat ? (
                          <div style={{ display: 'flex', width: '100%', gap: '0.5rem' }}>
                            <input
                              type="text"
                              value={renamingCatName}
                              onChange={(e) => setRenamingCatName(e.target.value)}
                              className="form-control"
                              style={{ padding: '0.35rem 0.75rem', fontSize: '0.875rem' }}
                              autoFocus
                            />
                            <button type="button" className="icon-btn icon-btn-edit" onClick={handleSaveRenameCategory} style={{ color: 'var(--accent-whatsapp)' }}>
                              <Check size={16} />
                            </button>
                            <button type="button" className="icon-btn" onClick={() => setRenamingCat(null)}>
                              <X size={16} />
                            </button>
                          </div>
                        ) : (
                          <>
                            <span className="category-item-name">{cat}</span>
                            <div className="category-actions">
                              <button
                                className="icon-btn icon-btn-edit"
                                onClick={() => handleStartRenameCategory(cat)}
                                title="Rename Category"
                              >
                                <Edit size={14} />
                              </button>
                              <button
                                className="icon-btn icon-btn-danger"
                                onClick={() => handleDeleteCategory(cat)}
                                title="Delete Category"
                                disabled={isSaving}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Orders Dashboard Tab */}
        {activeTab === 'orders' && <AdminOrdersTab />}

        {/* Legal & Features Tab */}
        {activeTab === 'legal' && (
          <div>
            <div className="admin-tab-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
              <span>Privacy, Terms, Pages &amp; Feature Controls</span>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleResetLegalDefaults}
                style={{ fontSize: '0.8rem', padding: '0.45rem 0.9rem' }}
              >
                Reset Legal Text to Defaults
              </button>
            </div>

            <form
              onSubmit={handleSettingsSubmit}
              style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: '2rem', maxWidth: '880px' }}
            >
              {settingsSuccess && (
                <div className="alert-error" style={{ background: 'rgba(37, 211, 102, 0.1)', borderColor: 'rgba(37, 211, 102, 0.3)', color: 'var(--accent-whatsapp)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
                  <Check size={16} />
                  <span>Legal pages &amp; website features updated and synced!</span>
                </div>
              )}

              {/* Website Feature Toggles */}
              <div style={{ marginBottom: '2rem', paddingBottom: '1.5rem', borderBottom: '1px solid var(--border-color)' }}>
                <h3 style={{ fontSize: '1.1rem', fontFamily: 'var(--font-serif)', marginBottom: '1rem', color: 'var(--accent-gold)' }}>
                  Website Features (Turn On / Off)
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '0.85rem' }}>
                  {[
                    { key: 'showInquiryForm', label: 'Show Contact Inquiry Form' },
                    { key: 'showMapEmbed', label: 'Show Fixed Shop Google Map' },
                    { key: 'showInstallAppBtn', label: 'Show Install / Download App Button' },
                    { key: 'showShareBtn', label: 'Show Share Button on Products' },
                    { key: 'showHoverZoom', label: 'Enable Desktop 2.5× Hover Zoom' }
                  ].map((feat) => (
                    <label
                      key={feat.key}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.65rem',
                        padding: '0.75rem 1rem',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid var(--border-color)',
                        background: 'var(--bg-primary)',
                        cursor: 'pointer',
                        fontSize: '0.88rem'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={settingsForm[feat.key] !== false}
                        onChange={(e) => setSettingsForm({ ...settingsForm, [feat.key]: e.target.checked })}
                        style={{ width: '17px', height: '17px', accentColor: 'var(--accent-gold)' }}
                      />
                      <span>{feat.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Privacy Policy */}
              <div style={{ marginBottom: '2rem', paddingBottom: '1.5rem', borderBottom: '1px solid var(--border-color)' }}>
                <h3 style={{ fontSize: '1.1rem', fontFamily: 'var(--font-serif)', marginBottom: '1rem', color: 'var(--accent-gold)' }}>
                  Privacy Policy Content
                </h3>
                <div className="form-group">
                  <label className="form-label">1. Information We Collect (DPDP Intro)</label>
                  <textarea
                    value={settingsForm.privacyIntro}
                    onChange={(e) => setSettingsForm({ ...settingsForm, privacyIntro: e.target.value })}
                    className="form-control"
                    style={{ minHeight: '85px' }}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">2. Third-Party Services Note</label>
                  <textarea
                    value={settingsForm.privacyThirdPartyNote}
                    onChange={(e) => setSettingsForm({ ...settingsForm, privacyThirdPartyNote: e.target.value })}
                    className="form-control"
                    style={{ minHeight: '70px' }}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">3. Cookies &amp; Browser Storage Note</label>
                  <textarea
                    value={settingsForm.privacyCookiesNote}
                    onChange={(e) => setSettingsForm({ ...settingsForm, privacyCookiesNote: e.target.value })}
                    className="form-control"
                    style={{ minHeight: '70px' }}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">4. Customer Data Rights</label>
                  <textarea
                    value={settingsForm.privacyRightsNote}
                    onChange={(e) => setSettingsForm({ ...settingsForm, privacyRightsNote: e.target.value })}
                    className="form-control"
                    style={{ minHeight: '70px' }}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">5. Grievance Officer 48-Hour SLA Text</label>
                  <textarea
                    value={settingsForm.grievanceSlaNote}
                    onChange={(e) => setSettingsForm({ ...settingsForm, grievanceSlaNote: e.target.value })}
                    className="form-control"
                    style={{ minHeight: '70px' }}
                    required
                  />
                </div>
              </div>

              {/* Terms & Conditions */}
              <div style={{ marginBottom: '2rem', paddingBottom: '1.5rem', borderBottom: '1px solid var(--border-color)' }}>
                <h3 style={{ fontSize: '1.1rem', fontFamily: 'var(--font-serif)', marginBottom: '1rem', color: 'var(--accent-gold)' }}>
                  Terms &amp; Conditions Content
                </h3>
                <div className="form-group">
                  <label className="form-label">1. Acceptance of Terms</label>
                  <textarea
                    value={settingsForm.termsAcceptance}
                    onChange={(e) => setSettingsForm({ ...settingsForm, termsAcceptance: e.target.value })}
                    className="form-control"
                    style={{ minHeight: '70px' }}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">2. Transparent Pricing &amp; Orders</label>
                  <textarea
                    value={settingsForm.termsPricing}
                    onChange={(e) => setSettingsForm({ ...settingsForm, termsPricing: e.target.value })}
                    className="form-control"
                    style={{ minHeight: '70px' }}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">3. Product Descriptions &amp; Media</label>
                  <textarea
                    value={settingsForm.termsProducts}
                    onChange={(e) => setSettingsForm({ ...settingsForm, termsProducts: e.target.value })}
                    className="form-control"
                    style={{ minHeight: '70px' }}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">5. No Monetary Refunds &amp; Damaged Item Support</label>
                  <textarea
                    value={settingsForm.termsNoRefund}
                    onChange={(e) => setSettingsForm({ ...settingsForm, termsNoRefund: e.target.value })}
                    className="form-control"
                    style={{ minHeight: '80px' }}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">6. Governing Law &amp; Jurisdiction</label>
                  <textarea
                    value={settingsForm.termsLaw}
                    onChange={(e) => setSettingsForm({ ...settingsForm, termsLaw: e.target.value })}
                    className="form-control"
                    style={{ minHeight: '70px' }}
                    required
                  />
                </div>
              </div>

              {/* About Us & Pricing */}
              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.1rem', fontFamily: 'var(--font-serif)', marginBottom: '1rem', color: 'var(--accent-gold)' }}>
                  About Us &amp; Pricing Page Content
                </h3>
                <div className="form-group">
                  <label className="form-label">About Us Tagline</label>
                  <input
                    type="text"
                    value={settingsForm.aboutHeadline}
                    onChange={(e) => setSettingsForm({ ...settingsForm, aboutHeadline: e.target.value })}
                    className="form-control"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">About Us — What We Make</label>
                  <textarea
                    value={settingsForm.aboutWhatWeMake}
                    onChange={(e) => setSettingsForm({ ...settingsForm, aboutWhatWeMake: e.target.value })}
                    className="form-control"
                    style={{ minHeight: '75px' }}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">About Us — Direct Service Note</label>
                  <textarea
                    value={settingsForm.aboutServiceNote}
                    onChange={(e) => setSettingsForm({ ...settingsForm, aboutServiceNote: e.target.value })}
                    className="form-control"
                    style={{ minHeight: '75px' }}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Pricing Page — Catalog Pricing Note</label>
                  <textarea
                    value={settingsForm.pricingProductNote}
                    onChange={(e) => setSettingsForm({ ...settingsForm, pricingProductNote: e.target.value })}
                    className="form-control"
                    style={{ minHeight: '70px' }}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Pricing Page — Bulk &amp; Wholesale Note</label>
                  <textarea
                    value={settingsForm.pricingBulkNote}
                    onChange={(e) => setSettingsForm({ ...settingsForm, pricingBulkNote: e.target.value })}
                    className="form-control"
                    style={{ minHeight: '70px' }}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Pricing Page — Shipping &amp; Delivery Details</label>
                  <textarea
                    value={settingsForm.pricingShippingDetails}
                    onChange={(e) => setSettingsForm({ ...settingsForm, pricingShippingDetails: e.target.value })}
                    className="form-control"
                    style={{ minHeight: '70px' }}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Pricing Page — Payment &amp; Billing Note</label>
                  <textarea
                    value={settingsForm.pricingPaymentNote}
                    onChange={(e) => setSettingsForm({ ...settingsForm, pricingPaymentNote: e.target.value })}
                    className="form-control"
                    style={{ minHeight: '70px' }}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={isSaving}>
                <RefreshCw size={16} className={isSaving ? 'animate-spin' : ''} />
                <span>{isSaving ? 'Saving & Syncing...' : 'Save Legal Pages & Features'}</span>
              </button>
            </form>
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <div>
            <div className="admin-tab-title">
              <span>Configuration Settings</span>
            </div>

            <div className="settings-grid">
              <form onSubmit={handleSettingsSubmit} style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: '2.5rem' }}>
                {settingsSuccess && (
                  <div className="alert-error" style={{ background: 'rgba(37, 211, 102, 0.1)', borderColor: 'rgba(37, 211, 102, 0.3)', color: 'var(--accent-whatsapp)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Check size={16} />
                    <span>Configuration successfully updated and persisted!</span>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Store Brand Name</label>
                  <input
                    type="text"
                    value={settingsForm.storeName}
                    onChange={(e) => setSettingsForm({ ...settingsForm, storeName: e.target.value })}
                    className="form-control"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">WhatsApp Contact Number</label>
                  <input
                    type="text"
                    value={settingsForm.whatsappNumber}
                    onChange={(e) => setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })}
                    className="form-control"
                    required
                  />
                  <p className="form-hint">Include country code (e.g. <strong>+919876543210</strong> or <strong>+15551234567</strong>) with no spaces.</p>
                </div>

                <div className="form-group">
                  <label className="form-label">Currency Notation</label>
                  <input
                    type="text"
                    value={settingsForm.currency}
                    onChange={(e) => setSettingsForm({ ...settingsForm, currency: e.target.value })}
                    className="form-control"
                    required
                    style={{ maxWidth: '100px' }}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Store Tagline</label>
                  <input
                    type="text"
                    value={settingsForm.tagline}
                    onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })}
                    className="form-control"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Branding Description</label>
                  <textarea
                    value={settingsForm.description}
                    onChange={(e) => setSettingsForm({ ...settingsForm, description: e.target.value })}
                    className="form-control"
                    style={{ minHeight: '100px' }}
                    required
                  />
                </div>

                {/* Home Banner Text (Hero Section) */}
                <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '1.5rem', paddingTop: '1.5rem', marginBottom: '1.5rem' }}>
                  <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--accent-gold)', marginBottom: '0.85rem' }}>
                    Home Banner Text (Top Hero Card)
                  </h4>

                  <div className="form-group">
                    <label className="form-label">Banner Heading (leave blank to use Store Brand Name)</label>
                    <input
                      type="text"
                      value={settingsForm.heroTitle || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, heroTitle: e.target.value })}
                      placeholder={settingsForm.storeName || 'SACHIN NOVELTY'}
                      className="form-control"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Banner Subtitle (Gold Line)</label>
                    <input
                      type="text"
                      value={settingsForm.heroSubtitle ?? ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, heroSubtitle: e.target.value })}
                      placeholder={DEFAULT_SETTINGS.heroSubtitle}
                      className="form-control"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Banner Description</label>
                    <textarea
                      value={settingsForm.heroDescription ?? ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, heroDescription: e.target.value })}
                      placeholder={DEFAULT_SETTINGS.heroDescription}
                      className="form-control"
                      style={{ minHeight: '80px' }}
                    />
                  </div>

                  <div className="form-two-col">
                    <div className="form-group">
                      <label className="form-label">Main Button Label</label>
                      <input
                        type="text"
                        value={settingsForm.heroCtaText ?? ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, heroCtaText: e.target.value })}
                        placeholder={DEFAULT_SETTINGS.heroCtaText}
                        className="form-control"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">App Button Label</label>
                      <input
                        type="text"
                        value={settingsForm.heroAppBtnText ?? ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, heroAppBtnText: e.target.value })}
                        placeholder={DEFAULT_SETTINGS.heroAppBtnText}
                        className="form-control"
                      />
                    </div>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ color: 'var(--accent-coral)' }}>Custom Hosted Android APK URL (Optional)</label>
                  <input
                    type="url"
                    value={settingsForm.apkUrl}
                    onChange={(e) => setSettingsForm({ ...settingsForm, apkUrl: e.target.value })}
                    placeholder="https://drive.google.com/uc?id=... or https://example.com/app.apk"
                    className="form-control"
                  />
                  <p className="form-hint">Paste a link to your hosted .apk file if you wish to offer a direct APK download.</p>
                </div>

                {/* E-Commerce Cart, Auto-Shipping & Automated Email Settings */}
                <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '2rem', paddingTop: '1.5rem' }}>
                  <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--accent-gold)', marginBottom: '1rem' }}>
                    E-Commerce Checkout, Auto-Shipping &amp; Email Automation (Prepaid Only • No COD)
                  </h4>

                  <div className="form-two-col">
                    <div className="form-group">
                      <label className="form-label">Shop UPI ID (Optional)</label>
                      <input
                        type="text"
                        value={settingsForm.upiId || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, upiId: e.target.value })}
                        placeholder="e.g. sachinnovelty@okicici"
                        className="form-control"
                      />
                      <p className="form-hint">Displayed on Checkout &amp; WhatsApp confirmation for direct UPI payments.</p>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Online Payment Link URL (Optional)</label>
                      <input
                        type="url"
                        value={settingsForm.paymentLinkUrl || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, paymentLinkUrl: e.target.value })}
                        placeholder="https://rzp.io/l/..."
                        className="form-control"
                      />
                      <p className="form-hint">Optional Razorpay / Cashfree / UPI payment page link.</p>
                    </div>
                  </div>

                  <div className="form-two-col">
                    <div className="form-group">
                      <label className="form-label">Mumbai Base Charge — First 2 km ({settingsForm.currency || '₹'})</label>
                      <input
                        type="number"
                        min="0"
                        value={settingsForm.localBaseShippingFee ?? 30}
                        onChange={(e) => setSettingsForm({ ...settingsForm, localBaseShippingFee: Number(e.target.value) || 0 })}
                        className="form-control"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Mumbai Extra Charge per km ({settingsForm.currency || '₹'}/km)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={settingsForm.localPerKmFee ?? 3}
                        onChange={(e) => setSettingsForm({ ...settingsForm, localPerKmFee: Number(e.target.value) || 0 })}
                        className="form-control"
                      />
                    </div>
                  </div>

                  <div className="form-two-col">
                    <div className="form-group">
                      <label className="form-label">Mumbai Local Max Cap ({settingsForm.currency || '₹'}, 0 = No Cap)</label>
                      <input
                        type="number"
                        min="0"
                        value={settingsForm.localMaxShippingFee ?? 150}
                        onChange={(e) => setSettingsForm({ ...settingsForm, localMaxShippingFee: Number(e.target.value) || 0 })}
                        className="form-control"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Maharashtra Shipping (Outside Mumbai, {settingsForm.currency || '₹'})</label>
                      <input
                        type="number"
                        min="0"
                        value={settingsForm.maharashtraShippingFee ?? 90}
                        onChange={(e) => setSettingsForm({ ...settingsForm, maharashtraShippingFee: Number(e.target.value) || 0 })}
                        className="form-control"
                      />
                    </div>
                  </div>

                  <div className="form-two-col">
                    <div className="form-group">
                      <label className="form-label">Rest of India Shipping ({settingsForm.currency || '₹'})</label>
                      <input
                        type="number"
                        min="0"
                        value={settingsForm.indiaShippingFee ?? 130}
                        onChange={(e) => setSettingsForm({ ...settingsForm, indiaShippingFee: Number(e.target.value) || 0 })}
                        className="form-control"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">International Shipping ({settingsForm.currency || '₹'})</label>
                      <input
                        type="number"
                        min="0"
                        value={settingsForm.internationalShippingFee ?? 1200}
                        onChange={(e) => setSettingsForm({ ...settingsForm, internationalShippingFee: Number(e.target.value) || 0 })}
                        className="form-control"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Free Domestic Shipping Above ({settingsForm.currency || '₹'}, 0 = Off)</label>
                    <input
                      type="number"
                      min="0"
                      value={settingsForm.freeShippingAbove ?? 0}
                      onChange={(e) => setSettingsForm({ ...settingsForm, freeShippingAbove: Number(e.target.value) || 0 })}
                      className="form-control"
                      style={{ maxWidth: '220px' }}
                    />
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', marginBottom: '1.25rem' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={settingsForm.enablePickup !== false}
                        onChange={(e) => setSettingsForm({ ...settingsForm, enablePickup: e.target.checked })}
                      />
                      <span>Allow Borivali West Store Pickup (Free)</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={settingsForm.showQuickWhatsappOrder !== false}
                        onChange={(e) => setSettingsForm({ ...settingsForm, showQuickWhatsappOrder: e.target.checked })}
                      />
                      <span>Show WhatsApp Custom Inquiry Button</span>
                    </label>
                  </div>

                  {/* EmailJS Automated Order Email Credentials */}
                  <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '1rem', marginTop: '0.75rem' }}>
                    <h5 style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--accent-gold)', marginBottom: '0.35rem' }}>
                      Automated Customer Emails (Free via EmailJS)
                    </h5>
                    <p className="form-hint" style={{ marginBottom: '0.85rem' }}>
                      Connect a free <strong>emailjs.com</strong> account (200 emails/month free) so customers automatically receive an email when they place an order AND when you confirm it in Orders Dashboard.
                    </p>
                    <div className="form-two-col">
                      <div className="form-group">
                        <label className="form-label">EmailJS Service ID</label>
                        <input
                          type="text"
                          value={settingsForm.emailjsServiceId || ''}
                          onChange={(e) => setSettingsForm({ ...settingsForm, emailjsServiceId: e.target.value })}
                          placeholder="service_xxxxxxx"
                          className="form-control"
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">EmailJS Template ID</label>
                        <input
                          type="text"
                          value={settingsForm.emailjsTemplateId || ''}
                          onChange={(e) => setSettingsForm({ ...settingsForm, emailjsTemplateId: e.target.value })}
                          placeholder="template_xxxxxxx"
                          className="form-control"
                        />
                      </div>
                    </div>
                    <div className="form-two-col">
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">EmailJS Public Key</label>
                        <input
                          type="text"
                          value={settingsForm.emailjsPublicKey || ''}
                          onChange={(e) => setSettingsForm({ ...settingsForm, emailjsPublicKey: e.target.value })}
                          placeholder="Public Key from EmailJS Account"
                          className="form-control"
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">WhatsApp/Order Webhook URL (Optional)</label>
                        <input
                          type="url"
                          value={orderWebhookInput}
                          onChange={(e) => setOrderWebhookInput(e.target.value)}
                          placeholder="https://hook.make.com/... (device only)"
                          className="form-control"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Business & Legal Compliance Details (shown in Footer, Privacy, Grievance, Pricing) */}
                <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '2rem', paddingTop: '1.5rem' }}>
                  <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--accent-gold)', marginBottom: '1rem' }}>
                    Business &amp; Legal Compliance Details (Indian E-Commerce / Razorpay)
                  </h4>

                  <div className="form-group">
                    <label className="form-label">Registered Business Address</label>
                    <input
                      type="text"
                      value={settingsForm.businessAddress}
                      onChange={(e) => setSettingsForm({ ...settingsForm, businessAddress: e.target.value })}
                      placeholder="Shop/Office No., Avishkar Towers, Borivali West, Mumbai 400092"
                      className="form-control"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Official Support / Legal Email</label>
                    <input
                      type="email"
                      value={settingsForm.businessEmail}
                      onChange={(e) => setSettingsForm({ ...settingsForm, businessEmail: e.target.value })}
                      placeholder="bagscovers1978@gmail.com"
                      className="form-control"
                      required
                    />
                  </div>

                  <div className="form-two-col">
                    <div className="form-group">
                      <label className="form-label">Grievance Officer Name</label>
                      <input
                        type="text"
                        value={settingsForm.grievanceOfficerName}
                        onChange={(e) => setSettingsForm({ ...settingsForm, grievanceOfficerName: e.target.value })}
                        placeholder="Full Name of Grievance Officer"
                        className="form-control"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Support Working Hours</label>
                      <input
                        type="text"
                        value={settingsForm.grievanceOfficerHours}
                        onChange={(e) => setSettingsForm({ ...settingsForm, grievanceOfficerHours: e.target.value })}
                        placeholder="Mon – Sat, 10 AM – 7 PM IST"
                        className="form-control"
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Pricing &amp; Shipping Transparency Note</label>
                    <textarea
                      value={settingsForm.shippingNote}
                      onChange={(e) => setSettingsForm({ ...settingsForm, shippingNote: e.target.value })}
                      className="form-control"
                      style={{ minHeight: '75px' }}
                    />
                  </div>
                </div>

                <div className="form-group" style={{ borderTop: '1px solid var(--border-color)', marginTop: '2rem', paddingTop: '1.5rem' }}>
                  <label className="form-label" style={{ color: 'var(--accent-gold)' }}>
                    Firebase Web API Key (For Authenticated Database Writes)
                  </label>
                  <input
                    type="text"
                    value={firebaseApiKeyInput}
                    onChange={(e) => setFirebaseApiKeyInput(e.target.value)}
                    placeholder="AIzaSy..."
                    className="form-control"
                  />
                  <p className="form-hint">
                    Optional until Firebase Email/Password Auth is enabled in Firebase Console. Once set in{' '}
                    <code>src/config/cloudConfig.js</code>, Admin login uses Firebase Auth and locks database writes to your Admin UID.
                  </p>
                </div>

                {!getFirebaseWebApiKey() && (
                  <div className="form-group">
                    <label className="form-label" style={{ color: 'var(--accent-gold)' }}>
                      Update Local Device Passcode (Optional)
                    </label>
                    <input
                      type="password"
                      value={newLocalPasscode}
                      onChange={(e) => setNewLocalPasscode(e.target.value)}
                      placeholder="Leave blank to keep current passcode (min 6 chars)"
                      className="form-control"
                      minLength={6}
                    />
                    <p className="form-hint">Stored only as a SHA-256 hash on this browser — never uploaded to Firebase.</p>
                  </div>
                )}

                {/* Global Real-Time Cloud DB (Firebase Realtime Database) */}
                <div className="form-group" style={{ borderTop: '1px solid var(--border-color)', marginTop: '2rem', paddingTop: '1.5rem' }}>
                  <label className="form-label" style={{ color: 'var(--accent-gold)', fontSize: '0.95rem' }}>
                    Global Real-Time Cloud Database (Firebase RTDB URL)
                  </label>
                  <input
                    type="url"
                    value={firebaseUrlInput}
                    onChange={(e) => setFirebaseUrlInput(e.target.value)}
                    placeholder="https://your-project-default-rtdb.firebaseio.com"
                    className="form-control"
                  />
                  <div style={{ marginTop: '0.75rem', padding: '0.875rem 1rem', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: '1.65' }}>
                    <strong style={{ color: 'var(--text-secondary)' }}>For instant updates to customers abroad &amp; all devices:</strong><br />
                    1. Create a free Firebase project at <strong>console.firebase.google.com</strong><br />
                    2. Go to <strong>Build → Realtime Database → Create Database</strong> (Start in test mode or allow read/write)<br />
                    3. Copy your <code>https://...firebaseio.com</code> URL and set it in <code>src/config/cloudConfig.js</code> (or <code>VITE_FIREBASE_DB_URL</code>) so every visitor worldwide connects automatically.
                  </div>
                </div>

                {/* GitHub Image Token */}
                <div className="form-group" style={{ borderTop: '1px solid var(--border-color)', marginTop: '2rem', paddingTop: '1.5rem' }}>
                  <label className="form-label" style={{ color: 'var(--accent-coral)', fontSize: '0.95rem' }}>
                    GitHub Image Token — Crystal-Clear Photos &amp; Repo Backup
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input
                      type={showGithubToken ? 'text' : 'password'}
                      name="pik-gh-pat-secret"
                      autoComplete="new-password"
                      data-lpignore="true"
                      value={githubToken}
                      onChange={(e) => {
                        const val = e.target.value.trim();
                        setGithubTokenDraft(val);
                        setGithubVerifyInfo(null);
                        if (val) {
                          localStorage.setItem('pik_gh_token', val);
                        } else {
                          localStorage.removeItem('pik_gh_token');
                        }
                      }}
                      placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                      className="form-control"
                      style={{ flex: 1 }}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setShowGithubToken((v) => !v)}
                      title={showGithubToken ? 'Hide token' : 'Show token'}
                      style={{ padding: '0.65rem 0.75rem' }}
                    >
                      {showGithubToken ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleVerifyAndSyncGithubToken}
                      disabled={isVerifyingGithub}
                      style={{ fontSize: '0.82rem' }}
                    >
                      <RefreshCw size={14} className={isVerifyingGithub ? 'animate-spin' : ''} />
                      <span>{isVerifyingGithub ? 'Checking...' : 'Verify & Sync Across Devices'}</span>
                    </button>
                    {adminGithubSyncStatus === 'synced' && (
                      <span style={{ fontSize: '0.78rem', color: 'var(--accent-whatsapp)', fontWeight: 600 }}>
                        ✓ Synced to Admin Cloud
                      </span>
                    )}
                    {adminGithubSyncStatus === 'rules_needed' && (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ fontSize: '0.76rem', color: '#b45309', borderColor: '#f59e0b' }}
                        onClick={async () => {
                          const rulesText = buildFirebaseRulesJson(sessionStorage.getItem('pik_fb_uid') || '');
                          try {
                            await navigator.clipboard.writeText(rulesText);
                            showToast('Complete Firebase Rules (with adminSecrets) copied! Paste in Firebase Console -> Rules -> Publish.');
                          } catch {
                            showToast('Failed to copy.');
                          }
                        }}
                      >
                        <Copy size={13} /> Copy Rules to Sync Token Across Devices
                      </button>
                    )}
                  </div>
                  {githubVerifyInfo && (
                    <div
                      style={{
                        marginTop: '0.6rem',
                        padding: '0.75rem 0.9rem',
                        borderRadius: '8px',
                        fontSize: '0.8rem',
                        lineHeight: 1.5,
                        background: githubVerifyInfo.ok ? '#ecfdf5' : '#fef2f2',
                        border: `1px solid ${githubVerifyInfo.ok ? '#10b981' : '#ef4444'}`,
                        color: githubVerifyInfo.ok ? '#065f46' : '#991b1b'
                      }}
                    >
                      {githubVerifyInfo.msg}
                    </div>
                  )}
                  <div style={{ marginTop: '0.75rem', padding: '0.875rem 1rem', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: '1.65' }}>
                    {githubToken ? (
                      <span style={{ color: 'var(--accent-whatsapp)' }}>
                        Token active — new image uploads will be stored at <strong>100% original quality</strong> on GitHub. Always choose <strong>No expiration</strong> on GitHub and click <strong>Verify &amp; Sync Across Devices</strong> so it stays saved across phones and browsers.
                      </span>
                    ) : (
                      <>
                        <strong style={{ color: 'var(--text-secondary)' }}>Setup for permanent full-resolution GitHub image hosting:</strong><br />
                        1. Open <strong>github.com/settings/tokens</strong> → <strong>Tokens (classic)</strong><br />
                        2. Set <strong>Expiration = No expiration</strong> and check <strong>repo</strong> scope<br />
                        3. Paste it above and click <strong>Verify &amp; Sync Across Devices</strong>.
                      </>
                    )}
                  </div>
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1.5rem' }} disabled={isSaving}>
                  <RefreshCw size={16} className={isSaving ? 'animate-spin' : ''} />
                  <span>{isSaving ? 'Updating...' : 'Update and Save settings'}</span>
                </button>
              </form>

              {/* Sidebar Settings Preview */}
              <div className="settings-preview">
                <span className="preview-badge">Live Store Info</span>
                <div>
                  <h4 style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.25rem' }}>Current Storefront</h4>
                  <p style={{ fontSize: '1.25rem', fontWeight: '600', fontFamily: 'var(--font-serif)', color: 'var(--text-primary)' }}>{settings.storeName}</p>
                  <p style={{ fontStyle: 'italic', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>"{settings.tagline}"</p>
                </div>
                <div>
                  <h4 style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.25rem' }}>WhatsApp Connection</h4>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-whatsapp)', fontSize: '0.9rem', fontWeight: '600' }}>
                    <Phone size={14} />
                    <span>{settings.whatsappNumber}</span>
                  </div>
                </div>
                <div>
                  <h4 style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.25rem' }}>Default Currency</h4>
                  <span style={{ fontSize: '1rem', fontWeight: 'bold' }}>{settings.currency} (e.g. {settings.currency}2,500)</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
