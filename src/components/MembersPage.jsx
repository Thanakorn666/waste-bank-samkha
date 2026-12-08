import React, { useState, useMemo } from 'react';
import {
  Search,
  UserPlus,
  Pencil,
  Trash2,
  History,
  X,
  ShieldCheck,
  AlertTriangle,
  Banknote,
  Coins,
  Phone,
  CheckCircle2,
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

const getProtectionInfo = (m) => {
  if (m.status === 'deceased') {
    return {
      key: 'deceased',
      label: 'ปิดบัญชี/เสียชีวิต',
      className: 'bg-slate-200 text-slate-700',
    };
  }
  const months = Number(m.deposit_months || 0);
  const bal = Number(m.balance || 0);
  if (months >= 6 && bal >= 300) {
    return {
      key: 'protected',
      label: 'ได้รับสิทธิ์คุ้มครอง',
      className: 'bg-emerald-100 text-emerald-800',
    };
  }
  if (months >= 6 && bal < 300) {
    return {
      key: 'below300',
      label: 'ต่ำกว่า 300 บ.',
      className: 'bg-amber-100 text-amber-800',
    };
  }
  return {
    key: 'accumulating',
    label: `สะสม ${months}/6 เดือน`,
    className: 'bg-sky-100 text-sky-800',
  };
};

export default function MembersPage({
  members,
  transactions,
  withdrawRequests,
  addMember,
  updateMember,
  deleteMember,
  requestWithdrawal,
}) {
  const [search, setSearch] = useState('');
  const [villageFilter, setVillageFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // หน้าต่างเพิ่ม / แก้ไขสมาชิก
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [formData, setFormData] = useState({
    village: 1,
    member_code: '',
    full_name: '',
    phone: '',
    deposit_months: 0,
    balance: 0,
    hazard_points: 0,
    status: 'active',
  });

  // หน้าต่างดูประวัติ + แจ้งถอนเงินล่วงหน้า
  const [detailMemberId, setDetailMemberId] = useState(null);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawSuccessMsg, setWithdrawSuccessMsg] = useState('');

  const detailMember = useMemo(
    () => members.find((m) => m.id === detailMemberId) || null,
    [members, detailMemberId]
  );

  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      const matchVillage =
        villageFilter === 'all' || Number(m.village) === Number(villageFilter);
      const info = getProtectionInfo(m);
      const matchStatus = statusFilter === 'all' || info.key === statusFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        m.full_name.toLowerCase().includes(q) ||
        m.member_code.toLowerCase().includes(q) ||
        (m.phone || '').toLowerCase().includes(q);
      return matchVillage && matchStatus && matchSearch;
    });
  }, [members, villageFilter, statusFilter, search]);

  const filteredTotalBalance = useMemo(
    () => filteredMembers.reduce((sum, m) => sum + Number(m.balance || 0), 0),
    [filteredMembers]
  );

  const suggestCode = (villageNum) => {
    const count = members.filter((m) => Number(m.village) === Number(villageNum)).length;
    return `M${String(villageNum).padStart(2, '0')}-${String(count + 1).padStart(3, '0')}`;
  };

  const openAddModal = () => {
    const v = villageFilter === 'all' ? 1 : Number(villageFilter);
    setEditingMember(null);
    setFormData({
      village: v,
      member_code: suggestCode(v),
      full_name: '',
      phone: '',
      deposit_months: 0,
      balance: 0,
      hazard_points: 0,
      status: 'active',
    });
    setShowFormModal(true);
  };

  const openEditModal = (m) => {
    setEditingMember(m);
    setFormData({
      village: Number(m.village),
      member_code: m.member_code,
      full_name: m.full_name,
      phone: m.phone || '',
      deposit_months: Number(m.deposit_months || 0),
      balance: Number(m.balance || 0),
      hazard_points: Number(m.hazard_points || 0),
      status: m.status || 'active',
    });
    setShowFormModal(true);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!formData.full_name.trim() || !formData.member_code.trim()) return;

    const payload = {
      village: Number(formData.village),
      member_code: formData.member_code.trim(),
      full_name: formData.full_name.trim(),
      phone: formData.phone.trim(),
      deposit_months: Number(formData.deposit_months || 0),
      balance: Number(formData.balance || 0),
      hazard_points: Number(formData.hazard_points || 0),
      status: formData.status,
    };

    if (editingMember) {
      updateMember(editingMember.id, payload);
    } else {
      addMember(payload);
    }
    setShowFormModal(false);
  };

  const handleDelete = (m) => {
    const ok = window.confirm(
      `ยืนยันการลบสมาชิก "${m.full_name}" (${m.member_code}) ใช่หรือไม่?\nประวัติธุรกรรมของสมาชิกคนนี้จะถูกลบออกด้วย`
    );
    if (ok) {
      deleteMember(m.id);
      if (detailMemberId === m.id) setDetailMemberId(null);
    }
  };

  // ข้อมูลประวัติและสิทธิ์ถอนเงินของสมาชิกที่เปิดดู
  const detailMemberTx = useMemo(() => {
    if (!detailMember) return [];
    return transactions.filter((t) => t.member_id === detailMember.id);
  }, [detailMember, transactions]);

  const detailPendingWithdraw = useMemo(() => {
    if (!detailMember) return 0;
    return withdrawRequests
      .filter((r) => r.member_id === detailMember.id && r.status === 'pending')
      .reduce((sum, r) => sum + Number(r.amount || 0), 0);
  }, [detailMember, withdrawRequests]);

  const maxWithdrawable = useMemo(() => {
    if (!detailMember || detailMember.status === 'deceased') return 0;
    const excess = Number(detailMember.balance || 0) - 300 - detailPendingWithdraw;
    return Math.max(0, Math.floor(excess * 100) / 100);
  }, [detailMember, detailPendingWithdraw]);

  const handleRequestWithdraw = (e) => {
    e.preventDefault();
    if (!detailMember) return;
    const amt = parseFloat(withdrawAmount);
    if (isNaN(amt) || amt <= 0 || amt > maxWithdrawable) return;

    requestWithdrawal({ member: detailMember, amount: amt });
    setWithdrawAmount('');
    setWithdrawSuccessMsg(`บันทึกคิวแจ้งถอน ${formatMoney(amt)} บาท เรียบร้อยแล้ว`);
    setTimeout(() => setWithdrawSuccessMsg(''), 3500);
  };

  return (
    <div className="space-y-4">
      {/* แถบค้นหา + ปุ่มเพิ่มสมาชิก */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="ค้นหาชื่อ-นามสกุล, รหัสสมาชิก, เบอร์โทร..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 bg-white"
          >
            <option value="all">ทุกสถานะสิทธิ์</option>
            <option value="protected">✅ ได้รับสิทธิ์คุ้มครอง</option>
            <option value="below300">⚠️ ต่ำกว่า 300 บ.</option>
            <option value="accumulating">🔵 กำลังสะสม (&lt; 6 เดือน)</option>
            <option value="deceased">⚫ ปิดบัญชี/เสียชีวิต</option>
          </select>

          <button
            type="button"
            onClick={openAddModal}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>เพิ่มสมาชิกใหม่</span>
          </button>
        </div>

        {/* แท็บกรองหมู่ที่ 1-8 */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setVillageFilter('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer ${
              villageFilter === 'all'
                ? 'bg-emerald-700 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            ทุกหมู่บ้าน ({members.length})
          </button>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((v) => {
            const cnt = members.filter((m) => Number(m.village) === v).length;
            return (
              <button
                key={v}
                type="button"
                onClick={() => setVillageFilter(v)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer ${
                  villageFilter === v
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                หมู่ {v} ({cnt})
              </button>
            );
          })}
        </div>

        {/* แถบสรุปยอดตามที่กรอง */}
        <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
          <span>
            แสดง <strong>{filteredMembers.length}</strong> รายชื่อ
          </span>
          <span>
            ยอดเงินสะสมรวมกลุ่มนี้:{' '}
            <strong className="text-emerald-700 text-sm">
              {formatMoney(filteredTotalBalance)} บาท
            </strong>
          </span>
        </div>
      </div>

      {/* รายชื่อสมาชิก: ตารางสำหรับคอมพิวเตอร์ */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
              <tr>
                <th className="py-3 px-4">รหัส / หมู่</th>
                <th className="py-3 px-4">ชื่อ - นามสกุล</th>
                <th className="py-3 px-4 text-center">ฝากสะสม</th>
                <th className="py-3 px-4 text-right">ยอดเงินคงเหลือ</th>
                <th className="py-3 px-4 text-center">แต้มอันตราย</th>
                <th className="py-3 px-4 text-center">สถานะสิทธิ์</th>
                <th className="py-3 px-4 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    ไม่พบรายชื่อสมาชิกตามเงื่อนไขที่เลือก
                  </td>
                </tr>
              ) : (
                filteredMembers.map((m) => {
                  const status = getProtectionInfo(m);
                  return (
                    <tr key={m.id} className="hover:bg-emerald-50/40 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-xs font-bold mr-2">
                          ม.{m.village}
                        </span>
                        <span className="font-mono text-xs font-semibold text-slate-600">
                          {m.member_code}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-800">{m.full_name}</p>
                        {m.phone && (
                          <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3" /> {m.phone}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-slate-700">
                        {m.deposit_months} เดือน
                      </td>
                      <td className="py-3 px-4 text-right font-extrabold text-emerald-700 whitespace-nowrap">
                        {formatMoney(m.balance)} บ.
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-amber-600">
                        {m.hazard_points || 0}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${status.className}`}
                        >
                          {status.key === 'protected' && <ShieldCheck className="w-3.5 h-3.5" />}
                          {status.key === 'below300' && <AlertTriangle className="w-3.5 h-3.5" />}
                          {status.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setDetailMemberId(m.id);
                              setWithdrawAmount('');
                              setWithdrawSuccessMsg('');
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                            title="ดูประวัติและแจ้งถอนเงิน"
                          >
                            <History className="w-3.5 h-3.5" />
                            <span>ประวัติ/ถอน</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(m)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                            title="แก้ไขข้อมูล"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(m)}
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            title="ลบสมาชิก"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* รายชื่อสมาชิก: การ์ดสำหรับมือถือ */}
      <div className="md:hidden space-y-2.5">
        {filteredMembers.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-sm">
            ไม่พบรายชื่อสมาชิกตามเงื่อนไขที่เลือก
          </div>
        ) : (
          filteredMembers.map((m) => {
            const status = getProtectionInfo(m);
            return (
              <div
                key={m.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center shrink-0">
                      ม.{m.village}
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 text-sm truncate">
                        {m.full_name}
                      </p>
                      <p className="text-xs text-slate-500 font-mono">
                        {m.member_code} • ฝาก {m.deposit_months} เดือน
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${status.className}`}
                  >
                    {status.label}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <div>
                    <p className="text-[11px] text-slate-400">ยอดเงินสะสม</p>
                    <p className="text-lg font-extrabold text-emerald-700">
                      {formatMoney(m.balance)} บ.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setDetailMemberId(m.id);
                        setWithdrawAmount('');
                        setWithdrawSuccessMsg('');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                    >
                      ประวัติ / ถอน
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(m)}
                      className="p-2 rounded-xl bg-slate-100 text-slate-600"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(m)}
                      className="p-2 rounded-xl bg-rose-50 text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* หน้าต่างเพิ่ม / แก้ไขข้อมูลสมาชิก */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleFormSubmit}
            className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="bg-emerald-950 text-white px-5 py-4 flex items-center justify-between">
              <h3 className="font-bold text-base">
                {editingMember ? 'แก้ไขข้อมูลสมาชิก' : 'เพิ่มสมาชิกใหม่'}
              </h3>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">หมู่บ้าน</label>
                  <select
                    value={formData.village}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setFormData((prev) => ({
                        ...prev,
                        village: v,
                        member_code: editingMember ? prev.member_code : suggestCode(v),
                      }));
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-bold"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((v) => (
                      <option key={v} value={v}>หมู่ที่ {v}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">รหัสสมาชิก</label>
                  <input
                    type="text"
                    required
                    value={formData.member_code}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, member_code: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">ชื่อ - นามสกุล</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น นางสมศรี รักสะอาด"
                  value={formData.full_name}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, full_name: e.target.value }))
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  เบอร์โทรศัพท์ (ไม่บังคับ)
                </label>
                <input
                  type="tel"
                  placeholder="08x-xxx-xxxx"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              {/* ส่วนปรับยอดเริ่มต้น (มีประโยชน์ตอนย้ายข้อมูลจากสมุดเดิมหรือแก้ยอดผิด) */}
              <div className="pt-2 border-t border-slate-100">
                <p className="text-xs font-bold text-emerald-700 mb-2">
                  ยอดยกมา / ปรับปรุงยอดบัญชี
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      ฝากแล้ว (เดือน)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.deposit_months}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, deposit_months: e.target.value }))
                      }
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      ยอดเงิน (บาท)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.balance}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, balance: e.target.value }))
                      }
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      แต้มอันตราย
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.hazard_points}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, hazard_points: e.target.value }))
                      }
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm font-bold"
                    />
                  </div>
                </div>
              </div>

              {editingMember && (
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">สถานะบัญชี</label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, status: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold"
                  >
                    <option value="active">ใช้งานปกติ (Active)</option>
                    <option value="deceased">ปิดบัญชี / เสียชีวิต</option>
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="py-3 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
                >
                  บันทึกข้อมูล
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* หน้าต่างดูประวัติธุรกรรม + แจ้งถอนเงินล่วงหน้า */}
      {detailMember && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="bg-emerald-950 text-white px-5 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base">{detailMember.full_name}</h3>
                <p className="text-xs text-emerald-300">
                  หมู่ที่ {detailMember.village} • รหัส {detailMember.member_code}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailMemberId(null)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {/* สรุปสถานะบัญชีรายคน */}
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200">
                  <p className="text-[11px] text-emerald-700 font-semibold">ยอดเงินคงเหลือ</p>
                  <p className="text-base sm:text-lg font-extrabold text-emerald-900 mt-0.5">
                    {formatMoney(detailMember.balance)} บ.
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200">
                  <p className="text-[11px] text-sky-700 font-semibold">ฝากสะสม</p>
                  <p className="text-base sm:text-lg font-extrabold text-sky-900 mt-0.5">
                    {detailMember.deposit_months} เดือน
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200">
                  <p className="text-[11px] text-amber-700 font-semibold">แต้มอันตราย</p>
                  <p className="text-base sm:text-lg font-extrabold text-amber-900 mt-0.5 flex items-center justify-center gap-1">
                    <Coins className="w-4 h-4" />
                    {detailMember.hazard_points || 0}
                  </p>
                </div>
              </div>

              {/* กล่องแจ้งถอนเงินล่วงหน้า (คงเหลือขั้นต่ำ 300 บาท) */}
              {detailMember.status !== 'deceased' && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Banknote className="w-4 h-4 text-emerald-600" />
                      แจ้งขอถอนเงินล่วงหน้า (คงเหลือติดบัญชีขั้นต่ำ 300 บ.)
                    </span>
                  </div>

                  {detailPendingWithdraw > 0 && (
                    <p className="text-xs text-amber-700 font-semibold">
                      * มีคิวรอจ่ายเงินถอนเดิมอยู่แล้ว {formatMoney(detailPendingWithdraw)} บาท
                    </p>
                  )}

                  {withdrawSuccessMsg && (
                    <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{withdrawSuccessMsg}</span>
                    </div>
                  )}

                  {maxWithdrawable > 0 ? (
                    <form onSubmit={handleRequestWithdraw} className="flex gap-2">
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        max={maxWithdrawable}
                        required
                        placeholder={`ถอนได้สูงสุด ${formatMoney(maxWithdrawable)} บ.`}
                        value={withdrawAmount}
                        onChange={(e) => setWithdrawAmount(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold bg-white"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shrink-0 cursor-pointer"
                      >
                        ส่งเข้าคิวถอน
                      </button>
                    </form>
                  ) : (
                    <p className="text-xs text-slate-500">
                      ยังไม่สามารถขอถอนได้ (ต้องมียอดเงินคงเหลือมากกว่า 300.00 บาท)
                    </p>
                  )}
                </div>
              )}

              {/* ประวัติธุรกรรมย้อนหลัง */}
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase mb-2">
                  ประวัติรายการล่าสุด ({detailMemberTx.length})
                </h4>
                {detailMemberTx.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6 bg-slate-50 rounded-xl">
                    ยังไม่มีประวัติการทำรายการ
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
                    {detailMemberTx.map((tx) => {
                      const amt = Number(tx.total_amount || 0);
                      return (
                        <div
                          key={tx.id}
                          className="p-3 bg-white flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-slate-800">
                              {tx.type === 'deposit'
                                ? `ฝากขายขยะ (${Array.isArray(tx.items) ? tx.items.length : 0} ชนิด)`
                                : tx.note || (tx.type === 'funeral_deduct' ? 'หักฌาปนกิจ' : 'ถอนเงิน')}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {formatDateTime(tx.created_at)}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p
                              className={`font-extrabold ${
                                amt >= 0 ? 'text-emerald-700' : 'text-rose-600'
                              }`}
                            >
                              {amt >= 0 ? '+' : ''}
                              {formatMoney(amt)} บ.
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
            </div>
          </div>
        </div>
      )}
    </div>
  );
}