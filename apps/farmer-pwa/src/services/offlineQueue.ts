import { openDB } from 'idb';
import type { FarmerReport } from '../types/domain';

const DB_NAME = 'aquasentry-offline-db';
const STORE_REPORTS = 'queued_reports';

async function getDb() {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_REPORTS)) {
        db.createObjectStore(STORE_REPORTS, { keyPath: 'id' });
      }
    },
  });
}

export async function enqueueOfflineReport(report: FarmerReport): Promise<void> {
  const db = await getDb();
  await db.put(STORE_REPORTS, report);
}

export async function getQueuedReports(): Promise<FarmerReport[]> {
  const db = await getDb();
  return db.getAll(STORE_REPORTS);
}

export async function removeQueuedReport(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(STORE_REPORTS, id);
}
