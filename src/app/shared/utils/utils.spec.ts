import { FormControl, FormGroup, Validators } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { MAT_DATE_LOCALE } from '@angular/material/core';
import { fileName } from '../../core/services/file-download.service';
import { ApiError } from '../models/api.model';
import {
  HrmsDatePipe,
  HrmsDateTimePipe,
  HrmsDaysPipe,
  HrmsMoneyPipe,
  NOT_SET,
} from '../pipes/display.pipes';
import { formatIsoDate, fromIsoDate, HrmsDateAdapter, todayInPhnomPenh, toIsoDate } from './dates';
import { applyServerErrors, dateOrder, firstError } from './forms';
import { toHttpParams } from './http-params';
import { safePath } from './safe-path';

describe('display pipes', () => {
  it('NFR-05 shows large amounts without losing digits', () => {
    const money = new HrmsMoneyPipe();
    expect(money.transform({ amount: '90071992547409931.25', currency: 'USD' })).toBe(
      'USD 90,071,992,547,409,931.25',
    );
    expect(money.transform({ amount: '-1250', currency: 'USD' })).toBe('USD -1,250.00');
    expect(money.transform({ amount: '5000000', currency: 'KHR' })).toBe('KHR 5,000,000');
    expect(money.transform(null)).toBe(NOT_SET);
  });

  it('shows timestamps in Phnom Penh time and dates without a time zone', () => {
    expect(new HrmsDateTimePipe().transform('2027-01-14T18:30:00Z')).toBe('15 Jan 2027, 01:30');
    expect(new HrmsDateTimePipe().transform('2027-09-01T17:00:00Z')).toBe('2 Sep 2027, 00:00');
    expect(new HrmsDatePipe().transform('2027-01-15')).toBe('15 Jan 2027');
  });

  it('shows days without empty decimals', () => {
    const days = new HrmsDaysPipe();
    expect(['1.00', '2.50', '10', '0.5'].map((value) => days.transform(value))).toEqual([
      '1 day',
      '2.5 days',
      '10 days',
      '0.5 days',
    ]);
  });
});

describe('dates', () => {
  it('sends the day that the user picked', () => {
    expect(toIsoDate(new Date(2027, 0, 15))).toBe('2027-01-15');
    expect(toIsoDate(new Date(2027, 0, 15, 23, 59))).toBe('2027-01-15');
    expect(toIsoDate(fromIsoDate('2027-03-28'))).toBe('2027-03-28');
    expect(fromIsoDate('2027-02-30')).toBeNull();
    expect(formatIsoDate(null)).toBeNull();
    expect(todayInPhnomPenh(new Date('2027-01-14T17:00:00Z'))).toBe('2027-01-15');
  });

  it('reads typed dates with the day first', () => {
    TestBed.configureTestingModule({
      providers: [HrmsDateAdapter, { provide: MAT_DATE_LOCALE, useValue: 'en-GB' }],
    });
    const adapter = TestBed.inject(HrmsDateAdapter);
    for (const text of ['01/02/2027', '1 Feb 2027', '1 february 2027', '2027-02-01']) {
      expect(toIsoDate(adapter.parse(text))).toBe('2027-02-01');
    }
    expect(adapter.isValid(adapter.parse('31/02/2027') as Date)).toBe(false);
    expect(adapter.parse('')).toBeNull();
    expect(adapter.format(new Date(2027, 1, 1), 'date')).toBe('1 Feb 2027');
  });
});

describe('forms', () => {
  it('puts server messages next to their fields and returns the others', () => {
    const form = new FormGroup({ email: new FormControl('a', Validators.required) });
    const error = new ApiError(422, {
      code: 'VALIDATION_FAILED',
      message: 'Check the fields.',
      fieldErrors: [
        { field: 'email', code: 'DUPLICATE', message: 'This email is used.' },
        { field: 'other', code: 'X', message: 'Other problem.' },
      ],
      requestId: null,
      timestamp: null,
    });
    expect(applyServerErrors(form, error)).toEqual(['Other problem.']);
    expect(firstError(form.controls.email.errors)).toBe('This email is used.');
    form.controls.email.setValue('b');
    expect(form.valid).toBe(true);
  });

  it('accepts one-day and open date ranges only in order', () => {
    const range = (from: Date | null, to: Date | null) =>
      dateOrder(new FormGroup({ from: new FormControl(from), to: new FormControl(to) }));
    const day = new Date(2027, 0, 15);
    expect(range(day, day)).toBeNull();
    expect(range(day, null)).toBeNull();
    expect(range(day, new Date(2027, 0, 14))).toEqual({ dateOrder: true });
  });
});

describe('addresses and files', () => {
  it('follows only paths inside the app', () => {
    expect(safePath('/leave/requests?status=PENDING')).toBe('/leave/requests?status=PENDING');
    for (const path of ['//evil.example', '/\\evil.example', 'https://evil.example', '', null]) {
      expect(safePath(path)).toBeNull();
    }
  });

  it('leaves out empty query values and repeats lists', () => {
    expect(toHttpParams({ q: '', page: 0, status: ['A', 'B'], x: null }).toString()).toBe(
      'page=0&status=A&status=B',
    );
  });

  it('reads Khmer file names', () => {
    expect(
      fileName(`attachment; filename="x.pdf"; filename*=UTF-8''${encodeURIComponent('សុខា.pdf')}`),
    ).toBe('សុខា.pdf');
    expect(fileName('attachment; filename="report.csv"')).toBe('report.csv');
    expect(fileName(null)).toBeNull();
  });
});
