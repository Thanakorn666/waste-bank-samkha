import React, { useState, useEffect, useCallback } from 'react';
import { X, Delete, Plus, CheckCircle2, Scale } from 'lucide-react';

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

export default function ScaleNumpadModal({ item, initialBags = [], onConfirm, onClose }) {
  const [bags, setBags] = useState(initialBags);
  const [inputStr, setInputStr] = useState('');

  const currentVal = parseFloat(inputStr) || 0;
  const bagsSum = round2(bags.reduce((sum, b) => sum + b, 0));
  const totalQty = round2(bagsSum + currentVal);
  const totalBaht = round2(totalQty * Number(item.price || 0));
  const totalPoints = Math.floor(totalQty * Number(item.points_per_unit || 0));

  const handleDigit = useCallback((char) => {
    setInputStr((prev) => {
      if (char === '.') {
        if (prev.includes('.')) return prev;
        return prev === '' ? '0.' : prev + '.';
      }
      if (prev === '0') return char;
      if (prev.includes('.') && prev.split('.')[1].length >= 2) return prev;
      if (prev.length >= 7) return prev;
      return prev + char;
    });
  }, []);

  const handleBackspace = useCallback(() => {
    setInputStr((prev) => prev.slice(0, -1));
  }, []);

  const handleQuickAdd = (delta) => {
    const next = round2(currentVal + delta);
    setInputStr(String(next));
  };

  const handleAddBag = useCallback(() => {
    if (currentVal <= 0) return;
    setBags((prev) => [...prev, round2(currentVal)]);
    setInputStr('');
  }, [currentVal]);

  const handleRemoveBag = (idx) => {
    setBags((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleConfirm = useCallback(() => {
    const finalBags = currentVal > 0 ? [...bags, round2(currentVal)] : [...bags];
    onConfirm(finalBags);
  }, [bags, currentVal, onConfirm]);

  // รองรับการพิมพ์เลขจากคีย์บอร์ดคอมพิวเตอร์
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.key >= '0' && e.key <= '9') || e.key === '.') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === '+') {
        e.preventDefault();
        handleAddBag();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleConfirm();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigit, handleBackspace, handleAddBag, handleConfirm, onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-end sm:items-center justify-center p-0 sm:p-4 select-none">
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* ส่วนหัวรายการที่กำลังชั่ง */}
        <div className="bg-emerald-950 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-3xl bg-white/10 w-12 h-12 rounded-2xl flex items-center justify-center">
              {item.icon || '♻️'}
            </span>
            <div>
              <h3 className="font-bold text-base leading-tight">{item.name}</h3>
              <p className="text-xs text-emerald-300 mt-0.5">
                {Number(item.price) > 0
                  ? `${Number(item.price).toFixed(2)} บาท / ${item.unit}`
                  : `สะสม ${item.points_per_unit} แต้ม / ${item.unit}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* หน้าจอตาชั่งจำลองแสดงสมการบวกหลายถุง */}
          <div className="bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs text-emerald-700 font-medium mb-1">
              <span className="flex items-center gap-1">
                <Scale className="w-3.5 h-3.5" />
                น้ำหนัก/จำนวนที่ชั่ง (บวกทบหลายถุงได้)
              </span>
              {totalQty > 0 && (
                <span className="font-bold text-emerald-800">
                  {Number(item.price) > 0
                    ? `= ${totalBaht.toLocaleString('th-TH', { minimumFractionDigits: 2 })} บาท`
                    : `= +${totalPoints} แต้ม`}
                </span>
              )}
            </div>

            {/* รายการถุงที่บวกไว้แล้ว (แตะเพื่อลบทีละถุงได้) */}
            {bags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {bags.map((b, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleRemoveBag(i)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-xs font-bold text-emerald-900 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700 cursor-pointer"
                    title="แตะเพื่อลบถุงนี้"
                  >
                    <span>ถุง {i + 1}: {b}</span>
                    <X className="w-3 h-3 opacity-60" />
                  </button>
                ))}
              </div>
            )}

            {/* ตัวเลขใหญ่บนตาชั่ง */}
            <div className="flex items-baseline justify-between gap-2 pt-1">
              <div className="text-sm text-emerald-700/80 font-medium truncate">
                {bags.length > 0
                  ? `${bags.join(' + ')}${currentVal > 0 ? ` + ${inputStr}` : ''}`
                  : 'พิมพ์ตัวเลขหรือกดปุ่มลัด'}
              </div>
              <div className="text-right shrink-0">
                <span className="text-3xl font-extrabold text-emerald-950 tracking-tight">
                  {inputStr !== '' ? inputStr : totalQty}
                </span>
                <span className="text-sm font-bold text-emerald-700 ml-1">{item.unit}</span>
              </div>
            </div>

            {bags.length > 0 && inputStr !== '' && (
              <div className="text-right text-xs font-bold text-emerald-700 mt-0.5">
                รวมทั้งหมด: {totalQty} {item.unit}
              </div>
            )}
          </div>

          {/* ปุ่มลัดเติมทศนิยมและจำนวนเต็ม */}
          <div className="grid grid-cols-4 gap-2">
            {[0.1, 0.5, 1, 5].map((delta) => (
              <button
                key={delta}
                type="button"
                onClick={() => handleQuickAdd(delta)}
                className="py-2 rounded-xl bg-amber-100 hover:bg-amber-200 active:bg-amber-400 text-amber-900 font-bold text-sm transition-colors cursor-pointer"
              >
                +{delta}
              </button>
            ))}
          </div>

          {/* แป้นพิมพ์ตัวเลขขนาดใหญ่ (Custom Numpad) */}
          <div className="grid grid-cols-3 gap-2.5">
            {['7', '8', '9', '4', '5', '6', '1', '2', '3', '.', '0'].map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleDigit(key)}
                className="h-13 rounded-2xl bg-slate-100 hover:bg-slate-200 active:bg-emerald-600 active:text-white text-2xl font-bold text-slate-800 transition-colors cursor-pointer"
              >
                {key}
              </button>
            ))}
            <button
              type="button"
              onClick={handleBackspace}
              className="h-13 rounded-2xl bg-rose-50 hover:bg-rose-100 active:bg-rose-500 active:text-white text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="ลบตัวเลข"
            >
              <Delete className="w-6 h-6" />
            </button>
          </div>

          {/* ปุ่มบวกถุงเพิ่ม & ปุ่มยืนยันใส่ตะกร้า */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleAddBag}
              disabled={currentVal <= 0}
              className="py-3.5 px-3 rounded-2xl bg-sky-100 hover:bg-sky-200 active:bg-sky-300 disabled:opacity-40 text-sky-900 font-bold text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-5 h-5" />
              <span>บวกถุงเพิ่ม</span>
            </button>

            <button
              type="button"
              onClick={handleConfirm}
              className="py-3.5 px-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-sm flex items-center justify-center gap-1.5 shadow-md transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>{totalQty > 0 ? `ตกลง (${totalQty} ${item.unit})` : 'ล้างรายการนี้'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}