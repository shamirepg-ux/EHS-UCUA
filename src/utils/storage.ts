import {
  DEFAULT_PROJECT_CONFIG,
  ObservationRecord,
  ProjectConfig,
  SubcontractorRecord,
} from '../types/safety';

const DB_NAME = 'usee_uact_safety_db';
const DB_VERSION = 2;
const STORE_OBSERVATIONS = 'observations';
const STORE_SUBCONTRACTORS = 'subcontractors';
const STORE_CONFIG = 'config';
const CONFIG_KEY = 'project_config';
const CLEAN_MIGRATION_KEY = 'ucua_production_clean_v1';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_OBSERVATIONS)) {
        db.createObjectStore(STORE_OBSERVATIONS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SUBCONTRACTORS)) {
        db.createObjectStore(STORE_SUBCONTRACTORS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_CONFIG)) {
        db.createObjectStore(STORE_CONFIG);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function normalizeConfig(raw?: Partial<ProjectConfig>): ProjectConfig {
  const merged = { ...DEFAULT_PROJECT_CONFIG, ...(raw || {}) };
  if (!merged.referencePrefix || merged.referencePrefix.trim().toUpperCase() === 'USUA') {
    merged.referencePrefix = 'UCUA';
  }
  return merged;
}

export async function loadProjectConfig(): Promise<ProjectConfig> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_CONFIG, 'readonly');
      const store = tx.objectStore(STORE_CONFIG);
      const req = store.get(CONFIG_KEY);
      req.onsuccess = () => {
        resolve(normalizeConfig(req.result));
      };
      req.onerror = () => resolve(DEFAULT_PROJECT_CONFIG);
    });
  } catch {
    try {
      const raw = localStorage.getItem(CONFIG_KEY);
      return raw ? normalizeConfig(JSON.parse(raw)) : DEFAULT_PROJECT_CONFIG;
    } catch {
      return DEFAULT_PROJECT_CONFIG;
    }
  }
}

export async function saveProjectConfig(config: ProjectConfig): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CONFIG, 'readwrite');
      tx.objectStore(STORE_CONFIG).put(config, CONFIG_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  }
}

export async function loadObservations(): Promise<ObservationRecord[]> {
  try {
    const db = await openDatabase();
    const existing = await new Promise<ObservationRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_OBSERVATIONS, 'readonly');
      const req = tx.objectStore(STORE_OBSERVATIONS).getAll();
      req.onsuccess = () => resolve((req.result as ObservationRecord[]) || []);
      req.onerror = () => reject(req.error);
    });

    // Ensure any legacy pre-release sample records are purged once for production readiness
    if (localStorage.getItem(CLEAN_MIGRATION_KEY) !== 'true') {
      const nonSample = existing.filter((rec) => !rec.id.startsWith('sample-'));
      if (nonSample.length !== existing.length) {
        await saveAllObservations(nonSample);
      }
      localStorage.setItem(CLEAN_MIGRATION_KEY, 'true');
      return sortObservationsDesc(nonSample);
    }

    return sortObservationsDesc(existing);
  } catch {
    const raw = localStorage.getItem('ucua_observations');
    if (raw) {
      return sortObservationsDesc(JSON.parse(raw) as ObservationRecord[]);
    }
    return [];
  }
}

export async function saveObservation(record: ObservationRecord): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_OBSERVATIONS, 'readwrite');
      tx.objectStore(STORE_OBSERVATIONS).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const all = await loadObservations();
    const updated = all.filter((item) => item.id !== record.id).concat(record);
    localStorage.setItem('ucua_observations', JSON.stringify(updated));
  }
}

export async function deleteObservation(id: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_OBSERVATIONS, 'readwrite');
      tx.objectStore(STORE_OBSERVATIONS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const all = await loadObservations();
    localStorage.setItem('ucua_observations', JSON.stringify(all.filter((r) => r.id !== id)));
  }
}

export async function saveAllObservations(records: ObservationRecord[]): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_OBSERVATIONS, 'readwrite');
      const store = tx.objectStore(STORE_OBSERVATIONS);
      store.clear();
      records.forEach((rec) => store.put(rec));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    localStorage.setItem('ucua_observations', JSON.stringify(records));
  }
}

export async function clearAllObservations(): Promise<void> {
  await saveAllObservations([]);
}

export async function loadSubcontractors(): Promise<SubcontractorRecord[]> {
  try {
    const db = await openDatabase();
    const list = await new Promise<SubcontractorRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_SUBCONTRACTORS, 'readonly');
      const req = tx.objectStore(STORE_SUBCONTRACTORS).getAll();
      req.onsuccess = () => resolve((req.result as SubcontractorRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
    return sortSubcontractorsAsc(list);
  } catch {
    const raw = localStorage.getItem('ucua_subcontractors');
    return raw ? sortSubcontractorsAsc(JSON.parse(raw) as SubcontractorRecord[]) : [];
  }
}

export async function saveSubcontractor(sub: SubcontractorRecord): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SUBCONTRACTORS, 'readwrite');
      tx.objectStore(STORE_SUBCONTRACTORS).put(sub);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const all = await loadSubcontractors();
    const updated = all.filter((item) => item.id !== sub.id).concat(sub);
    localStorage.setItem('ucua_subcontractors', JSON.stringify(updated));
  }
}

export async function deleteSubcontractor(id: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SUBCONTRACTORS, 'readwrite');
      tx.objectStore(STORE_SUBCONTRACTORS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const all = await loadSubcontractors();
    localStorage.setItem('ucua_subcontractors', JSON.stringify(all.filter((s) => s.id !== id)));
  }
}

export async function saveAllSubcontractors(subs: SubcontractorRecord[]): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SUBCONTRACTORS, 'readwrite');
      const store = tx.objectStore(STORE_SUBCONTRACTORS);
      store.clear();
      subs.forEach((s) => store.put(s));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    localStorage.setItem('ucua_subcontractors', JSON.stringify(subs));
  }
}

export function sortSubcontractorsAsc(list: SubcontractorRecord[]): SubcontractorRecord[] {
  return [...list].sort((a, b) => a.companyName.localeCompare(b.companyName));
}

export function sortObservationsDesc(list: ObservationRecord[]): ObservationRecord[] {
  return [...list].sort((a, b) => {
    const dateCompare = `${b.date}T${b.time || '00:00'}`.localeCompare(`${a.date}T${a.time || '00:00'}`);
    if (dateCompare !== 0) return dateCompare;
    return b.refNo.localeCompare(a.refNo);
  });
}

export function generateNextRefNo(prefix: string, existing: ObservationRecord[], dateStr: string): string {
  const year = dateStr.slice(0, 4) || String(new Date().getFullYear());
  const cleanPrefix = (prefix || 'UCUA').trim().toUpperCase();
  const pattern = new RegExp(`^${cleanPrefix}-${year}-(\\d+)$`);
  let maxSeq = 0;
  for (const item of existing) {
    const match = item.refNo.match(pattern);
    if (match) {
      const num = parseInt(match[1], 10);
      if (!Number.isNaN(num) && num > maxSeq) maxSeq = num;
    }
  }
  const nextSeq = String(maxSeq + 1).padStart(3, '0');
  return `${cleanPrefix}-${year}-${nextSeq}`;
}
