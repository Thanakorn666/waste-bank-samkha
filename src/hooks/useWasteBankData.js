import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';

const CACHE_KEYS = {
  MEMBERS: 'wb_cache_members_v1',
  PRICES: 'wb_cache_prices_v1',
  TRANSACTIONS: 'wb_cache_transactions_v1',
  WITHDRAWALS: 'wb_cache_withdrawals_v1',
  QUEUE: 'wb_offline_queue_v1',
};

const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

const readStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('LocalStorage write failed:', err);
  }
};

export function useWasteBankData() {
  const [members, setMembers] = useState(() => readStorage(CACHE_KEYS.MEMBERS, []));
  const [wastePrices, setWastePrices] = useState(() => readStorage(CACHE_KEYS.PRICES, []));
  const [transactions, setTransactions] = useState(() => readStorage(CACHE_KEYS.TRANSACTIONS, []));
  const [withdrawRequests, setWithdrawRequests] = useState(() => readStorage(CACHE_KEYS.WITHDRAWALS, []));
  const [offlineQueue, setOfflineQueue] = useState(() => readStorage(CACHE_KEYS.QUEUE, []));

  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const isSyncingRef = useRef(false);

  // บันทึกแคชลงเครื่องทุกครั้งที่ข้อมูลเปลี่ยน
  useEffect(() => writeStorage(CACHE_KEYS.MEMBERS, members), [members]);
  useEffect(() => writeStorage(CACHE_KEYS.PRICES, wastePrices), [wastePrices]);
  useEffect(() => writeStorage(CACHE_KEYS.TRANSACTIONS, transactions), [transactions]);
  useEffect(() => writeStorage(CACHE_KEYS.WITHDRAWALS, withdrawRequests), [withdrawRequests]);
  useEffect(() => writeStorage(CACHE_KEYS.QUEUE, offlineQueue), [offlineQueue]);

  // ดึงข้อมูลล่าสุดทั้งหมดจาก Supabase มาเก็บไว้ในเครื่อง
  const fetchAllFromServer = useCallback(async () => {
    if (!navigator.onLine) {
      setIsLoading(false);
      return;
    }

    try {
      const [membersRes, pricesRes, txRes, withdrawRes] = await Promise.all([
        supabase.from('members').select('*').order('village', { ascending: true }).order('member_code', { ascending: true }),
        supabase.from('waste_prices').select('*').order('name', { ascending: true }),
        supabase.from('transactions').select('*').order('created_at', { ascending: false }).limit(500),
        supabase.from('withdraw_requests').select('*').order('requested_at', { ascending: false }),
      ]);

      if (!membersRes.error && membersRes.data) setMembers(membersRes.data);
      if (!pricesRes.error && pricesRes.data) setWastePrices(pricesRes.data);
      if (!txRes.error && txRes.data) setTransactions(txRes.data);
      if (!withdrawRes.error && withdrawRes.data) setWithdrawRequests(withdrawRes.data);

      setLastSyncedAt(new Date());
    } catch (err) {
      console.warn('Fetch error (using cached offline data):', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ส่งรายการที่ค้างอยู่ใน Offline Queue ขึ้น Supabase ทีละรายการตามลำดับ
  const syncOfflineQueue = useCallback(async () => {
    const currentQueue = readStorage(CACHE_KEYS.QUEUE, []);
    if (!navigator.onLine || currentQueue.length === 0 || isSyncingRef.current) {
      return;
    }

    isSyncingRef.current = true;
    setIsSyncing(true);
    let remainingQueue = [...currentQueue];

    try {
      for (const task of currentQueue) {
        const { type, payload } = task;
        let error = null;

        if (type === 'ADD_MEMBER') {
          const res = await supabase.from('members').upsert(payload);
          error = res.error;
        } else if (type === 'UPDATE_MEMBER') {
          const res = await supabase.from('members').update(payload.updates).eq('id', payload.id);
          error = res.error;
        } else if (type === 'DELETE_MEMBER') {
          const res = await supabase.from('members').delete().eq('id', payload.id);
          error = res.error;
        } else if (type === 'RECORD_DEPOSIT') {
          const { transaction, memberId, newBalance, newPoints, newMonths } = payload;
          const txRes = await supabase.from('transactions').upsert(transaction);
          if (txRes.error) {
            error = txRes.error;
          } else {
            const memRes = await supabase
              .from('members')
              .update({
                balance: newBalance,
                hazard_points: newPoints,
                deposit_months: newMonths,
              })
              .eq('id', memberId);
            error = memRes.error;
          }
        } else if (type === 'REQUEST_WITHDRAW') {
          const res = await supabase.from('withdraw_requests').upsert(payload);
          error = res.error;
        } else if (type === 'PROCESS_WITHDRAW') {
          const { requestId, status, paidAt, transaction, memberId, newBalance } = payload;
          const reqRes = await supabase
            .from('withdraw_requests')
            .update({ status, paid_at: paidAt })
            .eq('id', requestId);
          error = reqRes.error;

          if (!error && status === 'paid' && transaction) {
            await supabase.from('transactions').upsert(transaction);
            await supabase.from('members').update({ balance: newBalance }).eq('id', memberId);
          }
        } else if (type === 'FUNERAL_DEDUCT') {
          const { deceasedMemberId, deductTransactions, memberUpdates } = payload;
          await supabase.from('members').update({ status: 'deceased' }).eq('id', deceasedMemberId);
          if (deductTransactions.length > 0) {
            await supabase.from('transactions').upsert(deductTransactions);
          }
          for (const mu of memberUpdates) {
            await supabase.from('members').update({ balance: mu.balance }).eq('id', mu.id);
          }
        } else if (type === 'UPDATE_PRICE') {
          const res = await supabase
            .from('waste_prices')
            .update({ ...payload.updates, updated_at: new Date().toISOString() })
            .eq('id', payload.id);
          error = res.error;
        } else if (type === 'ADD_PRICE') {
          const res = await supabase.from('waste_prices').upsert(payload);
          error = res.error;
        } else if (type === 'DELETE_PRICE') {
          const res = await supabase.from('waste_prices').delete().eq('id', payload.id);
          error = res.error;
        }

        if (!error) {
          remainingQueue = remainingQueue.filter((q) => q.queueId !== task.queueId);
          setOfflineQueue(remainingQueue);
        } else {
          console.error('Sync task failed, will retry later:', task, error);
          break;
        }
      }

      if (remainingQueue.length === 0) {
        await fetchAllFromServer();
      }
    } finally {
      isSyncingRef.current = false;
      setIsSyncing(false);
    }
  }, [fetchAllFromServer]);

  // ตรวจจับสถานะ Online / Offline ของเครื่อง
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      syncOfflineQueue();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    fetchAllFromServer().then(() => {
      if (navigator.onLine) syncOfflineQueue();
    });

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [fetchAllFromServer, syncOfflineQueue]);

  // เปิด Realtime Subscription ให้ 2 เครื่องเห็นข้อมูลอัปเดตพร้อมกันทันทีเมื่อออนไลน์
  useEffect(() => {
    if (!isOnline) return;

    const channel = supabase
      .channel('waste-bank-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'members' }, () => {
        if (readStorage(CACHE_KEYS.QUEUE, []).length === 0) fetchAllFromServer();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'waste_prices' }, () => {
        if (readStorage(CACHE_KEYS.QUEUE, []).length === 0) fetchAllFromServer();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => {
        if (readStorage(CACHE_KEYS.QUEUE, []).length === 0) fetchAllFromServer();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'withdraw_requests' }, () => {
        if (readStorage(CACHE_KEYS.QUEUE, []).length === 0) fetchAllFromServer();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isOnline, fetchAllFromServer]);

  // Helper เพิ่มงานลงคิวออฟไลน์และสั่งซิงค์ทันทีถ้าออนไลน์
  const enqueueAction = (type, payload) => {
    const task = {
      queueId: generateId(),
      type,
      payload,
      createdAt: new Date().toISOString(),
    };
    const nextQueue = [...readStorage(CACHE_KEYS.QUEUE, []), task];
    writeStorage(CACHE_KEYS.QUEUE, nextQueue);
    setOfflineQueue(nextQueue);

    if (navigator.onLine) {
      setTimeout(() => syncOfflineQueue(), 100);
    }
  };

  // --- ฟังก์ชันจัดการข้อมูลทั้งหมด (ทำงานได้ทั้งตอน Online และ Offline) ---

  const addMember = (memberInput) => {
    const newMember = {
      id: generateId(),
      member_code: memberInput.member_code.trim(),
      village: Number(memberInput.village),
      full_name: memberInput.full_name.trim(),
      phone: memberInput.phone?.trim() || '',
      deposit_months: Number(memberInput.deposit_months || 0),
      balance: Number(memberInput.balance || 0),
      hazard_points: Number(memberInput.hazard_points || 0),
      status: 'active',
      created_at: new Date().toISOString(),
    };
    setMembers((prev) => [...prev, newMember]);
    enqueueAction('ADD_MEMBER', newMember);
    return newMember;
  };

  const updateMember = (id, updates) => {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, ...updates } : m)));
    enqueueAction('UPDATE_MEMBER', { id, updates });
  };

  const deleteMember = (id) => {
    setMembers((prev) => prev.filter((m) => m.id !== id));
    enqueueAction('DELETE_MEMBER', { id });
  };

  const recordDeposit = ({ member, items, totalAmount, pointsEarned, note = '' }) => {
    const now = new Date();
    const currentYearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    // ตรวจสอบว่าเดือนนี้สมาชิกคนนี้เคยฝากขยะไปแล้วหรือยัง (1 เดือนนับเป็น 1 เดือนสะสม)
    const alreadyDepositedThisMonth = transactions.some(
      (tx) =>
        tx.member_id === member.id &&
        tx.type === 'deposit' &&
        tx.created_at?.startsWith(currentYearMonth)
    );

    const newBalance = Number((Number(member.balance) + Number(totalAmount)).toFixed(2));
    const newPoints = Number(member.hazard_points || 0) + Number(pointsEarned || 0);
    const newMonths = alreadyDepositedThisMonth
      ? Number(member.deposit_months || 0)
      : Number(member.deposit_months || 0) + 1;

    const newTx = {
      id: generateId(),
      member_id: member.id,
      member_code: member.member_code,
      member_name: member.full_name,
      village: member.village,
      type: 'deposit',
      items,
      total_amount: Number(totalAmount.toFixed(2)),
      points_earned: Number(pointsEarned || 0),
      note,
      created_at: now.toISOString(),
    };

    setTransactions((prev) => [newTx, ...prev]);
    setMembers((prev) =>
      prev.map((m) =>
        m.id === member.id
          ? { ...m, balance: newBalance, hazard_points: newPoints, deposit_months: newMonths }
          : m
      )
    );

    enqueueAction('RECORD_DEPOSIT', {
      transaction: newTx,
      memberId: member.id,
      newBalance,
      newPoints,
      newMonths,
    });

    return newTx;
  };

  const requestWithdrawal = ({ member, amount }) => {
    const req = {
      id: generateId(),
      member_id: member.id,
      member_code: member.member_code,
      member_name: member.full_name,
      village: member.village,
      amount: Number(amount),
      status: 'pending',
      requested_at: new Date().toISOString(),
      paid_at: null,
    };
    setWithdrawRequests((prev) => [req, ...prev]);
    enqueueAction('REQUEST_WITHDRAW', req);
    return req;
  };

  const processWithdrawal = (requestId, status) => {
    const targetReq = withdrawRequests.find((r) => r.id === requestId);
    if (!targetReq) return;

    const paidAt = status === 'paid' ? new Date().toISOString() : null;
    let newTx = null;
    let newBalance = null;

    if (status === 'paid') {
      const member = members.find((m) => m.id === targetReq.member_id);
      if (member) {
        newBalance = Math.max(0, Number((Number(member.balance) - Number(targetReq.amount)).toFixed(2)));
        newTx = {
          id: generateId(),
          member_id: member.id,
          member_code: member.member_code,
          member_name: member.full_name,
          village: member.village,
          type: 'withdraw',
          items: [],
          total_amount: -Number(targetReq.amount),
          points_earned: 0,
          note: 'จ่ายเงินถอนตามคิวล่วงหน้า',
          created_at: paidAt,
        };
        setTransactions((prev) => [newTx, ...prev]);
        setMembers((prev) =>
          prev.map((m) => (m.id === member.id ? { ...m, balance: newBalance } : m))
        );
      }
    }

    setWithdrawRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status, paid_at: paidAt } : r))
    );

    enqueueAction('PROCESS_WITHDRAW', {
      requestId,
      status,
      paidAt,
      transaction: newTx,
      memberId: targetReq.member_id,
      newBalance,
    });
  };

  const deductFuneralFund = ({ deceasedMemberId, deductAmount = 20 }) => {
    const deceased = members.find((m) => m.id === deceasedMemberId);
    if (!deceased) return 0;

    // หักเงินเฉพาะสมาชิกที่ยังมีชีวิต และได้รับสิทธิ์คุ้มครอง (ฝากครบ 6 เดือน และยอดเงิน >= 300)
    const eligibleMembers = members.filter(
      (m) =>
        m.id !== deceasedMemberId &&
        m.status === 'active' &&
        Number(m.deposit_months) >= 6 &&
        Number(m.balance) >= 300
    );

    const nowIso = new Date().toISOString();
    const deductTransactions = [];
    const memberUpdates = [];

    eligibleMembers.forEach((m) => {
      const nextBal = Number((Number(m.balance) - deductAmount).toFixed(2));
      memberUpdates.push({ id: m.id, balance: nextBal });
      deductTransactions.push({
        id: generateId(),
        member_id: m.id,
        member_code: m.member_code,
        member_name: m.full_name,
        village: m.village,
        type: 'funeral_deduct',
        items: [],
        total_amount: -deductAmount,
        points_earned: 0,
        note: `หักฌาปนกิจ (${deceased.full_name} หมู่ ${deceased.village})`,
        created_at: nowIso,
      });
    });

    setMembers((prev) =>
      prev.map((m) => {
        if (m.id === deceasedMemberId) return { ...m, status: 'deceased' };
        const upd = memberUpdates.find((u) => u.id === m.id);
        return upd ? { ...m, balance: upd.balance } : m;
      })
    );
    setTransactions((prev) => [...deductTransactions, ...prev]);

    enqueueAction('FUNERAL_DEDUCT', {
      deceasedMemberId,
      deductTransactions,
      memberUpdates,
    });

    return eligibleMembers.length;
  };

  const updateWastePrice = (id, updates) => {
    setWastePrices((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates, updated_at: new Date().toISOString() } : p))
    );
    enqueueAction('UPDATE_PRICE', { id, updates });
  };

  const addWastePrice = (priceInput) => {
    const newPrice = {
      id: generateId(),
      name: priceInput.name.trim(),
      category: priceInput.category || 'ยอดฮิต',
      unit: priceInput.unit || 'กก.',
      price: Number(priceInput.price || 0),
      points_per_unit: Number(priceInput.points_per_unit || 0),
      icon: priceInput.icon || '♻️',
      color: priceInput.color || 'emerald',
      updated_at: new Date().toISOString(),
    };
    setWastePrices((prev) => [...prev, newPrice]);
    enqueueAction('ADD_PRICE', newPrice);
    return newPrice;
  };

  const deleteWastePrice = (id) => {
    setWastePrices((prev) => prev.filter((p) => p.id !== id));
    enqueueAction('DELETE_PRICE', { id });
  };

  return {
    members,
    wastePrices,
    transactions,
    withdrawRequests,
    offlineQueue,
    isOnline,
    isLoading,
    isSyncing,
    lastSyncedAt,
    syncOfflineQueue,
    fetchAllFromServer,
    addMember,
    updateMember,
    deleteMember,
    recordDeposit,
    requestWithdrawal,
    processWithdrawal,
    deductFuneralFund,
    updateWastePrice,
    addWastePrice,
    deleteWastePrice,
  };
}