import { afterEach, describe, expect, it, vi } from 'vitest';
import { getRepositories, setRepositories } from '../repositories';
import { createMockRepositories } from '../repositories/mockRepository';
import { useAppStore } from '../store/useAppStore';

let restoreRepositories: (() => void) | undefined;
let cleanupListeners: (() => void) | undefined;

afterEach(() => {
  cleanupListeners?.();
  cleanupListeners = undefined;
  restoreRepositories?.();
  restoreRepositories = undefined;
  useAppStore.setState({ activeDevice: null, deviceState: 'disconnected' });
  vi.restoreAllMocks();
});

describe('farmer device initialization', () => {
  it('connects the first available node when farmer listeners start', async () => {
    const previousRepositories = getRepositories();
    const repositories = createMockRepositories();
    const firstDevice = repositories.ponds.listDevices?.()[0];
    if (!firstDevice || !repositories.ponds.connectDevice) {
      throw new Error('The mock repository must provide a default node.');
    }

    setRepositories(repositories);
    restoreRepositories = () => setRepositories(previousRepositories);
    const connectDevice = vi.fn(async () => firstDevice);
    repositories.ponds.connectDevice = connectDevice;

    cleanupListeners = useAppStore.getState().initListeners();

    await vi.waitFor(() => {
      expect(connectDevice).toHaveBeenCalledWith(firstDevice.id);
      expect(useAppStore.getState().activeDevice).toEqual(firstDevice);
      expect(useAppStore.getState().deviceState).toBe('live');
    });
  });
});
