import React, { useState } from 'react';
import {
  LayoutDashboard,
  Scale,
  Users,
  Wallet,
  HeartHandshake,
  Tag,
  FileSpreadsheet,
  Wifi,
  WifiOff,
  RefreshCw,
  Lock,
  Recycle,
  Menu,
  X,
} from 'lucide-react';
import PinLock from './components/PinLock';
import WastePOS from './components/WastePOS';
import Dashboard from './components/Dashboard';
import MembersPage from './components/MembersPage';
import WithdrawalsPage from './components/WithdrawalsPage';
import FuneralFundPage from './components/FuneralFundPage';
import PricesPage from './components/PricesPage';
import ReportsPage from './components/ReportsPage';
import { useWasteBankData } from './hooks/useWasteBankData';

const MENU_ITEMS = [
  { id: 'pos', label: 'จุดชั่งขยะ POS', shortLabel: 'ชั่งขยะ', icon: Scale },
  { id: 'dashboard', label: 'ภาพรวมแดชบอร์ด', shortLabel: 'ภาพรวม', icon: LayoutDashboard },
  { id: 'members', label: 'สมาชิก 8 หมู่บ้าน', shortLabel: 'สมาชิก', icon: Users },
  { id: 'withdrawals', label: 'คิวแจ้งถอนเงิน', shortLabel: 'คิวถอน', icon: Wallet },
  { id: 'funeral', label: 'หักฌาปนกิจ', shortLabel: 'ฌาปนกิจ', icon: HeartHandshake },
  { id: 'prices', label: 'ตั้งค่าราคาขยะ', shortLabel: 'ราคาขยะ', icon: Tag },
  { id: 'reports', label: 'รายงาน & Excel', shortLabel: 'Excel', icon: FileSpreadsheet },
];

