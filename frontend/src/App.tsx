import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { OfflineSyncProvider } from './context/OfflineSyncContext';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Layout } from './components/layout/Layout';
import { RequireAuth } from './components/auth/RequireAuth';

import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';

// Market Pages
import { InteractiveMapPage } from './pages/market/InteractiveMapPage';
import { MarketUnitsPage } from './pages/market/MarketUnitsPage';
import { MerchantList } from './pages/market/MerchantList';
import { BillingPaymentPage } from './pages/market/BillingPaymentPage';
import { ArrearsPage } from './pages/market/ArrearsPage';

// Food Security Pages
import { FoodOverview } from './pages/food/FoodOverview';
import { LivestockPage } from './pages/food/LivestockPage';
import { FisheryPage } from './pages/food/FisheryPage';
import { CropsPage } from './pages/food/CropsPage';
import { InventoryPage } from './pages/food/InventoryPage';
import { ProductionSalesPage } from './pages/food/ProductionSalesPage';

// Accounting Pages
import { JournalEntriesPage } from './pages/accounting/JournalEntriesPage';
import { GeneralLedgerPage } from './pages/accounting/GeneralLedgerPage';
import { TrialBalancePage } from './pages/accounting/TrialBalancePage';
import { ChartOfAccountsPage } from './pages/accounting/ChartOfAccountsPage';
import { CashBankPage } from './pages/accounting/CashBankPage';
import { BusinessUnitsPage } from './pages/accounting/BusinessUnitsPage';
import { FixedAssetsPage } from './pages/accounting/FixedAssetsPage';

// Reports & CALK
import { AccountabilityReportPage } from './pages/reports/AccountabilityReportPage';
import { BalanceSheetPage } from './pages/reports/BalanceSheetPage';
import { ProfitLossPage } from './pages/reports/ProfitLossPage';
import { CashFlowPage } from './pages/reports/CashFlowPage';
import { CalkPage } from './pages/reports/CalkPage';

// Sync & Admin
import { ImportExcelPage } from './pages/sync/ImportExcelPage';
import { SyncCenterPage } from './pages/sync/SyncCenterPage';
import { AuditLogsPage } from './pages/admin/AuditLogsPage';
import { ApprovalsPage } from './pages/admin/ApprovalsPage';
import { OrganizationSettingsPage } from './pages/admin/OrganizationSettingsPage';
import { BackupPage } from './pages/admin/BackupPage';
import { LettersListPage } from './pages/letters/LettersListPage';
import { ChangePasswordPage } from './pages/ChangePasswordPage';

export function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <OfflineSyncProvider>
            <AuthProvider>
              <Routes>
              <Route path="/login" element={<Login />} />
              {/* Semua halaman di dalam Layout wajib login (RequireAuth).
                  Tanpa ini, aplikasi langsung membuka Dashboard dan
                  halaman login tidak pernah muncul. */}
              <Route path="/" element={<RequireAuth><Layout /></RequireAuth>}>                <Route index element={<Dashboard />} />
                {/* Pasar */}
                <Route path="market/map" element={<InteractiveMapPage />} />
                <Route path="market/units" element={<MarketUnitsPage />} />
                <Route path="market/merchants" element={<MerchantList />} />
                <Route path="market/billing" element={<BillingPaymentPage />} />
                <Route path="market/arrears" element={<ArrearsPage />} />

                {/* Ketahanan Pangan */}
                <Route path="food/overview" element={<FoodOverview />} />
                <Route path="food/livestock" element={<LivestockPage />} />
                <Route path="food/fishery" element={<FisheryPage />} />
                <Route path="food/crops" element={<CropsPage />} />
                <Route path="food/inventory" element={<InventoryPage />} />
                <Route path="food/sales" element={<ProductionSalesPage />} />

                {/* Akuntansi */}
                <Route path="accounting/journals" element={<JournalEntriesPage />} />
                <Route path="accounting/ledger" element={<GeneralLedgerPage />} />
                <Route path="accounting/trial-balance" element={<TrialBalancePage />} />
                <Route path="accounting/coa" element={<ChartOfAccountsPage />} />
                <Route path="accounting/cash-bank" element={<CashBankPage />} />
                <Route path="accounting/business-units" element={<BusinessUnitsPage />} />
                <Route path="accounting/assets" element={<FixedAssetsPage />} />

                {/* Laporan Pertanggungjawaban (LPJ) & CALK */}
                <Route path="reports/accountability" element={<AccountabilityReportPage />} />
                <Route path="reports/lpj" element={<AccountabilityReportPage />} />
                <Route path="reports/balance-sheet" element={<BalanceSheetPage />} />
                <Route path="reports/profit-loss" element={<ProfitLossPage />} />
                <Route path="reports/cash-flow" element={<CashFlowPage />} />
                <Route path="reports/calk" element={<CalkPage />} />

                {/* Persuratan, Perjanjian & Legalitas */}
                <Route path="letters" element={<LettersListPage />} />

                {/* Sync & Admin */}
                <Route path="sync/import" element={<ImportExcelPage />} />
                <Route path="sync/offline" element={<SyncCenterPage />} />
                <Route path="admin/backup" element={<BackupPage />} />
                <Route path="backup" element={<BackupPage />} />
                <Route path="admin/audit" element={<AuditLogsPage />} />
                <Route path="admin/approvals" element={<ApprovalsPage />} />
                <Route path="admin/settings" element={<OrganizationSettingsPage />} />
                <Route path="pengaturan/ganti-password" element={<ChangePasswordPage />} />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </AuthProvider>
        </OfflineSyncProvider>
      </ToastProvider>
    </ThemeProvider>
  </BrowserRouter>
  );
}

export default App;
