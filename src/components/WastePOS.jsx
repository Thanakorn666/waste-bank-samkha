import React, { useState, useMemo } from 'react';
import {
  Search,
  UserPlus,
  ArrowRightLeft,
  Trash2,
  Pencil,
  CheckCircle2,
  ShoppingBasket,
  Scale,
  X,
  ChevronUp,
  ChevronDown,
  RotateCcw,
  Coins,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import ScaleNumpadModal from './ScaleNumpadModal';

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

const CATEGORIES = [
  { id: 'ทั้งหมด', label: 'ทั้งหมด' },
  { id: 'ยอดฮิต', label: '⭐ ยอดฮิต' },
  { id: 'ขวด/ลัง', label: '🧴 ขวด/ลัง' },
  { id: 'กระดาษ', label: '📦 กระดาษ' },
  { id: 'โลหะ', label: '🔩 โลหะ' },
  { id: 'เครื่องใช้ไฟฟ้า', label: '🌀 ไฟฟ้า' },
  { id: 'ขยะอันตราย', label: '🔋 อันตราย' },
];

// ชุดสีการ์ดสไตล์เกม (ระบุคลาสเต็มเพื่อให้ Tailwind ทำงานครบทุกสี)
const COLOR_THEMES = {
  cyan: {
    card: 'bg-cyan-50 border-cyan-200 hover:border-cyan-400',
    badge: 'bg-cyan-600 text-white',
    iconBg: 'bg-cyan-100',
  },
  amber: {
    card: 'bg-amber-50 border-amber-200 hover:border-amber-400',
    badge: 'bg-amber-600 text-white',
    iconBg: 'bg-amber-100',
  },
  blue: {
    card: 'bg-blue-50 border-blue-200 hover:border-blue-400',
    badge: 'bg-blue-600 text-white',
    iconBg: 'bg-blue-100',
  },
  teal: {
    card: 'bg-teal-50 border-teal-200 hover:border-teal-400',
    badge: 'bg-teal-600 text-white',
    iconBg: 'bg-teal-100',
  },
  emerald: {
    card: 'bg-emerald-50 border-emerald-200 hover:border-emerald-400',
    badge: 'bg-emerald-600 text-white',
    iconBg: 'bg-emerald-100',
  },
  slate: {
    card: 'bg-slate-50 border-slate-300 hover:border-slate-500',
    badge: 'bg-slate-600 text-white',
    iconBg: 'bg-slate-200',
  },
  indigo: {
    card: 'bg-indigo-50 border-indigo-200 hover:border-indigo-400',
    badge: 'bg-indigo-600 text-white',
    iconBg: 'bg-indigo-100',
  },
  orange: {
    card: 'bg-orange-50 border-orange-200 hover:border-orange-400',
    badge: 'bg-orange-600 text-white',
    iconBg: 'bg-orange-100',
  },
  rose: {
    card: 'bg-rose-50 border-rose-200 hover:border-rose-400',
    badge: 'bg-rose-600 text-white',
    iconBg: 'bg-rose-100',
  },
  purple: {
    card: 'bg-purple-50 border-purple-200 hover:border-purple-400',
    badge: 'bg-purple-600 text-white',
    iconBg: 'bg-purple-100',
  },
  red: {
    card: 'bg-red-50 border-red-200 hover:border-red-400',
    badge: 'bg-red-600 text-white',
    iconBg: 'bg-red-100',
  },
};

export default function WastePOS({
  members,
  wastePrices,
  recordDeposit,
  updateWastePrice,
  addMember,
}) {
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [showMemberPicker, setShowMemberPicker] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');
  const [villageFilter, setVillageFilter] = useState('all');

  // ฟอร์มเพิ่มสมาชิกด่วนในหน้า POS
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [newMemberForm, setNewMemberForm] = useState({
    village: 1,
    member_code: '',
    full_name: '',
    phone: '',
  });

  // หมวดหมู่ขยะและตะกร้าชั่งขยะ ({ [itemId]: [bag1, bag2, ...] })
  const [activeCategory, setActiveCategory] = useState('ทั้งหมด');
  const [basket, setBasket] = useState({});
  const [activeNumpadItem, setActiveNumpadItem] = useState(null);

  // แก้ราคาสดหน้างาน
  const [editingPriceItem, setEditingPriceItem] = useState(null);
  const [tempPrice, setTempPrice] = useState('');

  // ลิ้นชักตะกร้าบนมือถือ & ใบเสร็จหลังบันทึก
  const [mobileBasketOpen, setMobileBasketOpen] = useState(false);
  const [receiptData, setReceiptData] = useState(null);

  const activeMembers = useMemo(
    () => members.filter((m) => m.status !== 'deceased'),
    [members]
  );

  const selectedMember = useMemo(
    () => activeMembers.find((m) => m.id === selectedMemberId) || null,
    [activeMembers, selectedMemberId]
  );

  const filteredMembers = useMemo(() => {
    return activeMembers.filter((m) => {
      const matchVillage =
        villageFilter === 'all' || Number(m.village) === Number(villageFilter);
      const q = memberSearch.trim().toLowerCase();
      const matchText =
        !q ||
        m.full_name.toLowerCase().includes(q) ||
        m.member_code.toLowerCase().includes(q);
      return matchVillage && matchText;
    });
  }, [activeMembers, villageFilter, memberSearch]);

  const filteredWaste = useMemo(() => {
    if (activeCategory === 'ทั้งหมด') return wastePrices;
    return wastePrices.filter((w) => w.category === activeCategory);
  }, [wastePrices, activeCategory]);

  // คำนวณรายการในตะกร้าและยอดเงินรวมสดๆ
  const basketItems = useMemo(() => {
    return Object.entries(basket)
      .map(([itemId, bags]) => {
        const item = wastePrices.find((w) => w.id === itemId);
        if (!item || !bags || bags.length === 0) return null;
        const totalQty = round2(bags.reduce((sum, b) => sum + b, 0));
        const subtotal = round2(totalQty * Number(item.price || 0));
        const points = Math.floor(totalQty * Number(item.points_per_unit || 0));
        return {
          id: item.id,
          name: item.name,
          icon: item.icon,
          unit: item.unit,
          price: Number(item.price || 0),
          points_per_unit: Number(item.points_per_unit || 0),
          bags,
          totalQty,
          subtotal,
          points,
          rawItem: item,
        };
      })
      .filter(Boolean);
  }, [basket, wastePrices]);

  const grandTotalBaht = useMemo(
    () => round2(basketItems.reduce((sum, i) => sum + i.subtotal, 0)),
    [basketItems]
  );

  const grandTotalPoints = useMemo(
    () => basketItems.reduce((sum, i) => sum + i.points, 0),
    [basketItems]
  );

  // ปุ่มลัด +1 / +5 บนการ์ด
  const handleQuickStep = (e, item, amount) => {
    e.stopPropagation();
    setBasket((prev) => {
      const prevBags = prev[item.id] || [];
      return {
        ...prev,
        [item.id]: [...prevBags, amount],
      };
    });
  };

  // รับค่าถุงทั้งหมดจาก Custom Numpad
  const handleNumpadConfirm = (finalBags) => {
    if (!activeNumpadItem) return;
    setBasket((prev) => {
      const next = { ...prev };
      if (!finalBags || finalBags.length === 0) {
        delete next[activeNumpadItem.id];
      } else {
        next[activeNumpadItem.id] = finalBags;
      }
      return next;
    });
    setActiveNumpadItem(null);
  };

  const handleRemoveBasketItem = (itemId) => {
    setBasket((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  };

  const handleClearBasket = () => {
    setBasket({});
    setMobileBasketOpen(false);
  };

  // เปิดหน้าต่างแก้ราคาสดบนการ์ด
  const openLivePriceEdit = (e, item) => {
    e.stopPropagation();
    setEditingPriceItem(item);
    setTempPrice(String(item.price));
  };

  const saveLivePrice = (e) => {
    e.preventDefault();
    if (!editingPriceItem) return;
    const parsed = parseFloat(tempPrice);
    if (isNaN(parsed) || parsed < 0) return;
    updateWastePrice(editingPriceItem.id, { price: round2(parsed) });
    setEditingPriceItem(null);
  };

  // สร้างรหัสสมาชิกอัตโนมัติเวลาเพิ่มสมาชิกด่วน
  const suggestMemberCode = (villageNum) => {
    const sameVillageCount = members.filter(
      (m) => Number(m.village) === Number(villageNum)
    ).length;
    const vStr = String(villageNum).padStart(2, '0');
    const runStr = String(sameVillageCount + 1).padStart(3, '0');
    return `M${vStr}-${runStr}`;
  };

  const openQuickAddForm = () => {
    const defaultVillage = villageFilter === 'all' ? 1 : Number(villageFilter);
    setNewMemberForm({
      village: defaultVillage,
      member_code: suggestMemberCode(defaultVillage),
      full_name: '',
      phone: '',
    });
    setShowQuickAdd(true);
  };

  const handleQuickAddSubmit = (e) => {
    e.preventDefault();
    if (!newMemberForm.full_name.trim() || !newMemberForm.member_code.trim()) return;
    const created = addMember(newMemberForm);
    setSelectedMemberId(created.id);
    setShowQuickAdd(false);
    setShowMemberPicker(false);
  };

  // กดบันทึกเข้าบัญชี
  const handleCheckout = () => {
    if (!selectedMember) {
      setShowMemberPicker(true);
      return;
    }
    if (basketItems.length === 0) return;

    const oldBalance = Number(selectedMember.balance || 0);
    const oldPoints = Number(selectedMember.hazard_points || 0);

    const payloadItems = basketItems.map((b) => ({
      id: b.id,
      name: b.name,
      unit: b.unit,
      price: b.price,
      bags: b.bags,
      totalQty: b.totalQty,
      subtotal: b.subtotal,
      points: b.points,
    }));

    recordDeposit({
      member: selectedMember,
      items: payloadItems,
      totalAmount: grandTotalBaht,
      pointsEarned: grandTotalPoints,
    });

    setReceiptData({
      memberName: selectedMember.full_name,
      memberCode: selectedMember.member_code,
      village: selectedMember.village,
      items: payloadItems,
      oldBalance,
      addedAmount: grandTotalBaht,
      newBalance: round2(oldBalance + grandTotalBaht),
      addedPoints: grandTotalPoints,
      newPoints: oldPoints + grandTotalPoints,
      timestamp: new Date(),
    });

    setBasket({});
    setMobileBasketOpen(false);
  };

  // เช็กป้ายสถานะสิทธิ์คุ้มครอง (ฝากครบ 6 เดือน & เงิน >= 300 บาท)
  const renderProtectionBadge = (m) => {
    const months = Number(m.deposit_months || 0);
    const bal = Number(m.balance || 0);
    if (months >= 6 && bal >= 300) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
          <ShieldCheck className="w-3.5 h-3.5" />
          ได้รับสิทธิ์คุ้มครอง
        </span>
      );
    }
    if (months >= 6 && bal < 300) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">
          <AlertTriangle className="w-3.5 h-3.5" />
          ต่ำกว่า 300 บ. (ขายทดแทน)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 text-xs font-semibold">
        สะสม {months}/6 เดือน
      </span>
    );
  };

  return (
    <div className="space-y-4 pb-28 lg:pb-4">
      {/* แถบเลือกสมาชิกด้านบนสุด (1 คลิกเลือก/เปลี่ยนคนได้ทันที) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {selectedMember ? (
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white font-bold text-lg flex items-center justify-center shrink-0 shadow-sm">
              ม.{selectedMember.village}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-slate-900 text-base sm:text-lg truncate">
                  {selectedMember.full_name}
                </h3>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-mono font-semibold">
                  {selectedMember.member_code}
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap mt-1">
                <span className="text-xs sm:text-sm font-bold text-emerald-700">
                  ยอดสะสม {Number(selectedMember.balance).toLocaleString('th-TH', { minimumFractionDigits: 2 })} บ.
                </span>
                {renderProtectionBadge(selectedMember)}
              </div>
            </div>
          </div>
        ) : (
          <div
            onClick={() => setShowMemberPicker(true)}
            className="flex items-center gap-3 cursor-pointer group flex-1"
          >
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Search className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 group-hover:text-emerald-700">
                ยังไม่ได้เลือกสมาชิกที่จะชั่งขยะ
              </h3>
              <p className="text-xs text-slate-500">
                แตะปุ่ม "เลือกสมาชิก" เพื่อค้นหาจาก 8 หมู่บ้าน หรือเพิ่มสมาชิกใหม่
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowMemberPicker(true)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
          >
            <ArrowRightLeft className="w-4 h-4" />
            <span>{selectedMember ? 'เปลี่ยนคน' : 'เลือกสมาชิก'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowMemberPicker(true);
              openQuickAddForm();
            }}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold transition-colors cursor-pointer"
            title="เพิ่มสมาชิกใหม่ด่วน"
          >
            <UserPlus className="w-4 h-4" />
            <span className="hidden sm:inline">เพิ่มใหม่</span>
          </button>
        </div>
      </div>

      {/* โครงสร้าง Split-Screen: ซ้าย = การ์ดขยะสไตล์เกม | ขวา = ตะกร้าสรุปยอด (บนคอมพิวเตอร์) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ฝั่งซ้าย: หมวดหมู่ & การ์ดไอเทมขยะ */}
        <div className="lg:col-span-8 space-y-3.5">
          {/* แถบกรองหมวดหมู่เลื่อนซ้าย-ขวาได้ */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-emerald-50'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* ตารางการ์ดไอเทมขยะสไตล์เกม */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filteredWaste.map((item) => {
              const theme = COLOR_THEMES[item.color] || COLOR_THEMES.emerald;
              const bags = basket[item.id] || [];
              const weighedQty = round2(bags.reduce((sum, b) => sum + b, 0));
              const isSelected = weighedQty > 0;

              return (
                <div
                  key={item.id}
                  onClick={() => setActiveNumpadItem(item)}
                  className={`relative rounded-2xl border-2 p-3 sm:p-3.5 transition-all cursor-pointer select-none flex flex-col justify-between ${
                    theme.card
                  } ${
                    isSelected
                      ? 'ring-2 ring-emerald-500 ring-offset-1 shadow-md'
                      : 'shadow-xs'
                  }`}
                >
                  {/* แถวบน: ไอคอน & ป้ายราคาแตะแก้สดได้ */}
                  <div className="flex items-start justify-between gap-1">
                    <div
                      className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl ${theme.iconBg} flex items-center justify-center text-3xl sm:text-4xl shadow-inner`}
                    >
                      {item.icon || '♻️'}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => openLivePriceEdit(e, item)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 shadow-xs hover:opacity-90 cursor-pointer ${theme.badge}`}
                      title="แตะเพื่อแก้ราคาหน้างาน"
                    >
                      <span>
                        {Number(item.price) > 0
                          ? `${Number(item.price)} บ./${item.unit}`
                          : `${item.points_per_unit} แต้ม/${item.unit}`}
                      </span>
                      <Pencil className="w-2.5 h-2.5 opacity-80" />
                    </button>
                  </div>

                  {/* ชื่อขยะ & ป้ายน้ำหนักที่ชั่งไว้แล้ว */}
                  <div className="mt-2.5 mb-3">
                    <h4 className="font-bold text-slate-900 text-sm sm:text-base leading-snug line-clamp-2">
                      {item.name}
                    </h4>
                    <div className="mt-1.5 min-h-[24px] flex items-center">
                      {isSelected ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-amber-300 text-amber-900 text-xs font-extrabold shadow-xs">
                          ⭐ {weighedQty} {item.unit}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-500">
                          แตะการ์ดพิมพ์ทศนิยม
                        </span>
                      )}
                    </div>
                  </div>

                  {/* ปุ่มลัด +1 / +5 ด้านล่างการ์ด */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => handleQuickStep(e, item, 1)}
                      className="py-2 rounded-xl bg-amber-400 hover:bg-amber-500 active:scale-95 text-amber-950 font-extrabold text-xs sm:text-sm shadow-xs transition-transform cursor-pointer"
                    >
                      +1 {item.unit}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleQuickStep(e, item, 5)}
                      className="py-2 rounded-xl bg-amber-300 hover:bg-amber-400 active:scale-95 text-amber-950 font-extrabold text-xs sm:text-sm shadow-xs transition-transform cursor-pointer"
                    >
                      +5 {item.unit}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ฝั่งขวา (คอมพิวเตอร์): ตะกร้าสรุปยอด & ปุ่มบันทึก */}
        <div className="hidden lg:block lg:col-span-4 sticky top-20">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="bg-emerald-950 text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-base">ตะกร้าสรุปยอดชั่ง</h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-800 text-emerald-200 text-xs font-bold">
                {basketItems.length} ชนิด
              </span>
            </div>

            <div className="p-4 max-h-[380px] overflow-y-auto divide-y divide-slate-100">
              {basketItems.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <ShoppingBasket className="w-12 h-12 mx-auto mb-2 opacity-40" />
                  <p className="text-sm font-medium">ยังไม่มีรายการในตะกร้า</p>
                  <p className="text-xs mt-1">แตะการ์ดขยะฝั่งซ้ายเพื่อเริ่มชั่ง</p>
                </div>
              ) : (
                basketItems.map((b) => (
                  <div key={b.id} className="py-3 flex items-start justify-between gap-2">
                    <div
                      onClick={() => setActiveNumpadItem(b.rawItem)}
                      className="flex items-start gap-2.5 min-w-0 cursor-pointer group flex-1"
                    >
                      <span className="text-2xl leading-none mt-0.5">{b.icon}</span>
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-slate-800 group-hover:text-emerald-700 truncate">
                          {b.name}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          <span className="font-bold text-emerald-700">
                            {b.totalQty} {b.unit}
                          </span>
                          {b.bags.length > 1 && (
                            <span className="text-slate-400"> ({b.bags.join(' + ')})</span>
                          )}
                          {' × '}
                          {b.price > 0 ? `${b.price} บ.` : `${b.points_per_unit} แต้ม`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-bold text-sm text-slate-900">
                        {b.price > 0
                          ? `${b.subtotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })} บ.`
                          : `+${b.points} แต้ม`}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveBasketItem(b.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* กล่องยอดรวมเงิน & ปุ่มบันทึก */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 space-y-3">
              <div className="bg-emerald-600 text-white rounded-2xl p-4 text-center shadow-inner">
                <p className="text-xs text-emerald-100 font-medium">ยอดรับซื้อรวมทั้งหมด</p>
                <p className="text-3xl font-extrabold mt-0.5 tracking-tight">
                  {grandTotalBaht.toLocaleString('th-TH', { minimumFractionDigits: 2 })}{' '}
                  <span className="text-base font-bold">บาท</span>
                </p>
                {grandTotalPoints > 0 && (
                  <p className="text-xs text-amber-200 font-bold mt-1">
                    + สะสมแต้มขยะอันตราย {grandTotalPoints} แต้ม
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleCheckout}
                disabled={basketItems.length === 0}
                className="w-full py-3.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] disabled:opacity-40 text-white font-bold text-base flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>
                  {selectedMember ? 'บันทึกเข้าบัญชี' : 'เลือกสมาชิกเพื่อบันทึก'}
                </span>
              </button>

              {basketItems.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearBasket}
                  className="w-full py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>ล้างตะกร้าทั้งหมด</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* แถบสรุปยอดลอยตัวสำหรับจอมือถือ (Floating Loot Basket) */}
      {basketItems.length > 0 && (
        <div className="lg:hidden fixed bottom-16 inset-x-3 z-30">
          {mobileBasketOpen && (
            <div className="bg-white rounded-t-2xl border border-b-0 border-slate-200 shadow-xl max-h-60 overflow-y-auto p-3 divide-y divide-slate-100">
              <div className="flex items-center justify-between pb-2">
                <span className="text-xs font-bold text-slate-600">
                  รายการที่ชั่ง ({basketItems.length} ชนิด)
                </span>
                <button
                  type="button"
                  onClick={handleClearBasket}
                  className="text-xs font-semibold text-rose-600"
                >
                  ล้างทั้งหมด
                </button>
              </div>
              {basketItems.map((b) => (
                <div key={b.id} className="py-2 flex items-center justify-between gap-2 text-sm">
                  <div
                    onClick={() => setActiveNumpadItem(b.rawItem)}
                    className="min-w-0 flex-1"
                  >
                    <p className="font-bold text-slate-800 truncate">
                      {b.icon} {b.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {b.totalQty} {b.unit}
                      {b.bags.length > 1 ? ` (${b.bags.join('+')})` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-bold text-emerald-700">
                      {b.price > 0 ? `${b.subtotal.toFixed(2)} บ.` : `+${b.points} แต้ม`}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveBasketItem(b.id)}
                      className="p-1 text-rose-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="bg-emerald-700 text-white rounded-2xl shadow-xl p-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setMobileBasketOpen((v) => !v)}
              className="flex items-center gap-2 text-left min-w-0 flex-1"
            >
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                {mobileBasketOpen ? (
                  <ChevronDown className="w-5 h-5" />
                ) : (
                  <ChevronUp className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-emerald-100">
                  ตะกร้า {basketItems.length} ชนิด {grandTotalPoints > 0 ? `• +${grandTotalPoints} แต้ม` : ''}
                </p>
                <p className="text-lg font-extrabold leading-tight">
                  {grandTotalBaht.toLocaleString('th-TH', { minimumFractionDigits: 2 })} บาท
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={handleCheckout}
              className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-emerald-950 font-extrabold text-sm shrink-0 shadow-sm"
            >
              ✅ บันทึก
            </button>
          </div>
        </div>
      )}

      {/* หน้าต่าง Custom Numpad (แป้นทศนิยม & บวกหลายถุง) */}
      {activeNumpadItem && (
        <ScaleNumpadModal
          item={activeNumpadItem}
          initialBags={basket[activeNumpadItem.id] || []}
          onConfirm={handleNumpadConfirm}
          onClose={() => setActiveNumpadItem(null)}
        />
      )}

      {/* หน้าต่างแก้ราคาขยะสดหน้างาน */}
      {editingPriceItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={saveLivePrice}
            className="bg-white w-full max-w-xs rounded-3xl p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-base">
                แก้ราคาสดหน้างาน
              </h3>
              <button
                type="button"
                onClick={() => setEditingPriceItem(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600">
              {editingPriceItem.icon} <strong>{editingPriceItem.name}</strong> ({editingPriceItem.unit})
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                ราคารับซื้อใหม่ (บาท / {editingPriceItem.unit})
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                autoFocus
                value={tempPrice}
                onChange={(e) => setTempPrice(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border-2 border-emerald-300 text-xl font-bold text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setEditingPriceItem(null)}
                className="py-2.5 rounded-xl bg-slate-100 text-slate-600 font-bold text-sm cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
              >
                บันทึกราคา
              </button>
            </div>
          </form>
        </div>
      )}

      {/* หน้าต่างเลือกสมาชิก 8 หมู่บ้าน + ฟอร์มเพิ่มสมาชิกด่วน */}
      {showMemberPicker && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
            <div className="bg-emerald-950 text-white px-5 py-4 flex items-center justify-between">
              <h3 className="font-bold text-base">
                {showQuickAdd ? 'เพิ่มสมาชิกใหม่ด่วน' : 'เลือกสมาชิกที่จะชั่งขยะ'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowMemberPicker(false);
                  setShowQuickAdd(false);
                }}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {showQuickAdd ? (
              <form onSubmit={handleQuickAddSubmit} className="p-5 space-y-4 overflow-y-auto">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">หมู่บ้าน</label>
                    <select
                      value={newMemberForm.village}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setNewMemberForm((prev) => ({
                          ...prev,
                          village: v,
                          member_code: suggestMemberCode(v),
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
                      value={newMemberForm.member_code}
                      onChange={(e) =>
                        setNewMemberForm((prev) => ({ ...prev, member_code: e.target.value }))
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
                    autoFocus
                    placeholder="เช่น นายสมชาย ใจดี"
                    value={newMemberForm.full_name}
                    onChange={(e) =>
                      setNewMemberForm((prev) => ({ ...prev, full_name: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    เบอร์โทร (ไม่บังคับ)
                  </label>
                  <input
                    type="tel"
                    placeholder="08x-xxx-xxxx"
                    value={newMemberForm.phone}
                    onChange={(e) =>
                      setNewMemberForm((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowQuickAdd(false)}
                    className="py-3 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm cursor-pointer"
                  >
                    ย้อนกลับ
                  </button>
                  <button
                    type="submit"
                    className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
                  >
                    บันทึกและเริ่มชั่งขยะ
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-4 flex flex-col gap-3 overflow-hidden">
                {/* ช่องค้นหา + ปุ่มเพิ่มสมาชิกใหม่ */}
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="พิมพ์ชื่อ หรือ รหัสสมาชิก..."
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={openQuickAddForm}
                    className="px-3.5 py-2.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold text-xs sm:text-sm flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>เพิ่มใหม่</span>
                  </button>
                </div>

                {/* แท็บเลือกหมู่ที่ 1-8 */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setVillageFilter('all')}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer ${
                      villageFilter === 'all'
                        ? 'bg-emerald-700 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    ทุกหมู่บ้าน
                  </button>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setVillageFilter(v)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer ${
                        villageFilter === v
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      หมู่ {v}
                    </button>
                  ))}
                </div>

                {/* รายชื่อสมาชิก */}
                <div className="overflow-y-auto divide-y divide-slate-100 max-h-80">
                  {filteredMembers.length === 0 ? (
                    <div className="py-10 text-center text-slate-400">
                      <p className="text-sm font-medium">ยังไม่มีรายชื่อสมาชิกในหมู่นี้</p>
                      <button
                        type="button"
                        onClick={openQuickAddForm}
                        className="mt-3 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                      >
                        + เพิ่มสมาชิกคนแรกเลย
                      </button>
                    </div>
                  ) : (
                    filteredMembers.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setSelectedMemberId(m.id);
                          setShowMemberPicker(false);
                        }}
                        className={`w-full py-3 px-2 flex items-center justify-between gap-2 text-left hover:bg-emerald-50 rounded-xl transition-colors cursor-pointer ${
                          m.id === selectedMemberId ? 'bg-emerald-50' : ''
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center shrink-0">
                            ม.{m.village}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-slate-800 truncate">
                              {m.full_name}
                            </p>
                            <p className="text-xs text-slate-500 font-mono">{m.member_code}</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-bold text-sm text-emerald-700">
                            {Number(m.balance).toLocaleString('th-TH', { minimumFractionDigits: 2 })} บ.
                          </p>
                          <p className="text-[11px] text-slate-400">ฝาก {m.deposit_months} เดือน</p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* หน้าต่างใบสรุปยอดสำหรับจดลงสมุดพกหลังบันทึกสำเร็จ */}
      {receiptData && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden">
            <div className="bg-emerald-600 text-white p-5 text-center">
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-2">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-extrabold">บันทึกเข้าบัญชีเรียบร้อย!</h3>
              <p className="text-xs text-emerald-100 mt-0.5">
                {receiptData.memberName} (หมู่ {receiptData.village} • {receiptData.memberCode})
              </p>
            </div>

            <div className="p-5 space-y-4">
              {/* รายการที่ชั่ง */}
              <div className="bg-slate-50 rounded-2xl p-3 text-xs space-y-1.5 max-h-40 overflow-y-auto">
                {receiptData.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between gap-2">
                    <span className="text-slate-600 truncate">
                      {it.name} ({it.totalQty} {it.unit})
                    </span>
                    <span className="font-bold text-slate-800 shrink-0">
                      {it.price > 0 ? `+${it.subtotal.toFixed(2)} บ.` : `+${it.points} แต้ม`}
                    </span>
                  </div>
                ))}
              </div>

              {/* ตัวเลขใหญ่สำหรับจดลงสมุดพก */}
              <div className="border-t border-b border-dashed border-slate-300 py-3 space-y-1.5 text-sm">
                <div className="flex justify-between text-slate-500">
                  <span>ยอดคงเหลือเดิม</span>
                  <span>{receiptData.oldBalance.toLocaleString('th-TH', { minimumFractionDigits: 2 })} บาท</span>
                </div>
                <div className="flex justify-between font-bold text-emerald-700">
                  <span>ฝากขายขยะวันนี้</span>
                  <span>+{receiptData.addedAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })} บาท</span>
                </div>
                <div className="flex justify-between items-baseline pt-1.5 border-t border-slate-100">
                  <span className="font-bold text-slate-800">ยอดเงินคงเหลือใหม่</span>
                  <span className="text-2xl font-extrabold text-emerald-700">
                    {receiptData.newBalance.toLocaleString('th-TH', { minimumFractionDigits: 2 })} บ.
                  </span>
                </div>
                {receiptData.addedPoints > 0 && (
                  <div className="flex justify-between text-xs font-bold text-amber-700 pt-1">
                    <span className="flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5" /> แต้มขยะอันตรายสะสมใหม่
                    </span>
                    <span>{receiptData.newPoints} แต้ม (+{receiptData.addedPoints})</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setReceiptData(null)}
                  className="py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm cursor-pointer"
                >
                  ชั่งให้คนเดิมต่อ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReceiptData(null);
                    setSelectedMemberId('');
                    setShowMemberPicker(true);
                  }}
                  className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
                >
                  ชั่งคนถัดไป ➡️
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}