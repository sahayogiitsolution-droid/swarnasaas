import React, { useEffect, useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { checkAuthStatus, loginAuthAccount, setupAuthAccount } from '../../utils/authClient';
import { Lock, ShieldCheck, Store, Mail, KeyRound, X, AlertCircle, CheckCircle2 } from 'lucide-react';

export const AdminLoginModal: React.FC = () => {
  const {
    showAdminLoginModal,
    loginInitialTab,
    closeAdminLogin,
    tenants,
    activeTenantId,
    lockedTenantId,
    isSuperAdminAuthenticated,
    authenticateShopStaff,
    authenticateSuperAdmin,
  } = useStore();

  const isTenantLocked = Boolean(lockedTenantId && !isSuperAdminAuthenticated);
  const [tab, setTab] = useState<'staff' | 'super_admin'>(loginInitialTab);
  const [selectedShopId, setSelectedShopId] = useState<string>(lockedTenantId || activeTenantId);

  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Account setup status
  const [isSetup, setIsSetup] = useState<boolean>(true);
  const [loadingStatus, setLoadingStatus] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (showAdminLoginModal) {
      setTab(loginInitialTab);
      setSelectedShopId(lockedTenantId || activeTenantId);
      setError(null);
      setPassword('');
      setConfirmPassword('');
    }
  }, [showAdminLoginModal, loginInitialTab, activeTenantId, lockedTenantId]);

  useEffect(() => {
    if (!showAdminLoginModal) return;
    let active = true;
    const roleKey = tab === 'super_admin' ? 'super_admin' : `shop:${selectedShopId}`;

    setLoadingStatus(true);
    setError(null);
    checkAuthStatus(roleKey)
      .then((res) => {
        if (!active) return;
        setIsSetup(res.isSetup);
        if (tab === 'super_admin' && res.emailHint) {
          setEmail(res.emailHint);
        }
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });

    return () => {
      active = false;
    };
  }, [showAdminLoginModal, tab, selectedShopId]);

  if (!showAdminLoginModal) return null;

  const roleKey = tab === 'super_admin' ? 'super_admin' : `shop:${selectedShopId}`;

  const selectedShop = tenants.find((t) => t.id === selectedShopId);
  const isSelectedShopOnHold = tab === 'staff' && selectedShop?.status === 'paused';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isSelectedShopOnHold) {
      setError('Ye shop abhi Super Admin dwara Hold (Paused) par rakhi gayi hai. Renewal / Activation ke liye Super Admin se sampark karein.');
      return;
    }

    if (!isSetup) {
      if (password.length < 4) {
        setError('Password / Passcode kam se kam 4 akshar ka hona chahiye.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Dono password match nahi ho rahe hain.');
        return;
      }

      setSubmitting(true);
      const res = await setupAuthAccount(roleKey, email, password);
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error || 'Setup failed.');
        return;
      }

      if (tab === 'super_admin') {
        authenticateSuperAdmin(res.token);
      } else {
        authenticateShopStaff(selectedShopId, res.token);
      }
      return;
    }

    setSubmitting(true);
    const res = await loginAuthAccount(roleKey, email, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Invalid credentials.');
      return;
    }

    if (tab === 'super_admin') {
      authenticateSuperAdmin(res.token);
    } else {
      authenticateShopStaff(selectedShopId, res.token);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-amber-500/30 space-y-5 relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="bg-amber-100 text-amber-700 p-2 rounded-xl">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-lg text-slate-900">
                {tab === 'super_admin' ? 'Super Admin Login' : 'Admin / Staff Login'}
              </h2>
              <p className="text-xs text-slate-500">Swarna SaaS ERP Secure Access</p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeAdminLogin}
            className="text-slate-400 hover:text-slate-600 p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Role Switch Tabs inside Admin Login */}
        <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setTab('staff');
              setError(null);
              setPassword('');
              setConfirmPassword('');
            }}
            className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              tab === 'staff' ? 'bg-amber-600 text-white shadow' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            <span>Shop Admin / Staff</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('super_admin');
              setError(null);
              setPassword('');
              setConfirmPassword('');
            }}
            className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              tab === 'super_admin' ? 'bg-slate-900 text-amber-300 shadow' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Super Admin</span>
          </button>
        </div>

        {loadingStatus ? (
          <div className="py-8 text-center text-xs text-slate-500">Checking security status...</div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isSetup && (
              <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl text-xs text-amber-900 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  {tab === 'super_admin'
                    ? 'Pehli baar setup: Apna Super Admin Email aur Password banayein (agali baar yahi se login hoga).'
                    : 'Pehli baar setup: Is shop ke Staff / Admin Panel ke liye apna Passcode set karein.'}
                </span>
              </div>
            )}

            {tab === 'staff' ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {isTenantLocked ? 'Jewelry Shop Portal' : 'Select Jewelry Shop'}
                  </label>
                  {isTenantLocked && selectedShop ? (
                    <div className="w-full px-3 py-2.5 border border-amber-300 bg-amber-50/70 rounded-xl text-sm font-bold text-slate-900 flex items-center justify-between">
                      <span>{selectedShop.name} ({selectedShop.city})</span>
                      <span className="text-[11px] font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-md">
                        Dedicated Shop
                      </span>
                    </div>
                  ) : (
                    <select
                      value={selectedShopId}
                      onChange={(e) => setSelectedShopId(e.target.value)}
                      className="w-full px-3 py-2.5 border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                    >
                      {tenants.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.city}) {t.status === 'paused' ? '• [ON HOLD]' : ''}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                {isSelectedShopOnHold && (
                  <div className="bg-rose-50 border border-rose-200 p-3 rounded-xl text-xs text-rose-800 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                    <span>
                      <b>Shop On Hold:</b> Ye shop abhi Hold / Paused status par hai. Staff ERP login temporarily band hai.
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Super Admin Email *</label>
                <div className="relative flex items-center">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3" />
                  <input
                    type="email"
                    required
                    placeholder="admin@yourshop.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {tab === 'super_admin' ? 'Password *' : 'Shop Admin / Staff Passcode *'}
              </label>
              <div className="relative flex items-center">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3" />
                <input
                  type="password"
                  required
                  placeholder={isSetup ? 'Enter password' : 'Create password (min 4 chars)'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            {!isSetup && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Confirm Password *</label>
                <div className="relative flex items-center">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3" />
                  <input
                    type="password"
                    required
                    placeholder="Re-enter password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="bg-rose-50 border border-rose-200 p-3 rounded-xl text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || isSelectedShopOnHold}
              className={`w-full py-3 rounded-xl text-sm font-bold shadow-lg transition ${
                tab === 'super_admin'
                  ? 'bg-slate-900 hover:bg-slate-800 text-amber-300'
                  : 'bg-amber-600 hover:bg-amber-700 text-white'
              } disabled:opacity-60 disabled:cursor-not-allowed`}
            >
              {submitting
                ? 'Verifying...'
                : !isSetup
                ? 'Save & Open Panel'
                : tab === 'super_admin'
                ? 'Login as Super Admin'
                : 'Login to Shop Admin ERP'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
