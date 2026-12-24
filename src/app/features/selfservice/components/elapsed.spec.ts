import { waitingTime } from './elapsed';

describe('waitingTime', () => {
  // 18:00 UTC is already the next day in Phnom Penh.
  const createdAt = '2027-01-14T18:00:00Z';

  it.each([
    ['2027-01-15', 'Since today'],
    ['2027-01-16', '1 day'],
    ['2027-01-20', '5 days'],
  ])('SELF-05 on %s an open request shows "%s"', (today, expected) => {
    expect(waitingTime({ status: 'PENDING', createdAt }, today)).toBe(expected);
    expect(waitingTime({ status: 'APPROVED', createdAt }, today)).toBe(expected);
  });

  it('SELF-05 a finished request is not waiting', () => {
    expect(waitingTime({ status: 'FULFILLED', createdAt }, '2027-01-20')).toBeNull();
  });
});
