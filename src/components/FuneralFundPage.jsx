import React, { useState, useMemo } from 'react';
import {
  HeartHandshake,
  AlertTriangle,
  CheckCircle2,
  Users,
  Search,
  ShieldCheck,
} from 'lucide-react';

const formatMoney = (n) =>
  Number(n || 0).toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatDate = (iso) => {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString('th-TH', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export default function FuneralFundPage({
  members,
  transactions,
  deductFuneralFund,
}) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [deductAmount, setDeductAmount] = useState(20);
  const [resultBanner, setResultBanner] = useState(null);

  const activeMembers = useMemo(
    () => members.filter((m) => m.status !== 'deceased'),
    [members]
  );

  const filteredActive = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activeMembers;
    return activeMembers.filter(
      (m) =>
        m.full_name.toLowerCase().includes(q) ||
        m.member_code.toLowerCase().includes(q) ||
        `หมู่ ${m.village}`.includes(q)
    );
  }, [activeMembers, search]);

  const selectedDeceased = useMemo(
    () => activeMembers.find((m) => m.id === selectedId) || null,
    [activeMembers, selectedId]
  );

  // คำนวณผู้ร่วมสมทบ (สมาชิก active อื่นๆ ที่ฝากครบ 6 เดือน และยอด >= 300)
  const eligibleContributors = useMemo(() => {
    return activeMembers.filter(
      (m) =>
        m.id !== selectedId &&
        Number(m.deposit_months) >= 6 &&
        Number(m.balance) >= 300
    );
  }, [activeMembers, selectedId]);

  const willDropBelow300Count = useMemo(() => {
    const amt = Number(deductAmount || 0);
    return eligibleContributors.filter(
      (m) => Number(m.balance) - amt < 300
    ).length;
  }, [eligibleContributors, deductAmount]);

  const totalPayout = eligibleContributors.length * Number(deductAmount || 0);

  // สรุปประวัติการหักฌาปนกิจที่ผ่านมา (จัดกลุ่มตามหมายเหตุ)
  const funeralHistory = useMemo(() => {
    const map = {};
    transactions
      .filter((tx) => tx.type === 'funeral_deduct')
      .forEach((tx) => {
        const key = tx.note || 'หักฌาปนกิจ';
        if (!map[key]) {
          map[key] = {
            note: key,
            date: tx.created_at,
            count: 0,
            totalCollected: 0,
          };
        }
        map[key].count += 1;
        map[key].totalCollected += Math.abs(Number(tx.total_amount || 0));
      });
    return Object.values(map).sort(
      (a, b) => new Date(b.date) - new Date(a.date)
    );
  }, [transactions]);

  const handleConfirmDeduct = () => {
    if (!selectedDeceased) return;
    const amt = Number(deductAmount);
    if (isNaN(amt) || amt <= 0) return;

    const ok = window.confirm(
      `ยืนยันดำเนินการหักเงินฌาปนกิจ?\n\n` +
        `• ผู้เสียชีวิต: ${selectedDeceased.full_name} (หมู่ ${selectedDeceased.village})\n` +
        `• ปรับสถานะเป็น: ปิดบัญชี/เสียชีวิต\n` +
        `• หักเงินสมาชิกผู้มีสิทธิ์คุ้มครอง: ${eligibleContributors.length} คน × ${amt} บาท\n` +
        `• ยอดเงินสงเคราะห์รวม: ${formatMoney(totalPayout)} บาท\n\n` +
        `กรุณาตรวจสอบให้ถูกต้องก่อนกดตกลง`
    );

    if (!ok) return;

    const count = deductFuneralFund({
      deceasedMemberId: selectedDeceased.id,
      deductAmount: amt,
    });

    setResultBanner({
      deceasedName: selectedDeceased.full_name,
      village: selectedDeceased.village,
      contributorCount: count,
      totalPayout: count * amt,
    });
    setSelectedId('');
  };

  return (
    <div className="space-y-5">
      {/* แถบแจ้งผลสำเร็จ */}
      {resultBanner && (
        <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-4 flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
          <div className="text-sm text-emerald-900">
            <p className="font-bold">
              ดำเนินการหักเงินฌาปนกิจให้ {resultBanner.deceasedName} (หมู่ {resultBanner.village}) เรียบร้อยแล้ว
            </p>
            <p className="text-xs text-emerald-700 mt-0.5">
              หักเงินจากสมาชิกผู้มีสิทธิ์คุ้มครองจำนวน {resultBanner.contributorCount} คน รวมเป็นเงินสงเคราะห์{' '}
              <strong>{formatMoney(resultBanner.totalPayout)} บาท</strong>
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ฝั่งซ้าย: เลือกสมาชิกที่เสียชีวิต */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-base">
                1. เลือกสมาชิกที่เสียชีวิต
              </h3>
              <p className="text-xs text-slate-500">
                ระบบจะปิดบัญชีสมาชิกท่านนี้ และหักเงินสมทบจากผู้ได้รับสิทธิ์คุ้มครองทั้งหมด
              </p>
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="ค้นหาชื่อ หรือ รหัสสมาชิก..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
            {filteredActive.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                ไม่พบรายชื่อสมาชิกที่ยังเปิดบัญชีอยู่
              </p>
            ) : (
              filteredActive.map((m) => {
                const isSelected = m.id === selectedId;
                const isProtected =
                  Number(m.deposit_months) >= 6 && Number(m.balance) >= 300;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedId(m.id)}
                    className={`w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-purple-50 ring-1 ring-inset ring-purple-400'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-800 truncate">
                        {m.full_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        หมู่ {m.village} • {m.member_code} • ฝาก {m.deposit_months} เดือน
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-emerald-700">
                        {formatMoney(m.balance)} บ.
                      </p>
                      {isProtected ? (
                        <span className="text-[11px] font-semibold text-emerald-600 flex items-center justify-end gap-0.5">
                          <ShieldCheck className="w-3 h-3" /> มีสิทธิ์คุ้มครอง
                        </span>
                      ) : (
                        <span className="text-[11px] text-amber-600 font-medium">
                          ยังไม่เข้าเกณฑ์คุ้มครอง
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* ฝั่งขวา: สรุปการหักเงินและปุ่มยืนยัน */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <h3 className="font-bold text-slate-800 text-base">
            2. ตรวจสอบยอดและยืนยันการหักเงิน
          </h3>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              อัตราหักเงินฌาปนกิจต่อราย (บาท)
            </label>
            <input
              type="number"
              min="1"
              value={deductAmount}
              onChange={(e) => setDeductAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-base font-bold"
            />
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">ผู้เสียชีวิตที่เลือก</span>
              <strong className="text-slate-900">
                {selectedDeceased
                  ? `${selectedDeceased.full_name} (ม.${selectedDeceased.village})`
                  : 'ยังไม่ได้เลือก'}
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 flex items-center gap-1">
                <Users className="w-4 h-4" /> ผู้มีสิทธิ์ร่วมหักเงิน
              </span>
              <strong className="text-emerald-700">
                {eligibleContributors.length} คน
              </strong>
            </div>
            <div className="flex justify-between items-baseline pt-2 border-t border-slate-200">
              <span className="font-bold text-slate-700">ยอดเงินสงเคราะห์รวม</span>
              <span className="text-2xl font-extrabold text-purple-700">
                {formatMoney(totalPayout)} บ.
              </span>
            </div>
          </div>

          {selectedDeceased && willDropBelow300Count > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                หลังหักรอบนี้ จะมีสมาชิก <strong>{willDropBelow300Count} คน</strong> ที่ยอดเงินลดลงต่ำกว่า 300 บาท (ระบบจะแจ้งเตือนให้ขายขยะทดแทนในหน้าแดชบอร์ดอัตโนมัติ)
              </span>
            </div>
          )}

          <button
            type="button"
            disabled={!selectedDeceased || eligibleContributors.length === 0}
            onClick={handleConfirmDeduct}
            className="w-full py-3.5 rounded-xl bg-purple-700 hover:bg-purple-800 disabled:opacity-40 text-white font-bold text-sm shadow-sm cursor-pointer transition-colors"
          >
            ยืนยันหักเงิน -{deductAmount} บาท พร้อมกัน ({eligibleContributors.length} คน)
          </button>
        </div>
      </div>

      {/* ประวัติการหักฌาปนกิจย้อนหลัง */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <h3 className="font-bold text-slate-800 text-base mb-3">
          ประวัติการหักเงินฌาปนกิจที่ผ่านมา
        </h3>
        {funeralHistory.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-6">
            ยังไม่มีประวัติการหักเงินฌาปนกิจในระบบ
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {funeralHistory.map((h, idx) => (
              <div
                key={idx}
                className="py-3 flex items-center justify-between gap-3 text-sm"
              >
                <div>
                  <p className="font-bold text-slate-800">{h.note}</p>
                  <p className="text-xs text-slate-500">
                    วันที่ {formatDate(h.date)} • หักจากสมาชิก {h.count} คน
                  </p>
                </div>
                <span className="font-extrabold text-purple-700 shrink-0">
                  {formatMoney(h.totalCollected)} บาท
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}