import React, { useState, useMemo } from 'react';
import {
  Wallet,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Plus,
  X,
  Banknote,
  Clock,
  History,
} from 'lucide-react';

const formatMoney = (n) =>
  Number(n || 0).toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatDateTime = (iso) => {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('th-TH', {
    day: '2-digit',
    month: 'short',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function WithdrawalsPage({
  members,
  withdrawRequests,
  requestWithdrawal,
  processWithdrawal,
}) {
  const [viewTab, setViewTab] = useState('pending'); // 'pending' | 'history'
  const [villageFilter, setVillageFilter] = useState('all');

  // หน้าต่างสร้างคิวขอถอนใหม่จากหน้านี้โดยตรง
  const [showNewModal, setShowNewModal] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [amountInput, setAmountInput] = useState('');

  const pendingList = useMemo(
    () => withdrawRequests.filter((r) => r.status === 'pending'),
    [withdrawRequests]
  );

  const historyList = useMemo(
    () => withdrawRequests.filter((r) => r.status !== 'pending'),
    [withdrawRequests]
  );

  const displayedList = useMemo(() => {
    const base = viewTab === 'pending' ? pendingList : historyList;
    if (villageFilter === 'all') return base;
    return base.filter((r) => Number(r.village) === Number(villageFilter));
  }, [viewTab, pendingList, historyList, villageFilter]);

  // สรุปยอดเงินสดที่ต้องเบิกแยกหมู่ที่ 1-8 (เฉพาะรายการที่รอจ่าย)
  const cashSummaryByVillage = useMemo(() => {
    const villages = [1, 2, 3, 4, 5, 6, 7, 8].map((v) => {
      const items = pendingList.filter((r) => Number(r.village) === v);
      const sum = items.reduce((acc, r) => acc + Number(r.amount || 0), 0);
      return { village: v, count: items.length, total: sum };
    });
    const grandTotal = villages.reduce((acc, v) => acc + v.total, 0);
    return { villages, grandTotal };
  }, [pendingList]);

  // สมาชิกที่มีสิทธิ์ขอถอนเงิน (ยังไม่เสียชีวิต และยอดคงเหลือ > 300 บาท)
  const withdrawableMembers = useMemo(() => {
    return members
      .filter((m) => m.status !== 'deceased')
      .map((m) => {
        const pendingAmt = pendingList
          .filter((r) => r.member_id === m.id)
          .reduce((sum, r) => sum + Number(r.amount || 0), 0);
        const maxAmt = Math.max(
          0,
          Math.floor((Number(m.balance || 0) - 300 - pendingAmt) * 100) / 100
        );
        return { ...m, pendingAmt, maxAmt };
      })
      .filter((m) => m.maxAmt > 0);
  }, [members, pendingList]);

  const selectedMemberObj = useMemo(
    () => withdrawableMembers.find((m) => m.id === selectedMemberId) || null,
    [withdrawableMembers, selectedMemberId]
  );

  const handleCreateRequest = (e) => {
    e.preventDefault();
    if (!selectedMemberObj) return;
    const amt = parseFloat(amountInput);
    if (isNaN(amt) || amt <= 0 || amt > selectedMemberObj.maxAmt) return;

    requestWithdrawal({ member: selectedMemberObj, amount: amt });
    setShowNewModal(false);
    setSelectedMemberId('');
    setAmountInput('');
  };

  const handleConfirmPay = (req, remainingAfterPay, isGuardWarning) => {
    const warnText = isGuardWarning
      ? `\n\n⚠️ คำเตือน Auto-Guard: หากจ่ายยอดนี้ ยอดเงินคงเหลือจะเหลือ ${formatMoney(remainingAfterPay)} บ. (ต่ำกว่า 300 บาท)`
      : '';
    const ok = window.confirm(
      `ยืนยันการจ่ายเงินสดให้ "${req.member_name}" จำนวน ${formatMoney(req.amount)} บาท ใช่หรือไม่?${warnText}`
    );
    if (ok) {
      processWithdrawal(req.id, 'paid');
    }
  };

  const handleCancelRequest = (req) => {
    const ok = window.confirm(
      `ยืนยันยกเลิกคิวถอนเงินของ "${req.member_name}" (${formatMoney(req.amount)} บาท) ใช่หรือไม่?`
    );
    if (ok) {
      processWithdrawal(req.id, 'cancelled');
    }
  };

  return (
    <div className="space-y-4">
      {/* การ์ดสรุปยอดเตรียมเบิกเงินสด 8 หมู่บ้าน */}
      <div className="bg-emerald-950 text-white rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
              <Banknote className="w-4 h-4" />
              สรุปยอดเงินสดที่ต้องเตรียมเบิกจ่าย (คิวรอจ่ายทั้งหมด)
            </p>
            <p className="text-3xl font-extrabold mt-1">
              {formatMoney(cashSummaryByVillage.grandTotal)}{' '}
              <span className="text-base font-semibold text-emerald-300">บาท</span>
            </p>
            <p className="text-xs text-emerald-200/80 mt-0.5">
              รวม {pendingList.length} รายการ (คงเหลือติดบัญชีสมาชิกขั้นต่ำ 300 บาท)
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedMemberId('');
              setAmountInput('');
              setShowNewModal(true);
            }}
            className="px-4 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-emerald-950 font-extrabold text-sm flex items-center justify-center gap-1.5 shadow-sm cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>เพิ่มคิวขอถอนเงิน</span>
          </button>
        </div>

        {/* ตารางย่อยยอดเบิกแยก 8 หมู่บ้าน */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 pt-2 border-t border-emerald-800/80">
          {cashSummaryByVillage.villages.map((v) => (
            <button
              key={v.village}
              type="button"
              onClick={() =>
                setVillageFilter((prev) => (prev === v.village ? 'all' : v.village))
              }
              className={`p-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                villageFilter === v.village
                  ? 'bg-emerald-600 ring-2 ring-amber-300'
                  : v.total > 0
                  ? 'bg-emerald-900/90 hover:bg-emerald-800'
                  : 'bg-emerald-900/40 text-emerald-300/60'
              }`}
            >
              <p className="text-[11px] font-bold">
                หมู่ {v.village}{' '}
                {v.count > 0 && (
                  <span className="text-amber-300">({v.count})</span>
                )}
              </p>
              <p className="text-sm font-extrabold mt-0.5 truncate">
                {v.total > 0 ? `${formatMoney(v.total)}` : '0.00'}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* แถบสลับดูคิวรอจ่าย / ประวัติจ่ายแล้ว */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => setViewTab('pending')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer ${
              viewTab === 'pending'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>รอจ่ายเงิน ({pendingList.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setViewTab('history')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer ${
              viewTab === 'history'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <History className="w-4 h-4" />
            <span>ประวัติ ({historyList.length})</span>
          </button>
        </div>

        {villageFilter !== 'all' && (
          <button
            type="button"
            onClick={() => setVillageFilter('all')}
            className="px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <span>กำลังกรอง: หมู่ที่ {villageFilter}</span>
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* รายการคิวถอนเงิน */}
      {displayedList.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400">
          <Wallet className="w-10 h-10 mx-auto mb-2 opacity-40" />
          <p className="text-sm font-semibold">
            {viewTab === 'pending'
              ? 'ไม่มีคิวแจ้งถอนเงินที่รอจ่าย'
              : 'ยังไม่มีประวัติการจ่ายเงินถอน'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {displayedList.map((req) => {
            const member = members.find((m) => m.id === req.member_id);
            const currentBal = Number(member?.balance || 0);
            const remainingAfterPay = Number((currentBal - Number(req.amount)).toFixed(2));
            const isInsufficient = member && currentBal < Number(req.amount);
            const isBelow300Warning = member && remainingAfterPay < 300;

            return (
              <div
                key={req.id}
                className={`bg-white rounded-2xl border p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  viewTab === 'pending' && isBelow300Warning
                    ? 'border-amber-300 bg-amber-50/30'
                    : 'border-slate-200'
                }`}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-xs font-bold">
                      หมู่ {req.village}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      {req.member_code}
                    </span>
                    <h4 className="font-bold text-slate-900 text-base">
                      {req.member_name}
                    </h4>
                  </div>

                  <p className="text-xs text-slate-500">
                    แจ้งขอถอนเมื่อ: {formatDateTime(req.requested_at)}
                    {req.paid_at && ` • จ่ายเมื่อ: ${formatDateTime(req.paid_at)}`}
                  </p>

                  {viewTab === 'pending' && member && (
                    <div className="flex items-center gap-2 flex-wrap text-xs pt-0.5">
                      <span className="text-slate-600">
                        ยอดปัจจุบัน:{' '}
                        <strong className="text-slate-900">{formatMoney(currentBal)} บ.</strong>
                      </span>
                      <span className="text-slate-300">|</span>
                      <span className="text-slate-600">
                        คงเหลือหลังจ่าย:{' '}
                        <strong
                          className={
                            remainingAfterPay < 300 ? 'text-rose-600' : 'text-emerald-700'
                          }
                        >
                          {formatMoney(remainingAfterPay)} บ.
                        </strong>
                      </span>
                    </div>
                  )}

                  {/* ระบบ Auto-Guard เตือนเมื่อยอดเปลี่ยนระหว่างเดือน */}
                  {viewTab === 'pending' && isBelow300Warning && (
                    <div className="mt-2 p-2.5 rounded-xl bg-amber-100 border border-amber-300 text-amber-900 text-xs flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                      <div>
                        <strong>Auto-Guard แจ้งเตือน:</strong>{' '}
                        {isInsufficient
                          ? 'ยอดเงินปัจจุบันไม่พอจ่ายตามจำนวนที่ขอ (อาจถูกหักฌาปนกิจระหว่างเดือน) กรุณายกเลิกคิวนี้แล้วสร้างยอดใหม่'
                          : `หากจ่ายเต็มจำนวน ยอดคงเหลือจะต่ำกว่าเกณฑ์ 300 บาท (ยอดถอนปลอดภัยสูงสุดตอนนี้คือ ${formatMoney(
                              Math.max(0, currentBal - 300)
                            )} บ.)`}
                      </div>
                    </div>
                  )}
                </div>

                {/* ฝั่งขวา: จำนวนเงิน + ปุ่มดำเนินการ */}
                <div className="flex items-center justify-between md:justify-end gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                  <div className="text-left md:text-right">
                    <p className="text-[11px] text-slate-400">ยอดขอถอน</p>
                    <p className="text-xl font-extrabold text-amber-700">
                      {formatMoney(req.amount)} บ.
                    </p>
                  </div>

                  {viewTab === 'pending' ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isInsufficient}
                        onClick={() =>
                          handleConfirmPay(req, remainingAfterPay, isBelow300Warning)
                        }
                        className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>จ่ายเงินแล้ว</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancelRequest(req)}
                        className="p-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                        title="ยกเลิกคิวถอน"
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold ${
                        req.status === 'paid'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {req.status === 'paid' ? 'จ่ายเงินแล้ว' : 'ยกเลิกแล้ว'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* หน้าต่างสร้างคิวขอถอนเงินใหม่ */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleCreateRequest}
            className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden"
          >
            <div className="bg-emerald-950 text-white px-5 py-4 flex items-center justify-between">
              <h3 className="font-bold text-base">เพิ่มคิวแจ้งถอนเงินล่วงหน้า</h3>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {withdrawableMembers.length === 0 ? (
                <div className="py-6 text-center text-slate-500 text-sm">
                  ยังไม่มีสมาชิกที่มียอดเงินเกิน 300 บาท สำหรับขอถอนเงิน
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      เลือกสมาชิก (แสดงเฉพาะผู้ที่มียอดเกิน 300 บ.)
                    </label>
                    <select
                      required
                      value={selectedMemberId}
                      onChange={(e) => {
                        setSelectedMemberId(e.target.value);
                        setAmountInput('');
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold"
                    >
                      <option value="">-- เลือกสมาชิก --</option>
                      {withdrawableMembers.map((m) => (
                        <option key={m.id} value={m.id}>
                          หมู่ {m.village} • {m.full_name} (ถอนได้สูงสุด {formatMoney(m.maxAmt)} บ.)
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedMemberObj && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-600">ยอดคงเหลือปัจจุบัน</span>
                        <strong className="text-slate-900">
                          {formatMoney(selectedMemberObj.balance)} บ.
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">กันไว้ติดบัญชีขั้นต่ำ</span>
                        <strong className="text-slate-700">300.00 บ.</strong>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-emerald-200 text-emerald-800">
                        <span className="font-bold">ยอดที่ขอถอนได้สูงสุด</span>
                        <strong className="text-sm">
                          {formatMoney(selectedMemberObj.maxAmt)} บ.
                        </strong>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      จำนวนเงินที่ต้องการถอน (บาท)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      max={selectedMemberObj ? selectedMemberObj.maxAmt : undefined}
                      required
                      disabled={!selectedMemberObj}
                      placeholder="ระบุจำนวนเงิน..."
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-base font-bold disabled:bg-slate-100"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowNewModal(false)}
                      className="py-3 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm cursor-pointer"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="submit"
                      disabled={!selectedMemberObj || !amountInput}
                      className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold text-sm cursor-pointer"
                    >
                      บันทึกเข้าคิวถอน
                    </button>
                  </div>
                </>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}