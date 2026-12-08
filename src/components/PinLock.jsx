import React, { useState, useEffect } from 'react';
import { Lock, Delete, Recycle, ShieldCheck } from 'lucide-react';

export default function PinLock({ onUnlock }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  // รหัส PIN เริ่มต้นคือ 1234 (เก็บในเครื่อง สามารถเปลี่ยนในหน้าตั้งค่าได้)
  const savedPin = localStorage.getItem('wb_admin_pin') || '1234';

  const handlePress = (digit) => {
    if (pin.length >= 4) return;
    const nextPin = pin + digit;
    setPin(nextPin);
    setError(false);

    if (nextPin.length === 4) {
      if (nextPin === savedPin) {
        localStorage.setItem('wb_is_unlocked', 'true');
        onUnlock();
      } else {
        setError(true);
        setTimeout(() => setPin(''), 450);
      }
    }
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
    setError(false);
  };

  // รองรับการกดแป้นตัวเลขจากคีย์บอร์ดคอมพิวเตอร์
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key >= '0' && e.key <= '9') {
        handlePress(e.key);
      } else if (e.key === 'Backspace') {
        handleDelete();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  return (
    <div className="min-h-screen bg-emerald-950 flex items-center justify-center p-4 select-none">
      <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl p-6 sm:p-8 text-center">
        {/* โลโก้กองทุน */}
        <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-inner">
          <Recycle className="w-9 h-9" />
        </div>
        <h1 className="text-xl font-bold text-slate-800">
          ธนาคารขยะสวัสดิการชุมชน
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          กองทุน 8 หมู่บ้าน • กรุณากรอกรหัส PIN 4 หลัก
        </p>

        {/* จุดแสดงสถานะรหัส PIN */}
        <div className="flex justify-center gap-4 my-7">
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < pin.length;
            return (
              <div
                key={idx}
                className={`w-4 h-4 rounded-full transition-all duration-150 ${
                  error
                    ? 'bg-rose-500 scale-110'
                    : filled
                    ? 'bg-emerald-600 scale-110'
                    : 'bg-slate-200'
                }`}
              />
            );
          })}
        </div>

        {error ? (
          <p className="text-xs font-medium text-rose-600 -mt-3 mb-4">
            รหัส PIN ไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง
          </p>
        ) : (
          <p className="text-xs text-slate-400 -mt-3 mb-4">
            รหัสเริ่มต้น: 1234 (ใช้งานออฟไลน์ได้)
          </p>
        )}

        {/* แป้นกดตัวเลขขนาดใหญ่ */}
        <div className="grid grid-cols-3 gap-3 max-w-[260px] mx-auto">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => handlePress(num)}
              className="h-14 rounded-2xl bg-slate-100 hover:bg-emerald-50 active:bg-emerald-600 active:text-white text-xl font-bold text-slate-800 transition-colors cursor-pointer"
            >
              {num}
            </button>
          ))}
          <div className="h-14 flex items-center justify-center text-emerald-600">
            <ShieldCheck className="w-6 h-6 opacity-60" />
          </div>
          <button
            type="button"
            onClick={() => handlePress('0')}
            className="h-14 rounded-2xl bg-slate-100 hover:bg-emerald-50 active:bg-emerald-600 active:text-white text-xl font-bold text-slate-800 transition-colors cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="h-14 rounded-2xl bg-slate-100 hover:bg-rose-50 active:bg-rose-500 active:text-white text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="ลบตัวเลข"
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <Lock className="w-3.5 h-3.5" />
          <span>ระบบสำหรับกรรมการและเจ้าหน้าที่กองทุน</span>
        </div>
      </div>
    </div>
  );
}