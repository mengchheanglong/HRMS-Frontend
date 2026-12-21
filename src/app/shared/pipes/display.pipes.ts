import { Pipe, PipeTransform } from '@angular/core';
import { Money } from '../models/api.model';
import { formatIsoDate } from '../utils/dates';

/** Shown for a missing value. Display it with hrms-value, which also tells screen readers. */
export const NOT_SET = '—';

const TIMESTAMP = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Phnom_Penh',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** "USD 1,250.00". Works on the text, so large amounts keep every digit. */
@Pipe({ name: 'hrmsMoney' })
export class HrmsMoneyPipe implements PipeTransform {
  transform(money: Money | null | undefined): string {
    const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(money?.amount ?? '');
    if (!money || !match) {
      return NOT_SET;
    }
    const [, sign, whole, fraction = ''] = match;
    const decimals =
      money.currency === 'USD'
        ? `.${fraction.padEnd(2, '0')}`
        : fraction && +fraction
          ? `.${fraction}`
          : '';
    return `${money.currency} ${sign}${whole.replace(/\B(?=(\d{3})+$)/g, ',')}${decimals}`;
  }
}

/** "15 Jan 2027" from YYYY-MM-DD. */
@Pipe({ name: 'hrmsDate' })
export class HrmsDatePipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return formatIsoDate(value) ?? NOT_SET;
  }
}

/** "15 Jan 2027, 08:30" in Phnom Penh time. */
@Pipe({ name: 'hrmsDateTime' })
export class HrmsDateTimePipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) {
      return NOT_SET;
    }
    const parts = Object.fromEntries(
      TIMESTAMP.formatToParts(new Date(value)).map(({ type, value: text }) => [type, text]),
    );
    // Some browsers write "Sept"; the interface uses three letters.
    return `${parts['day']} ${parts['month'].slice(0, 3)} ${parts['year']}, ${parts['hour']}:${parts['minute']}`;
  }
}

/** "1 day", "2.5 days". */
@Pipe({ name: 'hrmsDays' })
export class HrmsDaysPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (value === null || value === undefined || value === '') {
      return NOT_SET;
    }
    const text = value.includes('.') ? value.replace(/\.?0+$/, '') : value;
    return `${text} ${text === '1' ? 'day' : 'days'}`;
  }
}
