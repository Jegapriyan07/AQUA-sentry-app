import { createFirebaseRepositories } from './firebaseRepository';
import { createMockRepositories } from './mockRepository';
import type { AquaSentryRepositories } from './types';

let cachedRepos: AquaSentryRepositories | null = null;

export function getRepositories(): AquaSentryRepositories {
  if (!cachedRepos) {
    const mode = import.meta.env.VITE_DATA_MODE;
    if (mode === 'firebase') {
      cachedRepos = createFirebaseRepositories();
    } else {
      cachedRepos = createMockRepositories();
    }
  }
  return cachedRepos;
}

export function setRepositories(repos: AquaSentryRepositories): void {
  cachedRepos = repos;
}
