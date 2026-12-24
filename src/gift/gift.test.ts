import { describe, expect, it } from 'vitest';
import { giftRoleFor } from './access';

describe('gift', () => {
  it('stays closed for everyone else', async () => {
    expect(await giftRoleFor('someone@example.com', true)).toBeNull();
    expect(await giftRoleFor('', true)).toBeNull();
  });
});
