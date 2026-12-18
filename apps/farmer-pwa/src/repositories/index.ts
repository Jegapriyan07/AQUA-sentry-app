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
      const mock = createMockRepositories();
      const analyticsUrl = import.meta.env.VITE_ANALYTICS_URL;
      if (analyticsUrl) {
        const fallbackEval = mock.clusters.runEvaluation.bind(mock.clusters);
        mock.clusters.runEvaluation = async (simulateGap: boolean) => {
          try {
            const resp = await fetch(`${analyticsUrl}/evaluate`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ simulate_gap: simulateGap }),
            });
            if (resp.ok) {
              return await resp.json();
            }
          } catch {
            // Fallback to Phase A mock evaluation when analytics server is offline
          }
          return fallbackEval(simulateGap);
        };
      }
      cachedRepos = mock;
    }
  }
  return cachedRepos;
}

export function setRepositories(repos: AquaSentryRepositories): void {
  cachedRepos = repos;
}
