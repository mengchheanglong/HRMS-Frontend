import { waitingTime } from './elapsed';

describe('waitingTime', () => {
  // 18:00 UTC is already the next day in Phnom Penh.
  const createdAt = '2027-01-14T18:00:00Z';

  it.each([
    ['2027-01-15', 'Since today'],
    ['2027-01-16', '1 day'],
    ['2027-01-20', '5 days'],
  ])('FR-HRMS-14-02 on %s an open request shows "%s"', (today, expected) => {
    expect(waitingTime({ state: 'SUBMITTED', createdAt }, today)).toBe(expected);
    expect(waitingTime({ state: 'IN_REVIEW', createdAt }, today)).toBe(expected);
  });

  it('FR-HRMS-14-02 a finished request is not waiting', () => {
    expect(waitingTime({ state: 'COMPLETED', createdAt }, '2027-01-20')).toBeNull();
  });
});
