import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import {
  FileSpreadsheet,
  Download,
  KeyRound,
  RefreshCw,
  CheckCircle2,
  Banknote,
  Users,
} from 'lucide-react';

const formatThaiDate = (iso) => {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('th-TH', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getStatusLabel = (m) => {
  if (m.status === 'deceased') return 'ปิดบัญชี/เสียชีวิต';
  if (Number(m.deposit_months) >= 6 && Number(m.balance) >= 300) return 'ได้รับสิทธิ์คุ้มครอง';
  if (Number(m.deposit_months) >= 6 && Number(m.balance) < 300) return 'ต่ำกว่า 300 บาท';
  return `กำลังสะสม (${m.deposit_months}/6 เดือน)`;
};

const getTodaySlug = () => {
  const d = new Date();
  return `${d.getFullYear() + 543}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

export default function ReportsPage({
  members,
  wastePrices,
  transactions,
  withdrawRequests,
  isOnline,
  lastSyncedAt,
  fetchAllFromServer,
}) {
  const [selectedVillage, setSelectedVillage] = useState('all');
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [pinMsg, setPinMsg] = useState({ type: '', text: '' });
  const [refreshing, setRefreshing] = useState(false);

  // 1. ส่งออกไฟล์ Excel ฉบับเต็ม (5 ชีตในไฟล์เดียว)
  const handleExportFullReport = () => {
    const wb = XLSX.utils.book_new();

    // ชีตที่ 1: สรุปภาพรวม 8 หมู่บ้าน
    const villageRows = [1, 2, 3, 4, 5, 6, 7, 8].map((v) => {
      const vActive = members.filter((m) => Number(m.village) === v && m.status !== 'deceased');
      const vProtected = vActive.filter(
        (m) => Number(m.deposit_months) >= 6 && Number(m.balance) >= 300
      );
      const vTotalBal = vActive.reduce((s, m) => s + Number(m.balance || 0), 0);
      const vPendingW = withdrawRequests
        .filter((r) => Number(r.village) === v && r.status === 'pending')
        .reduce((s, r) => s + Number(r.amount || 0), 0);

      return {
        หมู่บ้าน: `หมู่ที่ ${v}`,
        'จำนวนสมาชิกใช้งาน (คน)': vActive.length,
        'ได้รับสิทธิ์คุ้มครอง (คน)': vProtected.length,
        'ยอดเงินกองทุนสะสม (บาท)': Number(vTotalBal.toFixed(2)),
        'คิวรอเบิกถอนเงินสด (บาท)': Number(vPendingW.toFixed(2)),
      };
    });
    const ws1 = XLSX.utils.json_to_sheet(villageRows);
    XLSX.utils.book_append_sheet(wb, ws1, 'สรุป_8_หมู่บ้าน');

    // ชีตที่ 2: ทะเบียนสมาชิกทั้งหมด
    const memberRows = members.map((m) => ({
      รหัสสมาชิก: m.member_code,
      หมู่ที่: m.village,
      'ชื่อ-นามสกุล': m.full_name,
      เบอร์โทร: m.phone || '-',
      'ฝากสะสม (เดือน)': Number(m.deposit_months || 0),
      'ยอดเงินคงเหลือ (บาท)': Number(m.balance || 0),
      แต้มขยะอันตราย: Number(m.hazard_points || 0),
      สถานะสิทธิ์: getStatusLabel(m),
    }));
    const ws2 = XLSX.utils.json_to_sheet(memberRows);
    XLSX.utils.book_append_sheet(wb, ws2, 'ทะเบียนสมาชิก');

    // ชีตที่ 3: ประวัติธุรกรรมทั้งหมด
    const txRows = transactions.map((tx) => ({
      'วัน-เวลา': formatThaiDate(tx.created_at),
      รหัสสมาชิก: tx.member_code,
      'ชื่อ-นามสกุล': tx.member_name,
      หมู่ที่: tx.village,
      ประเภท:
        tx.type === 'deposit'
          ? 'ฝากขายขยะ'
          : tx.type === 'withdraw'
          ? 'ถอนเงิน'
          : tx.type === 'funeral_deduct'
          ? 'หักฌาปนกิจ'
          : tx.type,
      'ยอดเงิน (บาท)': Number(tx.total_amount || 0),
      แต้มที่ได้: Number(tx.points_earned || 0),
      รายละเอียด:
        tx.type === 'deposit' && Array.isArray(tx.items)
          ? tx.items.map((it) => `${it.name} ${it.totalQty} ${it.unit}`).join(', ')
          : tx.note || '-',
    }));
    const ws3 = XLSX.utils.json_to_sheet(txRows);
    XLSX.utils.book_append_sheet(wb, ws3, 'ประวัติธุรกรรม');

    // ชีตที่ 4: คิวแจ้งถอนเงิน
    const withdrawRows = withdrawRequests.map((r) => ({
      วันที่แจ้ง: formatThaiDate(r.requested_at),
      หมู่ที่: r.village,
      รหัสสมาชิก: r.member_code,
      'ชื่อ-นามสกุล': r.member_name,
      'ยอดขอถอน (บาท)': Number(r.amount || 0),
      สถานะ:
        r.status === 'pending'
          ? 'รอจ่ายเงิน'
          : r.status === 'paid'
          ? 'จ่ายแล้ว'
          : 'ยกเลิก',
      วันที่จ่ายเงิน: r.paid_at ? formatThaiDate(r.paid_at) : '-',
    }));
    const ws4 = XLSX.utils.json_to_sheet(withdrawRows);
    XLSX.utils.book_append_sheet(wb, ws4, 'คิวถอนเงิน');

    // ชีตที่ 5: ราคารับซื้อขยะปัจจุบัน
    const priceRows = wastePrices.map((p) => ({
      ชื่อรายการขยะ: p.name,
      หมวดหมู่: p.category,
      หน่วยนับ: p.unit,
      'ราคารับซื้อ (บาท)': Number(p.price || 0),
      แต้มต่อหน่วย: Number(p.points_per_unit || 0),
    }));
    const ws5 = XLSX.utils.json_to_sheet(priceRows);
    XLSX.utils.book_append_sheet(wb, ws5, 'ราคาขยะปัจจุบัน');

    XLSX.writeFile(wb, `รายงานธนาคารขยะ_8หมู่บ้าน_${getTodaySlug()}.xlsx`);
  };

  // 2. ส่งออกทะเบียนสมาชิกเฉพาะหมู่ที่เลือก
  const handleExportMembersByVillage = () => {
    const list =
      selectedVillage === 'all'
        ? members
        : members.filter((m) => Number(m.village) === Number(selectedVillage));

    const rows = list.map((m, i) => ({
      ลำดับ: i + 1,
      รหัสสมาชิก: m.member_code,
      หมู่ที่: m.village,
      'ชื่อ-นามสกุล': m.full_name,
      เบอร์โทร: m.phone || '-',
      'ฝากสะสม (เดือน)': Number(m.deposit_months || 0),
      'ยอดคงเหลือ (บาท)': Number(m.balance || 0),
      แต้มอันตราย: Number(m.hazard_points || 0),
      สถานะสิทธิ์: getStatusLabel(m),
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'รายชื่อสมาชิก');
    const vLabel = selectedVillage === 'all' ? 'ทุกหมู่บ้าน' : `หมู่${selectedVillage}`;
    XLSX.writeFile(wb, `ทะเบียนสมาชิก_${vLabel}_${getTodaySlug()}.xlsx`);
  };

  // 3. ส่งออกใบสรุปเตรียมเบิกเงินสด (เฉพาะคิวรอจ่าย)
  const handleExportPendingCash = () => {
    const pending = withdrawRequests.filter((r) => r.status === 'pending');
    const rows = pending.map((r, i) => ({
      ลำดับ: i + 1,
      หมู่ที่: r.village,
      รหัสสมาชิก: r.member_code,
      'ชื่อ-นามสกุล': r.member_name,
      'จำนวนเงินที่ต้องจ่าย (บาท)': Number(r.amount || 0),
      วันที่แจ้งขอถอน: formatThaiDate(r.requested_at),
      'ลงชื่อผู้รับเงิน': '',
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'ใบเบิกจ่ายเงินสด');
    XLSX.writeFile(wb, `ใบเบิกเงินสดคิวถอน_${getTodaySlug()}.xlsx`);
  };

  // เปลี่ยนรหัส PIN 4 หลัก
  const handleChangePin = (e) => {
    e.preventDefault();
    const currentSaved = localStorage.getItem('wb_admin_pin') || '1234';
    if (oldPin !== currentSaved) {
      setPinMsg({ type: 'error', text: 'รหัส PIN เดิมไม่ถูกต้อง' });
      return;
    }
    if (!/^\d{4}$/.test(newPin)) {
      setPinMsg({ type: 'error', text: 'รหัส PIN ใหม่ต้องเป็นตัวเลข 4 หลักเท่านั้น' });
      return;
    }
    localStorage.setItem('wb_admin_pin', newPin);
    setOldPin('');
    setNewPin('');
    setPinMsg({ type: 'success', text: 'เปลี่ยนรหัส PIN ของเครื่องนี้เรียบร้อยแล้ว' });
  };

  const handleForceRefresh = async () => {
    setRefreshing(true);
    await fetchAllFromServer();
    setTimeout(() => setRefreshing(false), 500);
  };

  const pendingCount = withdrawRequests.filter((r) => r.status === 'pending').length;

  return (
    <div className="space-y-5">
      {/* ส่วนที่ 1: ส่งออกไฟล์ Excel (.xlsx) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* การ์ด 1: ฉบับเต็ม 5 ชีต */}
        <div className="bg-emerald-950 text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4">
          <div>
            <div className="w-11 h-11 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center mb-3">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base">รายงานกองทุนฉบับเต็ม (5 ชีต)</h3>
            <p className="text-xs text-emerald-200/80 mt-1">
              รวมสรุป 8 หมู่บ้าน, ทะเบียนสมาชิก, ประวัติธุรกรรม, คิวถอนเงิน และตารางราคาขยะ ครบจบในไฟล์เดียว
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportFullReport}
            className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-emerald-950 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>ดาวน์โหลด Excel ฉบับเต็ม</span>
          </button>
        </div>

        {/* การ์ด 2: ทะเบียนสมาชิกแยกหมู่บ้าน */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-base">
                ทะเบียนสมาชิกสำหรับปริ้นต์
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                เลือกส่งออกทั้งหมด หรือแยกเฉพาะรายหมู่บ้านเพื่อส่งให้คณะกรรมการหมู่บ้านตรวจสอบ
              </p>
            </div>
            <select
              value={selectedVillage}
              onChange={(e) => setSelectedVillage(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
            >
              <option value="all">ทุกหมู่บ้าน (หมู่ 1–8)</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((v) => (
                <option key={v} value={v}>เฉพาะหมู่ที่ {v}</option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={handleExportMembersByVillage}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>ส่งออกรายชื่อ (.xlsx)</span>
          </button>
        </div>

        {/* การ์ด 3: ใบเบิกจ่ายเงินสด */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-4">
          <div>
            <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-3">
              <Banknote className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-800 text-base">
              ใบสรุปเบิกจ่ายเงินสด ({pendingCount} คิว)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              สร้างตารางรายชื่อผู้ขอถอนเงินที่รอจ่าย พร้อมช่องลงชื่อรับเงินสำหรับนำไปเบิกธนาคารและให้ชาวบ้านเซ็นรับ
            </p>
          </div>
          <button
            type="button"
            disabled={pendingCount === 0}
            onClick={handleExportPendingCash}
            className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-900 disabled:opacity-40 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>ส่งออกใบเบิกเงินสด (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* ส่วนที่ 2: ตั้งค่ารหัส PIN และรีเฟรชฐานข้อมูล */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <form
          onSubmit={handleChangePin}
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3.5"
        >
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-emerald-600" />
            <h3 className="font-bold text-slate-800 text-base">
              เปลี่ยนรหัส PIN 4 หลัก (เฉพาะเครื่องนี้)
            </h3>
          </div>
          <p className="text-xs text-slate-500">
            รหัสเริ่มต้นคือ <strong className="font-mono">1234</strong> สามารถตั้งใหม่เพื่อป้องกันบุคคลภายนอกกดแก้ไขข้อมูล
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                รหัส PIN เดิม
              </label>
              <input
                type="password"
                maxLength={4}
                inputMode="numeric"
                required
                placeholder="****"
                value={oldPin}
                onChange={(e) => setOldPin(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-mono tracking-widest"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                รหัส PIN ใหม่ (4 ตัวเลข)
              </label>
              <input
                type="password"
                maxLength={4}
                inputMode="numeric"
                required
                placeholder="****"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-mono tracking-widest"
              />
            </div>
          </div>

          {pinMsg.text && (
            <p
              className={`text-xs font-bold flex items-center gap-1 ${
                pinMsg.type === 'success' ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {pinMsg.type === 'success' && <CheckCircle2 className="w-4 h-4" />}
              <span>{pinMsg.text}</span>
            </p>
          )}

          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
          >
            บันทึกรหัส PIN ใหม่
          </button>
        </form>

        {/* กล่องซิงค์ข้อมูลก่อนออกพื้นที่ชนบท */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <h3 className="font-bold text-slate-800 text-base">
              เตรียมความพร้อมก่อนออกจุดรับซื้อ (Offline Cache)
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              ก่อนออกไปยังหมู่บ้านที่สัญญาณอินเทอร์เน็ตอ่อน แนะนำให้เปิดแอปบนเครื่องที่จะใช้หน้างานแล้วกดปุ่มด้านล่าง 1 ครั้ง เพื่อให้เครื่องจำรายชื่อสมาชิกและราคาขยะล่าสุดทั้งหมดไว้ล่วงหน้า
            </p>
            <p className="text-xs text-emerald-700 font-semibold">
              ซิงค์ข้อมูลล่าสุดเมื่อ:{' '}
              {lastSyncedAt ? formatThaiDate(lastSyncedAt) : 'ใช้ข้อมูลในแคชเครื่อง'}
            </p>
          </div>

          <button
            type="button"
            disabled={!isOnline || refreshing}
            onClick={handleForceRefresh}
            className="w-full py-3 rounded-xl bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-40 text-slate-800 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'กำลังดึงข้อมูลล่าสุด...' : 'ดึงข้อมูลล่าสุดลงเครื่องตอนนี้'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}