"use client";

import type { DeviceKeyBundle } from "./e2ee-webcrypto";

const DB_NAME = "nexora-e2ee-keystore";
const DB_VERSION = 1;
const STORE_NAME = "device_keys";
const ACTIVE_KEY_ID = "primary-device-bundle";

export interface StoredDeviceKeyRecord {
  id: string;
  keyVersion: number;
  fingerprint: string;
  identityPublicJwk: JsonWebKey;
  agreementPublicJwk: JsonWebKey;
  identityPrivateKey: CryptoKey;
  agreementPrivateKey: CryptoKey;
  createdAt: string;
  rotatedAt?: string;
}

function openKeyStoreDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available in this browser context."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open keystore DB"));
  });
}

/**
 * Store non-extractable CryptoKey private handles directly inside IndexedDB.
 * Private keys are NEVER written to localStorage, cookies, or Service Worker caches.
 */
export async function saveDeviceKeys(
  bundle: DeviceKeyBundle,
  keyVersion = 1
): Promise<StoredDeviceKeyRecord> {
  const db = await openKeyStoreDb();
  const record: StoredDeviceKeyRecord = {
    id: ACTIVE_KEY_ID,
    keyVersion,
    fingerprint: bundle.fingerprint,
    identityPublicJwk: bundle.identityPublicJwk,
    agreementPublicJwk: bundle.agreementPublicJwk,
    identityPrivateKey: bundle.identityKeyPair.privateKey,
    agreementPrivateKey: bundle.agreementKeyPair.privateKey,
    createdAt: new Date().toISOString(),
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Failed to save device keys"));
  });
  db.close();
  return record;
}

export async function loadDeviceKeys(): Promise<StoredDeviceKeyRecord | null> {
  const db = await openKeyStoreDb();
  const result = await new Promise<StoredDeviceKeyRecord | null>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(ACTIVE_KEY_ID);
    req.onsuccess = () => resolve((req.result as StoredDeviceKeyRecord | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error("Failed to read device keys"));
  });
  db.close();
  return result;
}

export async function clearDeviceKeys(): Promise<void> {
  const db = await openKeyStoreDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(ACTIVE_KEY_ID);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Failed to clear device keys"));
  });
  db.close();
}
