import { CellValue, NumberFormatType } from '../types/spreadsheet';

export function formatCellValue(
  value: CellValue,
  formatType?: NumberFormatType,
  _customFormat?: string
): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'string') {
    if (value.startsWith('#')) return value; // Error codes: #DIV/0!, #REF!, etc.
    if (!formatType || formatType === 'General' || formatType === 'Text') return value;
    // Check if string can be parsed as number for formatting
    const num = Number(value);
    if (isNaN(num)) return value;
    return formatNumber(num, formatType);
  }
  if (typeof value === 'number') {
    return formatNumber(value, formatType || 'General');
  }
  return String(value);
}

function formatNumber(num: number, formatType: NumberFormatType): string {
  if (isNaN(num)) return '#VALUE!';
  if (!isFinite(num)) return '#NUM!';

  switch (formatType) {
    case 'Number':
      return num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    case 'Currency':
      return num.toLocaleString(undefined, {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

    case 'Accounting': {
      const isNeg = num < 0;
      const absFormatted = Math.abs(num).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      return isNeg ? `($ ${absFormatted})` : `$  ${absFormatted}`;
    }

    case 'Percentage':
      return (num * 100).toFixed(2) + '%';

    case 'Date': {
      // If Excel serial date (days since Dec 30 1899)
      const date = excelSerialToDate(num);
      return date.toLocaleDateString();
    }

    case 'Time': {
      const date = excelSerialToDate(num);
      return date.toLocaleTimeString();
    }

    case 'Date+Time': {
      const date = excelSerialToDate(num);
      return `${date.toLocaleDateString()} ${date.toLocaleTimeString()}`;
    }

    case 'Scientific':
      return num.toExponential(2).toUpperCase();

    case 'Fraction': {
      return toFraction(num);
    }

    case 'Text':
      return String(num);

    case 'General':
    default:
      if (Number.isInteger(num)) return String(num);
      // Floating precision cleanup
      return parseFloat(num.toFixed(6)).toString();
  }
}

export function excelSerialToDate(serial: number): Date {
  // If value is a modern Unix timestamp in ms or seconds
  if (serial > 100000000000) return new Date(serial);
  if (serial > 1000000000) return new Date(serial * 1000);

  // Excel day count starting Dec 30 1899
  const utcDays = Math.floor(serial - 25569);
  const utcValue = utcDays * 86400;
  const fractionalDay = serial - Math.floor(serial);
  let totalSeconds = Math.floor(86400 * fractionalDay);

  const seconds = totalSeconds % 60;
  totalSeconds = Math.floor(totalSeconds / 60);
  const minutes = totalSeconds % 60;
  const hours = Math.floor(totalSeconds / 60);

  const date = new Date(utcValue * 1000);
  date.setUTCHours(hours, minutes, seconds);
  return date;
}

export function dateToExcelSerial(date: Date): number {
  const epoch = new Date(1899, 11, 30);
  const diff = date.getTime() - epoch.getTime();
  return diff / (86400 * 1000);
}

function toFraction(val: number): string {
  const whole = Math.floor(val);
  const frac = val - whole;
  if (frac < 0.001) return String(whole);

  const maxDenominator = 16;
  let bestNum = 1;
  let bestDen = 1;
  let minError = Math.abs(frac - bestNum / bestDen);

  for (let den = 1; den <= maxDenominator; den++) {
    const num = Math.round(frac * den);
    const err = Math.abs(frac - num / den);
    if (err < minError) {
      bestNum = num;
      bestDen = den;
      minError = err;
    }
  }

  if (bestNum === 0) return String(whole);
  if (bestNum === bestDen) return String(whole + 1);
  return whole > 0 ? `${whole} ${bestNum}/${bestDen}` : `${bestNum}/${bestDen}`;
}
