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

const MainContent: React.FC = () => {
  const { mode } = useStore();

  return (
    <div className="min-h-screen bg-[#FAF7F2] font-sans antialiased text-slate-900">
      <Header />
      <main>
        {mode === 'super_admin' && <SuperAdminPortal />}
        {mode === 'customer_front' && <CustomerFrontPage />}
        {mode === 'shop_erp' && <ErpLayout />}
      </main>
    </div>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <MainContent />
    </StoreProvider>
  );
}
