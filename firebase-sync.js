import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getDatabase,
  ref,
  get,
  set
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// 換成你 Firebase 專案原本的完整設定
const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "travel-app-5bf9c.firebaseapp.com",
  databaseURL: "https://travel-app-5bf9c-default-rtdb.firebaseio.com",
  projectId: "travel-app-5bf9c",
  storageBucket: "travel-app-5bf9c.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const db = getDatabase(app);

const LOCAL_PREFIX = "tripmate_rtdb_cache_";

function normalizeRoomCode(roomCode) {
  const clean = String(roomCode || "okinawa-6p").trim().replace(/[.#$[\]]/g, "_");
  return clean || "okinawa-6p";
}

function getTripRef(roomCode) {
  return ref(db, `trips/${normalizeRoomCode(roomCode)}`);
}

function toPlainArray(val) {
  if (!Array.isArray(val)) return [];
  return JSON.parse(JSON.stringify(val.filter(v => v !== undefined && v !== null)));
}

function sanitizePayload(roomCode, payload = {}) {
  const now = Date.now();
  const days = Array.isArray(payload.days)
    ? payload.days
    : Array.isArray(payload.itinerary)
      ? payload.itinerary
      : [];

  return {
    roomCode: normalizeRoomCode(roomCode),
    tripTitle: String(payload.tripTitle || "2026 沖繩自駕小旅行"),
    members: Array.isArray(payload.members) && payload.members.length
      ? toPlainArray(payload.members)
      : ["A", "B"],
    days: toPlainArray(days),
    itinerary: toPlainArray(days),
    checklist: toPlainArray(payload.checklist),
    expenses: toPlainArray(payload.expenses),
    phrases: toPlainArray(payload.phrases),
    menuItems: toPlainArray(payload.menuItems).map((m, i) => ({
      id: String(m.id || `m-${i}`),
      orig: String(m.orig || ""),
      zh: String(m.zh || m.orig || ""),
      price: Number(m.price) || 0,
      qty: Number(m.qty) || 0
    })),
    orderedHistory: toPlainArray(payload.orderedHistory),
    updatedAt: Number(payload.updatedAt) || now,
    updatedBy: String(payload.updatedBy || "我"),
    syncedAt: now
  };
}

export function loadLocalTripState(roomCode) {
  const code = normalizeRoomCode(roomCode);
  try {
    const raw = localStorage.getItem(LOCAL_PREFIX + code);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveLocalTripState(roomCode, payload) {
  const code = normalizeRoomCode(roomCode);
  const normalized = sanitizePayload(code, payload);
  localStorage.setItem(LOCAL_PREFIX + code, JSON.stringify(normalized));
  return normalized;
}

export async function pullTripFromCloud(roomCode) {
  const code = normalizeRoomCode(roomCode);
  const snap = await get(getTripRef(code));
  if (!snap.exists()) return null;

  const data = sanitizePayload(code, snap.val() || {});
  saveLocalTripState(code, data);
  return data;
}

export async function pushTripToCloud(roomCode, payload, options = {}) {
  const code = normalizeRoomCode(roomCode);
  const tripRef = getTripRef(code);
  const incoming = sanitizePayload(code, payload);

  if (!options.force && options.checkConflict) {
    const snap = await get(tripRef);
    if (snap.exists()) {
      const cloudData = sanitizePayload(code, snap.val() || {});
      const localBaseUpdatedAt = Number(options.baseUpdatedAt ?? 0);
      if (
        Number(cloudData.updatedAt || 0) > localBaseUpdatedAt + 1000 &&
        cloudData.updatedBy !== incoming.updatedBy
      ) {
        const err = new Error("雲端有較新資料");
        err.code = "CLOUD_NEWER";
        err.cloudData = cloudData;
        throw err;
      }
    }
  }

  const recordToSave = JSON.parse(JSON.stringify({
    ...incoming,
    updatedAt: Date.now()
  }));

  await set(tripRef, recordToSave);
  saveLocalTripState(code, recordToSave);
  return recordToSave;
}

export function exportTripJson(roomCode, payload) {
  const code = normalizeRoomCode(roomCode);
  const data = sanitizePayload(code, payload);
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${code}-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function importTripJsonFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        resolve(parsed);
      } catch {
        reject(new Error("JSON 格式無效"));
      }
    };
    reader.onerror = () => reject(new Error("讀取檔案失敗"));
    reader.readAsText(file);
  });
}

window.firebaseSync = {
  loadLocalTripState,
  saveLocalTripState,
  pushTripToCloud,
  pullTripFromCloud,
  exportTripJson,
  importTripJsonFile
};
