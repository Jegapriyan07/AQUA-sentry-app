import { describe, expect, it } from 'vitest';
import { createMockRepositories } from '../repositories/mockRepository';

describe('mock role sign-in', () => {
  it('requires the selected role to match the demo account and clears it on sign-out', async () => {
    const auth = createMockRepositories().auth;
    const observedRoles: Array<string | null> = [];
    const unsubscribe = auth.subscribe((role) => observedRoles.push(role));

    await expect(
      auth.signIn('officer@aquasentry.demo', 'demo-password', 'farmer')
    ).rejects.toThrow('This account does not have farmer access.');
    expect(observedRoles).toEqual([null]);

    await auth.signIn('admin@aquasentry.demo', 'demo-password', 'admin');
    expect(observedRoles).toEqual([null, 'admin']);

    await auth.signOut();
    expect(observedRoles).toEqual([null, 'admin', null]);
    unsubscribe();
  });
});
