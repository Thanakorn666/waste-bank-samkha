import React, { useState, useMemo } from 'react';
import { Plus, Pencil, Trash2, X, Sparkles } from 'lucide-react';

const CATEGORIES = [
  'ยอดฮิต',
  'ขวด/ลัง',
  'กระดาษ',
  'โลหะ',
  'เครื่องใช้ไฟฟ้า',
  'ขยะอันตราย',
];

const UNITS = ['กก.', 'ชิ้น', 'ลัง', 'ขวด', 'เครื่อง', 'ใบ', 'ลูก'];

const ICON_PRESETS = [
  '🧴', '📦', '🥫', '🍾', '🍺', '🔩', '🪣', '📄', '📰', '🔌',
  '🌀', '📺', '🔋', '💡', '🧪', '⚙️', '🛢️', '🧺', '♻️', '🪙',
];

const COLOR_OPTIONS = [
  { id: 'emerald', label: 'เขียว', dot: 'bg-emerald-500' },
  { id: 'cyan', label: 'ฟ้า', dot: 'bg-cyan-500' },
  { id: 'amber', label: 'เหลือง', dot: 'bg-amber-500' },
  { id: 'blue', label: 'น้ำเงิน', dot: 'bg-blue-500' },
  { id: 'orange', label: 'ส้ม', dot: 'bg-orange-500' },
  { id: 'slate', label: 'เทา', dot: 'bg-slate-500' },
  { id: 'indigo', label: 'คราม', dot: 'bg-indigo-500' },
  { id: 'rose', label: 'ชมพู', dot: 'bg-rose-500' },
  { id: 'purple', label: 'ม่วง', dot: 'bg-purple-500' },
  { id: 'red', label: 'แดง', dot: 'bg-red-500' },
];

