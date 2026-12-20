import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Firebase security rules specification checks', () => {
  const rulesPath = path.resolve(__dirname, '../../../../firebase/firestore.rules');
  const storagePath = path.resolve(__dirname, '../../../../firebase/storage.rules');
  const firestoreRules = fs.readFileSync(rulesPath, 'utf-8');
  const storageRules = fs.readFileSync(storagePath, 'utf-8');

  it('scopes farm reads by role and requires backend report creation', () => {
    expect(firestoreRules).toContain("request.auth.token.role == role");
    expect(firestoreRules).toContain("hasRole('admin')");
    expect(firestoreRules).toContain('isFarmOwner(farmId)');
    expect(firestoreRules).toContain('allow create: if false;');
    expect(firestoreRules).toContain('match /cases/{clusterId}');
    expect(firestoreRules).toContain("allow read: if hasRole('admin');");
    expect(firestoreRules).toContain('match /rateLimits/{rateLimitId}');
    expect(firestoreRules).toContain('match /devices/{deviceId}');
    expect(firestoreRules).toContain('allow read, write: if false;');
  });

  it('enforces size-bounded farm-scoped uploads in Storage rules', () => {
    expect(storageRules).toContain('match /reports/{farmId}/{allPaths=**}');
    expect(storageRules).toContain('request.auth.token.farmId == farmId');
    expect(storageRules).toContain("request.auth.token.role == 'farmer'");
    expect(storageRules).toContain('5 * 1024 * 1024');
  });
});