export default function App() {
  const [isUnlocked, setIsUnlocked] = useState(
    () => localStorage.getItem('wb_is_unlocked') === 'true'
  );
  const [activeTab, setActiveTab] = useState('pos');
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  const data = useWasteBankData();

  const pendingWithdrawCount = data.withdrawRequests.filter(
    (r) => r.status === 'pending'
  ).length;

  const handleLock = () => {
    localStorage.removeItem('wb_is_unlocked');
    setIsUnlocked(false);
  };

  if (!isUnlocked) {
    return <PinLock onUnlock={() => setIsUnlocked(true)} />;
  }

  const isMoreTabActive = ['withdrawals', 'funeral', 'prices', 'reports'].includes(
    activeTab
  );

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 flex flex-col md:flex-row">
      {/* แถบเมนูซ้ายสีเขียวมรกตเข้ม (คอมพิวเตอร์ / แท็บเล็ต) */}
      <aside className="hidden md:flex md:w-64 bg-emerald-950 text-white flex-col justify-between shrink-0 sticky top-0 h-screen">
        <div>
          <div className="p-5 flex items-center gap-3 border-b border-emerald-900">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
              <Recycle className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-bold text-base leading-tight">ธนาคารขยะชุมชน</h1>
              <p className="text-xs text-emerald-300/80">กองทุน 8 หมู่บ้าน</p>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-4 py-3 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'text-emerald-100/80 hover:bg-emerald-900/70 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'withdrawals' && pendingWithdrawCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-400 text-emerald-950 text-xs font-extrabold">
                      {pendingWithdrawCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-emerald-900">
          <button
            onClick={handleLock}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-900/80 hover:bg-emerald-800 text-emerald-200 text-xs font-medium transition-colors cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            <span>ล็อกหน้าจอ (PIN)</span>
          </button>
        </div>
      </aside>

      {/* พื้นที่ทำงานหลักด้านขวา */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
        {/* แถบสถานะด้านบน */}
        <header className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-2 sticky top-0 z-20">
          <div className="flex items-center gap-2.5">
            <div className="md:hidden w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center">
              <Recycle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-base sm:text-lg leading-tight">
                {MENU_ITEMS.find((m) => m.id === activeTab)?.label}
              </h2>
              <p className="text-xs text-slate-400 hidden sm:block">
                รองรับการทำงานพร้อมกันหลายเครื่อง &amp; โหมดออฟไลน์ในพื้นที่อับสัญญาณ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {data.offlineQueue.length > 0 && (
              <button
                onClick={data.syncOfflineQueue}
                disabled={!data.isOnline || data.isSyncing}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold hover:bg-amber-200 disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${data.isSyncing ? 'animate-spin' : ''}`} />
                <span>รอซิงค์ {data.offlineQueue.length}</span>
              </button>
            )}

            <div
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${
                data.isOnline
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-orange-100 text-orange-800'
              }`}
            >
              {data.isOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-600" />
                  <span>ออนไลน์</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-orange-600" />
                  <span>ออฟไลน์</span>
                </>
              )}
            </div>

            <button
              onClick={handleLock}
              className="md:hidden p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200"
              title="ล็อกหน้าจอ"
            >
              <Lock className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* เนื้อหาของแต่ละแท็บ */}
        <main className="flex-1 p-3 sm:p-5 max-w-7xl w-full mx-auto">
          {activeTab === 'pos' && (
            <WastePOS
              members={data.members}
              wastePrices={data.wastePrices}
              recordDeposit={data.recordDeposit}
              updateWastePrice={data.updateWastePrice}
              addMember={data.addMember}
            />
          )}

          {activeTab === 'dashboard' && (
            <Dashboard
              members={data.members}
              transactions={data.transactions}
              withdrawRequests={data.withdrawRequests}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'members' && (
            <MembersPage
              members={data.members}
              transactions={data.transactions}
              withdrawRequests={data.withdrawRequests}
              addMember={data.addMember}
              updateMember={data.updateMember}
              deleteMember={data.deleteMember}
              requestWithdrawal={data.requestWithdrawal}
            />
          )}

          {activeTab === 'withdrawals' && (
            <WithdrawalsPage
              members={data.members}
              withdrawRequests={data.withdrawRequests}
              requestWithdrawal={data.requestWithdrawal}
              processWithdrawal={data.processWithdrawal}
            />
          )}

          {activeTab === 'funeral' && (
            <FuneralFundPage
              members={data.members}
              transactions={data.transactions}
              deductFuneralFund={data.deductFuneralFund}
            />
          )}

          {activeTab === 'prices' && (
            <PricesPage
              wastePrices={data.wastePrices}
              addWastePrice={data.addWastePrice}
              updateWastePrice={data.updateWastePrice}
              deleteWastePrice={data.deleteWastePrice}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsPage
              members={data.members}
              wastePrices={data.wastePrices}
              transactions={data.transactions}
              withdrawRequests={data.withdrawRequests}
              isOnline={data.isOnline}
              lastSyncedAt={data.lastSyncedAt}
              fetchAllFromServer={data.fetchAllFromServer}
            />
          )}
        </main>
      </div>

      {/* หน้าต่างเมนูเพิ่มเติมสำหรับมือถือ */}
      {mobileMoreOpen && (
        <div
          onClick={() => setMobileMoreOpen(false)}
          className="md:hidden fixed inset-0 z-40 bg-slate-900/50 flex items-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full rounded-t-3xl p-5 pb-24 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-800 text-base">เมนูจัดการกองทุน</h3>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                className="p-1.5 rounded-xl bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {MENU_ITEMS.slice(3).map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMoreOpen(false);
                    }}
                    className={`p-3.5 rounded-2xl border flex items-center gap-2.5 text-left ${
                      isActive
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 text-slate-800 border-slate-200'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span className="text-sm font-bold">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* แถบเมนูด้านล่างสำหรับจอมือถือแนวตั้ง */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 grid grid-cols-4 py-1.5 px-1 z-30">
        {MENU_ITEMS.slice(0, 3).map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setMobileMoreOpen(false);
              }}
              className={`flex flex-col items-center justify-center py-1 rounded-xl text-[11px] font-medium ${
                isActive ? 'text-emerald-700 font-bold' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}

        <button
          onClick={() => setMobileMoreOpen((v) => !v)}
          className={`relative flex flex-col items-center justify-center py-1 rounded-xl text-[11px] font-medium ${
            isMoreTabActive || mobileMoreOpen
              ? 'text-emerald-700 font-bold'
              : 'text-slate-500'
          }`}
        >
          <Menu className="w-5 h-5 mb-0.5" />
          <span>เมนูอื่น</span>
          {pendingWithdrawCount > 0 && (
            <span className="absolute top-0.5 right-4 w-4 h-4 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center">
              {pendingWithdrawCount}
            </span>
          )}
        </button>
      </nav>
    </div>
  );
}