import { openDB } from 'idb';

const DB_NAME = 'pos-offline-db';
const STORE_NAME = 'pending-actions';
const CONFLICTS_STORE = 'sync-conflicts';

export async function getDB() {
  return openDB(DB_NAME, 2, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
      if (oldVersion < 2) {
        db.createObjectStore(CONFLICTS_STORE, { keyPath: 'id', autoIncrement: true });
      }
    },
  });
}

export async function queueAction(action) {
  const db = await getDB();
  return db.add(STORE_NAME, {
    ...action,
    createdAt: new Date().toISOString(),
  });
}

export async function getQueuedActions() {
  const db = await getDB();
  return db.getAll(STORE_NAME);
}

export async function removeQueuedAction(id) {
  const db = await getDB();
  return db.delete(STORE_NAME, id);
}

export async function getQueueCount() {
  const db = await getDB();
  return db.count(STORE_NAME);
}

export async function saveConflict(conflict) {
  const db = await getDB();
  return db.add(CONFLICTS_STORE, { ...conflict, detectedAt: new Date().toISOString() });
}

export async function getConflicts() {
  const db = await getDB();
  return db.getAll(CONFLICTS_STORE);
}

export async function removeConflict(id) {
  const db = await getDB();
  return db.delete(CONFLICTS_STORE, id);
}