// ชุดรายการขยะมาตรฐานที่กองทุนและโรงรับซื้อนิยมใช้ (กดเติมในคลิกเดียว)
const STANDARD_PRESETS = [
  { name: 'ขวดพลาสติกขุ่น (HDPE/ขวดนม)', category: 'ขวด/ลัง', unit: 'กก.', price: 6.0, points_per_unit: 0, icon: '🧴', color: 'cyan' },
  { name: 'ขวดน้ำอัดลมสีเขียว/สี', category: 'ขวด/ลัง', unit: 'กก.', price: 2.0, points_per_unit: 0, icon: '🍾', color: 'emerald' },
  { name: 'พลาสติกดำ/ถังแตก', category: 'ขวด/ลัง', unit: 'กก.', price: 1.5, points_per_unit: 0, icon: '🪣', color: 'slate' },
  { name: 'ขวดเบียร์ช้าง/ลีโอ (รวมกล่อง)', category: 'ขวด/ลัง', unit: 'ลัง', price: 12.0, points_per_unit: 0, icon: '🍺', color: 'amber' },
  { name: 'ขวดแก้วขาวแยกสี', category: 'ขวด/ลัง', unit: 'กก.', price: 1.0, points_per_unit: 0, icon: '🍾', color: 'teal' },
  { name: 'ขวดแก้วเขียว/ชาแดง', category: 'ขวด/ลัง', unit: 'กก.', price: 0.8, points_per_unit: 0, icon: '🍾', color: 'emerald' },
  { name: 'กระดาษหนังสือพิมพ์', category: 'กระดาษ', unit: 'กก.', price: 2.5, points_per_unit: 0, icon: '📰', color: 'orange' },
  { name: 'กระดาษย่อย/นิตยสาร/กล่องสี', category: 'กระดาษ', unit: 'กก.', price: 1.0, points_per_unit: 0, icon: '📄', color: 'amber' },
  { name: 'กล่องนม UHT แกะล้างแห้ง', category: 'กระดาษ', unit: 'กก.', price: 1.5, points_per_unit: 0, icon: '📦', color: 'cyan' },
  { name: 'เหล็กหนา/เหล็กเส้น', category: 'โลหะ', unit: 'กก.', price: 7.0, points_per_unit: 0, icon: '⚙️', color: 'slate' },
  { name: 'เหล็กบาง/กระป๋องปลากระป๋อง', category: 'โลหะ', unit: 'กก.', price: 4.0, points_per_unit: 0, icon: '🥫', color: 'slate' },
  { name: 'สแตนเลส', category: 'โลหะ', unit: 'กก.', price: 25.0, points_per_unit: 0, icon: '⚙️', color: 'blue' },
  { name: 'อลูมิเนียมหนา/หม้อ/กะทะ', category: 'โลหะ', unit: 'กก.', price: 32.0, points_per_unit: 0, icon: '🪙', color: 'blue' },
  { name: 'ทองเหลือง', category: 'โลหะ', unit: 'กก.', price: 110.0, points_per_unit: 0, icon: '🪙', color: 'amber' },
  { name: 'แบตเตอรี่เก่า (รถยนต์/มอเตอร์ไซค์)', category: 'โลหะ', unit: 'กก.', price: 18.0, points_per_unit: 0, icon: '🔋', color: 'indigo' },
  { name: 'หม้อหุงข้าว/กระติกน้ำร้อน', category: 'เครื่องใช้ไฟฟ้า', unit: 'เครื่อง', price: 20.0, points_per_unit: 0, icon: '🔌', color: 'purple' },
  { name: 'ทีวีจอแบน/จอมอนิเตอร์', category: 'เครื่องใช้ไฟฟ้า', unit: 'เครื่อง', price: 30.0, points_per_unit: 0, icon: '📺', color: 'purple' },
  { name: 'ตู้เย็น/เครื่องซักผ้า', category: 'เครื่องใช้ไฟฟ้า', unit: 'เครื่อง', price: 120.0, points_per_unit: 0, icon: '🌀', color: 'indigo' },
  { name: 'แผงวงจรอิเล็กทรอนิกส์', category: 'เครื่องใช้ไฟฟ้า', unit: 'กก.', price: 40.0, points_per_unit: 0, icon: '🔌', color: 'purple' },
  { name: 'น้ำมันพืชใช้แล้ว', category: 'ขวด/ลัง', unit: 'กก.', price: 15.0, points_per_unit: 0, icon: '🛢️', color: 'amber' },
  { name: 'หลอดไฟฟลูออเรสเซนต์ / LED', category: 'ขยะอันตราย', unit: 'ชิ้น', price: 0, points_per_unit: 2, icon: '💡', color: 'red' },
  { name: 'กระป๋องสเปรย์ / ยาฆ่าแมลง', category: 'ขยะอันตราย', unit: 'ชิ้น', price: 0, points_per_unit: 2, icon: '🧪', color: 'red' },
  { name: 'ขวดน้ำยาเคมี/ล้างห้องน้ำ', category: 'ขยะอันตราย', unit: 'ชิ้น', price: 0, points_per_unit: 1, icon: '🧪', color: 'rose' },
  { name: 'แบตมือถือ / เพาเวอร์แบงก์เสื่อม', category: 'ขยะอันตราย', unit: 'ชิ้น', price: 0, points_per_unit: 3, icon: '🔋', color: 'red' },
];

