import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Firebase security rules specification checks', () => {
  const rulesPath = path.resolve(__dirname, '../../../../firebase/firestore.rules');
  const storagePath = path.resolve(__dirname, '../../../../firebase/storage.rules');
  const firestoreRules = fs.readFileSync(rulesPath, 'utf-8');
  const storageRules = fs.readFileSync(storagePath, 'utf-8');

  it('enforces farmer-own-farm writes and officer-read-all on Firestore', () => {
    expect(firestoreRules).toContain("request.auth.token.role == 'officer'");
    expect(firestoreRules).toContain('isFarmOwner(request.resource.data.farmId)');
    expect(firestoreRules).toContain('request.resource.data.ownerUid == request.auth.uid');
    expect(firestoreRules).toContain('match /devices/{deviceId}');
    expect(firestoreRules).toContain('allow read, write: if false;');
  });

  it('enforces size-bounded farm-scoped uploads in Storage rules', () => {
    expect(storageRules).toContain('match /reports/{farmId}/{allPaths=**}');
    expect(storageRules).toContain('request.auth.token.farmId == farmId');
    expect(storageRules).toContain('5 * 1024 * 1024');
  });
});
