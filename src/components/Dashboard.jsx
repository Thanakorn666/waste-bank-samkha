import React, { useMemo } from 'react';
import {
  Users,
  Wallet,
  ShieldCheck,
  Clock,
  TrendingUp,
  BarChart3,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  HeartHandshake,
  ChevronRight,
  Recycle,
} from 'lucide-react';

const THAI_MONTHS_SHORT = [
  'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.',
];

const formatMoney = (n) =>
  Number(n || 0).toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatShortDate = (iso) => {
  if (!iso) return '-';
  const d = new Date(iso);
  return `${d.getDate()} ${THAI_MONTHS_SHORT[d.getMonth()]} ${String(d.getFullYear() + 543).slice(-2)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export default function Dashboard({
  members,
  transactions,
  withdrawRequests,
  onNavigate,
}) {
  // 1. คำนวณ KPI หลักและกลุ่มสถานะสมาชิก
  const stats = useMemo(() => {
    const activeMembers = members.filter((m) => m.status !== 'deceased');
    const deceasedMembers = members.filter((m) => m.status === 'deceased');

    const protectedMembers = activeMembers.filter(
      (m) => Number(m.deposit_months) >= 6 && Number(m.balance) >= 300
    );
    const below300Members = activeMembers.filter(
      (m) => Number(m.deposit_months) >= 6 && Number(m.balance) < 300
    );
    const accumulatingMembers = activeMembers.filter(
      (m) => Number(m.deposit_months) < 6
    );

    const totalFund = activeMembers.reduce(
      (sum, m) => sum + Number(m.balance || 0),
      0
    );

    const pendingWithdrawals = withdrawRequests.filter(
      (r) => r.status === 'pending'
    );
    const pendingWithdrawTotal = pendingWithdrawals.reduce(
      (sum, r) => sum + Number(r.amount || 0),
      0
    );

    return {
      totalActive: activeMembers.length,
      totalDeceased: deceasedMembers.length,
      totalFund,
      protectedCount: protectedMembers.length,
      below300Members,
      accumulatingCount: accumulatingMembers.length,
      pendingWithdrawals,
      pendingWithdrawTotal,
    };
  }, [members, withdrawRequests]);

  // 2. กราฟที่ 1: ยอดเงินสะสมแยกหมู่ที่ 1–8
  const villageStats = useMemo(() => {
    const list = [1, 2, 3, 4, 5, 6, 7, 8].map((v) => {
      const vMembers = members.filter(
        (m) => Number(m.village) === v && m.status !== 'deceased'
      );
      const balance = vMembers.reduce((sum, m) => sum + Number(m.balance || 0), 0);
      return { village: v, count: vMembers.length, balance };
    });
    const maxBalance = Math.max(...list.map((v) => v.balance), 1);
    return { list, maxBalance };
  }, [members]);

  // 3. กราฟที่ 2: แนวโน้มยอดรับซื้อขยะ 6 เดือนล่าสุด
  const monthlyTrend = useMemo(() => {
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.push({
        key,
        label: `${THAI_MONTHS_SHORT[d.getMonth()]} ${String(d.getFullYear() + 543).slice(-2)}`,
        total: 0,
        count: 0,
      });
    }

    transactions.forEach((tx) => {
      if (tx.type !== 'deposit' || !tx.created_at) return;
      const ym = tx.created_at.slice(0, 7);
      const target = months.find((m) => m.key === ym);
      if (target) {
        target.total += Number(tx.total_amount || 0);
        target.count += 1;
      }
    });

    const maxTotal = Math.max(...months.map((m) => m.total), 1);
    return { months, maxTotal };
  }, [transactions]);

  // 4. กราฟที่ 3: อันดับขยะยอดฮิต (Top 5 จากประวัติรับซื้อ)
  const topWasteItems = useMemo(() => {
    const map = {};
    transactions.forEach((tx) => {
      if (tx.type !== 'deposit' || !Array.isArray(tx.items)) return;
      tx.items.forEach((it) => {
        const key = it.name || 'ไม่ระบุ';
        if (!map[key]) {
          map[key] = { name: key, unit: it.unit || 'กก.', qty: 0, baht: 0 };
        }
        map[key].qty += Number(it.totalQty || 0);
        map[key].baht += Number(it.subtotal || 0);
      });
    });

    const sorted = Object.values(map)
      .sort((a, b) => b.baht - a.baht || b.qty - a.qty)
      .slice(0, 5);
    const maxBaht = Math.max(...sorted.map((s) => s.baht), 1);
    return { sorted, maxBaht };
  }, [transactions]);

  // 5. รายการธุรกรรมล่าสุด 8 รายการ
  const recentTx = useMemo(() => transactions.slice(0, 8), [transactions]);

  const activeTotalSafe = Math.max(stats.totalActive, 1);
  const pctProtected = Math.round((stats.protectedCount / activeTotalSafe) * 100);
  const pctBelow300 = Math.round((stats.below300Members.length / activeTotalSafe) * 100);
  const pctAccum = Math.max(0, 100 - pctProtected - pctBelow300);

  return (
    <div className="space-y-5">
      {/* 1. การ์ด KPI 4 ตัวเลขหลัก */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div
          onClick={() => onNavigate('members')}
          className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs hover:border-emerald-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">สมาชิกที่ยังใช้งาน</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
            {stats.totalActive.toLocaleString('th-TH')}{' '}
            <span className="text-sm font-semibold text-slate-500">คน</span>
          </p>
          <p className="text-xs text-slate-400 mt-1">
            ปิดบัญชี/เสียชีวิต {stats.totalDeceased} คน • ครบ 8 หมู่บ้าน
          </p>
        </div>

        <div className="bg-emerald-950 text-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-300">เงินกองทุนสะสมรวม</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-800 text-emerald-300 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold mt-2 tracking-tight">
            {formatMoney(stats.totalFund)}{' '}
            <span className="text-sm font-semibold text-emerald-300">บ.</span>
          </p>
          <p className="text-xs text-emerald-300/80 mt-1">
            ยอดคงเหลือสุทธิของสมาชิกทั้งหมด
          </p>
        </div>

        <div
          onClick={() => onNavigate('members')}
          className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs hover:border-emerald-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">ผู้ได้รับสิทธิ์คุ้มครอง</span>
            <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
            {stats.protectedCount.toLocaleString('th-TH')}{' '}
            <span className="text-sm font-semibold text-sky-600">
              ({stats.totalActive > 0 ? pctProtected : 0}%)
            </span>
          </p>
          <p className="text-xs text-slate-400 mt-1">
            ฝากครบ 6 เดือน และคงเหลือ ≥ 300 บ.
          </p>
        </div>

        <div
          onClick={() => onNavigate('withdrawals')}
          className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs hover:border-amber-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">คิวรอจ่ายเงินถอน</span>
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-amber-700 mt-2">
            {stats.pendingWithdrawals.length}{' '}
            <span className="text-sm font-semibold text-slate-500">รายการ</span>
          </p>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            เตรียมเบิกเงินสด {formatMoney(stats.pendingWithdrawTotal)} บ.
          </p>
        </div>
      </div>

      {/* 2. กราฟวิเคราะห์ 4 มุมมอง */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* กราฟ 1: ยอดเงินออมแยกหมู่ที่ 1-8 */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-600" />
              <h3 className="font-bold text-slate-800 text-base">
                ยอดเงินออมสะสมแยกหมู่ที่ 1–8
              </h3>
            </div>
            <span className="text-xs text-slate-400">หน่วย: บาท</span>
          </div>

          <div className="space-y-3">
            {villageStats.list.map((v) => {
              const widthPct = Math.round((v.balance / villageStats.maxBalance) * 100);
              return (
                <div key={v.village} className="space-y-1">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-bold text-slate-700">
                      หมู่ที่ {v.village}{' '}
                      <span className="font-normal text-slate-400">({v.count} คน)</span>
                    </span>
                    <span className="font-bold text-emerald-700">
                      {formatMoney(v.balance)} บ.
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                      style={{ width: `${v.balance > 0 ? Math.max(widthPct, 3) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ฝั่งขวา: แนวโน้มรายเดือน + สัดส่วนสิทธิ์คุ้มครอง */}
        <div className="lg:col-span-5 space-y-4">
          {/* กราฟ 2: แนวโน้มยอดรับซื้อ 6 เดือนล่าสุด */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-slate-800 text-base">
                  ยอดรับซื้อขยะ 6 เดือนล่าสุด
                </h3>
              </div>
            </div>

            <div className="grid grid-cols-6 gap-2 items-end h-36 pt-4">
              {monthlyTrend.months.map((m) => {
                const heightPct = Math.round((m.total / monthlyTrend.maxTotal) * 100);
                return (
                  <div key={m.key} className="flex flex-col items-center h-full justify-end">
                    <span className="text-[10px] font-bold text-emerald-700 mb-1 truncate max-w-full">
                      {m.total > 0 ? Math.round(m.total).toLocaleString('th-TH') : '0'}
                    </span>
                    <div className="w-full max-w-[34px] bg-slate-100 rounded-t-lg h-24 flex items-end overflow-hidden">
                      <div
                        className="w-full bg-emerald-500 hover:bg-emerald-600 rounded-t-lg transition-all duration-500"
                        style={{ height: `${m.total > 0 ? Math.max(heightPct, 8) : 0}%` }}
                        title={`${m.label}: ${formatMoney(m.total)} บาท (${m.count} บิล)`}
                      />
                    </div>
                    <span className="text-[10px] text-slate-500 font-medium mt-1.5 whitespace-nowrap">
                      {m.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* กราฟ 3: สัดส่วนสถานะสิทธิ์สมาชิก */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h3 className="font-bold text-slate-800 text-base mb-3">
              สัดส่วนสถานะสิทธิ์คุ้มครอง
            </h3>

            {stats.totalActive === 0 ? (
              <p className="text-xs text-slate-400 py-3 text-center">ยังไม่มีข้อมูลสมาชิก</p>
            ) : (
              <>
                <div className="h-4 w-full rounded-full overflow-hidden flex bg-slate-100">
                  {stats.protectedCount > 0 && (
                    <div
                      className="bg-emerald-500 h-full"
                      style={{ width: `${pctProtected}%` }}
                      title={`ได้รับสิทธิ์คุ้มครอง: ${stats.protectedCount} คน`}
                    />
                  )}
                  {stats.below300Members.length > 0 && (
                    <div
                      className="bg-amber-400 h-full"
                      style={{ width: `${pctBelow300}%` }}
                      title={`ยอดต่ำกว่า 300 บ.: ${stats.below300Members.length} คน`}
                    />
                  )}
                  {stats.accumulatingCount > 0 && (
                    <div
                      className="bg-sky-400 h-full"
                      style={{ width: `${pctAccum}%` }}
                      title={`กำลังสะสมไม่ครบ 6 เดือน: ${stats.accumulatingCount} คน`}
                    />
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 mt-3 text-xs">
                  <div className="p-2 rounded-xl bg-emerald-50">
                    <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-1" />
                    <span className="text-slate-600">คุ้มครอง</span>
                    <p className="font-extrabold text-emerald-800 text-sm mt-0.5">
                      {stats.protectedCount} คน
                    </p>
                  </div>
                  <div className="p-2 rounded-xl bg-amber-50">
                    <span className="inline-block w-2 h-2 rounded-full bg-amber-400 mr-1" />
                    <span className="text-slate-600">&lt; 300 บ.</span>
                    <p className="font-extrabold text-amber-800 text-sm mt-0.5">
                      {stats.below300Members.length} คน
                    </p>
                  </div>
                  <div className="p-2 rounded-xl bg-sky-50">
                    <span className="inline-block w-2 h-2 rounded-full bg-sky-400 mr-1" />
                    <span className="text-slate-600">สะสมอยู่</span>
                    <p className="font-extrabold text-sky-800 text-sm mt-0.5">
                      {stats.accumulatingCount} คน
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 3. ส่วนล่าง: ขยะยอดฮิต + ธุรกรรมล่าสุด + แจ้งเตือนงานด่วน */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* ตารางธุรกรรมล่าสุด */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-slate-800 text-base">ธุรกรรมล่าสุด</h3>
            <span className="text-xs text-slate-400">
              ทั้งหมด {transactions.length} รายการ
            </span>
          </div>

          {recentTx.length === 0 ? (
            <div className="py-10 text-center text-slate-400 text-sm">
              ยังไม่มีประวัติการชั่งขยะหรือถอนเงิน
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentTx.map((tx) => {
                const isDeposit = tx.type === 'deposit';
                const isFuneral = tx.type === 'funeral_deduct';
                const amount = Number(tx.total_amount || 0);

                return (
                  <div
                    key={tx.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isDeposit
                            ? 'bg-emerald-100 text-emerald-700'
                            : isFuneral
                            ? 'bg-purple-100 text-purple-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {isDeposit ? (
                          <ArrowUpRight className="w-5 h-5" />
                        ) : isFuneral ? (
                          <HeartHandshake className="w-4 h-4" />
                        ) : (
                          <ArrowDownRight className="w-5 h-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-slate-800 truncate">
                          {tx.member_name}{' '}
                          <span className="text-xs font-normal text-slate-400">
                            (ม.{tx.village})
                          </span>
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {isDeposit
                            ? `ฝากขายขยะ ${Array.isArray(tx.items) ? tx.items.length : 0} ชนิด`
                            : tx.note || (isFuneral ? 'หักฌาปนกิจ' : 'ถอนเงิน')}
                          {' • '}
                          {formatShortDate(tx.created_at)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className={`font-extrabold text-sm ${
                          amount >= 0 ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {amount >= 0 ? '+' : ''}
                        {formatMoney(amount)} บ.
                      </p>
                      {Number(tx.points_earned) > 0 && (
                        <p className="text-[11px] font-bold text-amber-600">
                          +{tx.points_earned} แต้ม
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ฝั่งขวา: ขยะยอดฮิต + แจ้งเตือนงานด่วน */}
        <div className="lg:col-span-5 space-y-4">
          {/* กราฟ 4: อันดับขยะยอดฮิต */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center gap-2 mb-3">
              <Recycle className="w-5 h-5 text-emerald-600" />
              <h3 className="font-bold text-slate-800 text-base">
                5 อันดับขยะรับซื้อสูงสุด
              </h3>
            </div>

            {topWasteItems.sorted.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                เริ่มชั่งขยะที่หน้า POS เพื่อดูสถิติขยะยอดฮิต
              </p>
            ) : (
              <div className="space-y-2.5">
                {topWasteItems.sorted.map((it, idx) => {
                  const pct = Math.round((it.baht / topWasteItems.maxBaht) * 100);
                  return (
                    <div key={it.name} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-bold text-slate-700 truncate pr-2">
                          {idx + 1}. {it.name}
                        </span>
                        <span className="text-slate-600 shrink-0">
                          <strong>{Number(it.qty.toFixed(2))} {it.unit}</strong> ({formatMoney(it.baht)} บ.)
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-400 rounded-full"
                          style={{ width: `${Math.max(pct, 6)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* กล่องแจ้งเตือนงานด่วน */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              <h3 className="font-bold text-slate-800 text-base">แจ้งเตือนงานด่วน</h3>
            </div>

            {stats.pendingWithdrawals.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('withdrawals')}
                className="w-full p-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div>
                  <p className="text-xs font-bold text-amber-900">
                    มีคิวขอถอนเงินรอจ่าย {stats.pendingWithdrawals.length} รายการ
                  </p>
                  <p className="text-xs text-amber-700 mt-0.5">
                    ยอดต้องเบิกเงินสดรวม {formatMoney(stats.pendingWithdrawTotal)} บาท
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-amber-700 shrink-0" />
              </button>
            )}

            {stats.below300Members.length > 0 ? (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 space-y-1.5">
                <p className="text-xs font-bold text-rose-900">
                  สมาชิกฝากครบ 6 เดือน แต่ยอดต่ำกว่า 300 บ. ({stats.below300Members.length} คน)
                </p>
                <p className="text-[11px] text-rose-700">
                  ควรแจ้งให้ขายขยะเพิ่มเพื่อรักษาสิทธิ์คุ้มครอง:
                </p>
                <div className="flex flex-wrap gap-1 pt-1">
                  {stats.below300Members.slice(0, 6).map((m) => (
                    <span
                      key={m.id}
                      className="px-2 py-0.5 rounded-md bg-white border border-rose-200 text-[11px] font-semibold text-rose-800"
                    >
                      {m.full_name} (ม.{m.village}: {formatMoney(m.balance)} บ.)
                    </span>
                  ))}
                  {stats.below300Members.length > 6 && (
                    <span className="text-[11px] text-rose-700 font-bold px-1">
                      +{stats.below300Members.length - 6} คน
                    </span>
                  )}
                </div>
              </div>
            ) : (
              stats.pendingWithdrawals.length === 0 && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                  <p className="text-xs font-bold text-emerald-800">
                    เรียบร้อยดี ไม่มีรายการค้างหรือสมาชิกยอดต่ำกว่าเกณฑ์
                  </p>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}