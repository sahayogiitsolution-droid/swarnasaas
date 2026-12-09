/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Header } from './components/Header';
import { SuperAdminPortal } from './components/superadmin/SuperAdminPortal';
import { CustomerFrontPage } from './components/customer/CustomerFrontPage';
import { ErpLayout } from './components/erp/ErpLayout';
import { AdminLoginModal } from './components/common/AdminLoginModal';
import { PublicBillView } from './components/erp/PublicBillView';
import { Store } from 'lucide-react';

const MainContent: React.FC = () => {
  const {
    mode,
    isSuperAdminAuthenticated,
    authenticatedShopId,
    activeTenantId,
    urlShopParam,
    lockedTenantId,
    isResolvingShopLink,
    openAdminLogin,
  } = useStore();

  const canAccessSuperAdmin = mode === 'super_admin' && isSuperAdminAuthenticated;
  const canAccessShopErp =
    mode === 'shop_erp' && (isSuperAdminAuthenticated || authenticatedShopId === activeTenantId);

  const isUnknownShopLink = Boolean(
    urlShopParam && !lockedTenantId && !isResolvingShopLink && !isSuperAdminAuthenticated
  );

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#FAF7F2] font-sans antialiased text-slate-900">
      <Header />
      <main>
        {isResolvingShopLink ? (
          <div className="min-h-[70vh] flex items-center justify-center p-6">
            <div className="bg-white rounded-2xl px-8 py-6 shadow-sm border border-amber-500/20 text-center space-y-2">
              <div className="w-8 h-8 rounded-full border-2 border-amber-600 border-t-transparent animate-spin mx-auto" />
              <p className="text-sm font-semibold text-slate-700">Loading shop storefront...</p>
            </div>
          </div>
        ) : isUnknownShopLink ? (
          <div className="min-h-[75vh] flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-8 text-center shadow-xl border border-amber-500/20 space-y-4">
              <div className="bg-amber-100 text-amber-700 p-4 rounded-full w-16 h-16 flex items-center justify-center mx-auto">
                <Store className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">Shop Link Not Found</h2>
              <p className="text-sm text-slate-600">
                Link <span className="font-mono font-semibold text-slate-800">{urlShopParam}</span> se koi active jewelry shop nahi mili.
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                <a
                  href="/"
                  className="flex-1 bg-amber-600 hover:bg-amber-700 text-white py-2.5 px-4 rounded-xl text-xs font-bold transition"
                >
                  Open Main Portal
                </a>
                <button
                  type="button"
                  onClick={() => openAdminLogin('super_admin')}
                  className="flex-1 bg-slate-900 hover:bg-slate-800 text-amber-300 py-2.5 px-4 rounded-xl text-xs font-bold transition"
                >
                  Super Admin Login
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {canAccessSuperAdmin && <SuperAdminPortal />}
            {canAccessShopErp && <ErpLayout />}
            {!canAccessSuperAdmin && !canAccessShopErp && <CustomerFrontPage />}
          </>
        )}
      </main>
      <AdminLoginModal />
    </div>
  );
};

export default function App() {
  const billParam =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('bill') : null;

  if (billParam) {
    return <PublicBillView encodedBill={billParam} />;
  }

  return (
    <StoreProvider>
      <MainContent />
    </StoreProvider>
  );
}