export default function PricesPage({
  wastePrices,
  addWastePrice,
  updateWastePrice,
  deleteWastePrice,
}) {
  const [catFilter, setCatFilter] = useState('ทั้งหมด');
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({
    name: '',
    category: 'ยอดฮิต',
    unit: 'กก.',
    price: 0,
    points_per_unit: 0,
    icon: '♻️',
    color: 'emerald',
  });

  const filteredList = useMemo(() => {
    if (catFilter === 'ทั้งหมด') return wastePrices;
    return wastePrices.filter((w) => w.category === catFilter);
  }, [wastePrices, catFilter]);

  const missingPresets = useMemo(() => {
    const existingNames = new Set(wastePrices.map((w) => w.name.trim()));
    return STANDARD_PRESETS.filter((p) => !existingNames.has(p.name.trim()));
  }, [wastePrices]);

  const handleImportPresets = () => {
    if (missingPresets.length === 0) return;
    const ok = window.confirm(
      `ต้องการเพิ่มรายการขยะมาตรฐานอีก ${missingPresets.length} ชนิดเข้าสู่ระบบใช่หรือไม่? (สามารถแก้ไขราคาหรือลบทีหลังได้ทั้งหมด)`
    );
    if (!ok) return;
    missingPresets.forEach((p) => addWastePrice(p));
  };

  const openAdd = () => {
    setEditingItem(null);
    setForm({
      name: '',
      category: catFilter === 'ทั้งหมด' ? 'ยอดฮิต' : catFilter,
      unit: 'กก.',
      price: 0,
      points_per_unit: 0,
      icon: '♻️',
      color: 'emerald',
    });
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      category: item.category,
      unit: item.unit,
      price: Number(item.price || 0),
      points_per_unit: Number(item.points_per_unit || 0),
      icon: item.icon || '♻️',
      color: item.color || 'emerald',
    });
    setShowModal(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const payload = {
      name: form.name.trim(),
      category: form.category,
      unit: form.unit,
      price: Number(form.price || 0),
      points_per_unit: Number(form.points_per_unit || 0),
      icon: form.icon || '♻️',
      color: form.color || 'emerald',
    };
    if (editingItem) {
      updateWastePrice(editingItem.id, payload);
    } else {
      addWastePrice(payload);
    }
    setShowModal(false);
  };

  const handleDelete = (item) => {
    if (
      window.confirm(
        `ยืนยันลบรายการ "${item.name}" ใช่หรือไม่? (ไม่กระทบยอดเงินในอดีตที่บันทึกไปแล้ว)`
      )
    ) {
      deleteWastePrice(item.id);
    }
  };

  return (
    <div className="space-y-4">
      {/* แถบเครื่องมือด้านบน */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h3 className="font-bold text-slate-800 text-base">
              รายการรับซื้อขยะทั้งหมด ({wastePrices.length} ชนิด)
            </h3>
            <p className="text-xs text-slate-500">
              แก้ไขราคาได้ตลอดเวลาโดยไม่กระทบยอดเงินย้อนหลังในประวัติธุรกรรม
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {missingPresets.length > 0 && (
              <button
                type="button"
                onClick={handleImportPresets}
                className="px-3.5 py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>เติมชุดมาตรฐาน (+{missingPresets.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={openAdd}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มรายการขยะ</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {['ทั้งหมด', ...CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer ${
                catFilter === cat
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* ตารางรายการขยะ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredList.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-2xl shrink-0">
                {item.icon || '♻️'}
              </div>
              <div className="min-w-0">
                <p className="font-bold text-slate-900 text-sm truncate">{item.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  หมวด: {item.category} • หน่วย: {item.unit}
                </p>
                <p className="text-sm font-extrabold text-emerald-700 mt-0.5">
                  {Number(item.price) > 0
                    ? `${Number(item.price).toFixed(2)} บาท / ${item.unit}`
                    : `สะสม ${item.points_per_unit} แต้ม / ${item.unit}`}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-1 shrink-0">
              <button
                type="button"
                onClick={() => openEdit(item)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-600 cursor-pointer"
                title="แก้ไข"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(item)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-400 cursor-pointer"
                title="ลบ"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* หน้าต่างเพิ่ม / แก้ไขรายการขยะ */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="bg-emerald-950 text-white px-5 py-4 flex items-center justify-between">
              <h3 className="font-bold text-base">
                {editingItem ? 'แก้ไขรายการขยะ' : 'เพิ่มรายการขยะใหม่'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 overflow-y-auto">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  ชื่อรายการขยะ
                </label>
                <input
                  type="text"
                  required
                  placeholder="เช่น ขวดพลาสติกขุ่น (HDPE)"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">หมวดหมู่</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">หน่วยนับ</label>
                  <select
                    value={form.unit}
                    onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    ราคารับซื้อ (บาท/{form.unit})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.price}
                    onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    แต้มสะสม (สำหรับขยะอันตราย)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.points_per_unit}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, points_per_unit: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  เลือกไอคอนการ์ด
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ICON_PRESETS.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, icon: ic }))}
                      className={`w-9 h-9 rounded-xl text-xl flex items-center justify-center cursor-pointer ${
                        form.icon === ic
                          ? 'bg-emerald-600 ring-2 ring-emerald-300'
                          : 'bg-slate-100 hover:bg-slate-200'
                      }`}
                    >
                      {ic}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  เลือกสีการ์ดบนหน้า POS
                </label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, color: c.id }))}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border cursor-pointer ${
                        form.color === c.id
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      <span className={`w-3 h-3 rounded-full ${c.dot}`} />
                      <span>{c.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="py-3 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
                >
                  บันทึกรายการ
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}