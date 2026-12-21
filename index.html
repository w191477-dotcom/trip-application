export const FIREBASE_DB_URL = "https://travel-app-5bf9c-default-rtdb.firebaseio.com";
const LOCAL_PREFIX = "travel_pwa_room_";

export function normalizeRoomCode(roomCode) {
  return String(roomCode || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "");
}

function getLocalKey(roomCode) {
  const code = normalizeRoomCode(roomCode);
  return `${LOCAL_PREFIX}${code}`;
}

export function loadLocalTripState(roomCode) {
  const code = normalizeRoomCode(roomCode);
  if (!code) return null;
  try {
    const raw = localStorage.getItem(getLocalKey(code));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveLocalTripState(roomCode, state) {
  const code = normalizeRoomCode(roomCode);
  if (!code) throw new Error("請輸入有效的旅程代碼");

  const safeState = state && typeof state === "object" ? state : {};
  const payload = {
    roomCode: code,
    itinerary: Array.isArray(safeState.itinerary) ? safeState.itinerary : [],
    checklist: Array.isArray(safeState.checklist) ? safeState.checklist : [],
    expenses: Array.isArray(safeState.expenses) ? safeState.expenses : [],
    updatedAt: Date.now(),
    updatedBy: safeState.updatedBy || "member"
  };

  localStorage.setItem(getLocalKey(code), JSON.stringify(payload));
  return payload;
}

export async function pullTripFromCloud(roomCode) {
  const code = normalizeRoomCode(roomCode);
  if (!code) throw new Error("請輸入有效的旅程代碼");

  const res = await fetch(`${FIREBASE_DB_URL}/trips/${code}.json`, {
    method: "GET",
    cache: "no-store"
  });
  if (!res.ok) throw new Error(`雲端讀取失敗 (${res.status})`);

  const data = await res.json();
  if (!data) return null;

  localStorage.setItem(getLocalKey(code), JSON.stringify(data));
  return data;
}

export async function pushTripToCloud(roomCode, state, { force = false } = {}) {
  const code = normalizeRoomCode(roomCode);
  if (!code) throw new Error("請輸入有效的旅程代碼");

  const localPayload = saveLocalTripState(code, state);

  if (!force) {
    const cloudData = await pullTripFromCloud(code).catch(() => null);
    if (
      cloudData &&
      typeof cloudData.updatedAt === "number" &&
      cloudData.updatedAt > localPayload.updatedAt
    ) {
      const conflictError = new Error("雲端已有較新資料，請先同步最新或選擇強制覆蓋");
      conflictError.code = "CLOUD_NEWER";
      conflictError.cloudData = cloudData;
      throw conflictError;
    }
  }

  const res = await fetch(`${FIREBASE_DB_URL}/trips/${code}.json`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(localPayload)
  });
  if (!res.ok) throw new Error(`雲端上傳失敗 (${res.status})`);

  return res.json();
}

export function exportTripJson(roomCode, state) {
  const code = normalizeRoomCode(roomCode) || "trip";
  const payload = saveLocalTripState(code, state);
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = `travel-${code}-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importTripJsonFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        if (!parsed || typeof parsed !== "object") {
          reject(new Error("JSON 格式不正確"));
          return;
        }
        resolve(parsed);
      } catch {
        reject(new Error("無法解析 JSON 檔案"));
      }
    };
    reader.onerror = () => reject(new Error("讀取檔案失敗"));
    reader.readAsText(file);
  });
}
