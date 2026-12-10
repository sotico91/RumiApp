import { recentlyClosedDebts } from '../debts';

describe('recentlyClosedDebts', () => {
  const now = new Date('2026-12-10T12:00:00Z');

  it('keeps debts closed in the last two months, newest first, and drops older and open ones', () => {
    const list = [
      { id: 'old', closedAt: '2026-09-01T00:00:00Z' },
      { id: 'edge', closedAt: '2026-10-11T00:00:00Z' },
      { id: 'open' },
      { id: 'recent', closedAt: '2026-12-01T00:00:00Z' },
    ];
    expect(recentlyClosedDebts(list, now).map((d) => d.id)).toEqual(['recent', 'edge']);
  });
});
