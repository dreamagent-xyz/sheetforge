import { CellValue } from '../types/spreadsheet';
import { excelSerialToDate, dateToExcelSerial, formatCellValue } from '../utils/formatter';

export type EvalValue = CellValue | EvalValue[] | EvalValue[][];

export function flattenValues(args: EvalValue[]): CellValue[] {
  const result: CellValue[] = [];
  for (const arg of args) {
    if (Array.isArray(arg)) {
      result.push(...flattenValues(arg));
    } else {
      result.push(arg);
    }
  }
  return result;
}

export function toNumber(val: any): number {
  if (val === null || val === undefined || val === '') return 0;
  if (typeof val === 'number') return val;
  if (typeof val === 'boolean') return val ? 1 : 0;
  const parsed = parseFloat(String(val).replace(/,/g, ''));
  if (isNaN(parsed)) throw new Error('#VALUE!');
  return parsed;
}

export function toString(val: any): string {
  if (val === null || val === undefined) return '';
  return String(val);
}

export function matchesCriteria(cellVal: any, criteria: any): boolean {
  if (criteria === null || criteria === undefined) {
    return cellVal === null || cellVal === undefined || cellVal === '';
  }

  const critStr = String(criteria).trim();

  // Comparison operators e.g. ">50", "<=10", "<>0", "=Text"
  const opMatch = critStr.match(/^(>=|<=|<>|>|<|=)(.*)$/);
  if (opMatch) {
    const op = opMatch[1];
    const target = opMatch[2].trim();
    const cellNum = Number(cellVal);
    const targetNum = Number(target);

    if (!isNaN(cellNum) && !isNaN(targetNum)) {
      switch (op) {
        case '>': return cellNum > targetNum;
        case '>=': return cellNum >= targetNum;
        case '<': return cellNum < targetNum;
        case '<=': return cellNum <= targetNum;
        case '<>': return cellNum !== targetNum;
        case '=': return cellNum === targetNum;
      }
    } else {
      const cellStr = String(cellVal).toLowerCase();
      const targetLower = target.toLowerCase();
      switch (op) {
        case '<>': return cellStr !== targetLower;
        case '=': return cellStr === targetLower;
        default: return false;
      }
    }
  }

  // Wildcard match e.g. "*test*" or "?est"
  if (critStr.includes('*') || critStr.includes('?')) {
    const regexStr = '^' + critStr.replace(/\./g, '\\.').replace(/\*/g, '.*').replace(/\?/g, '.') + '$';
    const regex = new RegExp(regexStr, 'i');
    return regex.test(String(cellVal));
  }

  // Exact comparison (case-insensitive for strings, numeric for numbers)
  if (typeof cellVal === 'number' && !isNaN(Number(critStr))) {
    return cellVal === Number(critStr);
  }
  return String(cellVal).toLowerCase() === critStr.toLowerCase();
}

export const EXCEL_FUNCTIONS: Record<string, (...args: any[]) => any> = {
  // --- Mathematical ---
  SUM: (...args: any[]) => {
    const vals = flattenValues(args);
    let sum = 0;
    for (const v of vals) {
      if (typeof v === 'number') sum += v;
      else if (typeof v === 'string' && !isNaN(Number(v)) && v.trim() !== '') sum += Number(v);
    }
    return sum;
  },

  PRODUCT: (...args: any[]) => {
    const vals = flattenValues(args);
    let prod = 1;
    let hasNum = false;
    for (const v of vals) {
      if (typeof v === 'number') {
        prod *= v;
        hasNum = true;
      }
    }
    return hasNum ? prod : 0;
  },

  ABS: (x: any) => Math.abs(toNumber(x)),

  ROUND: (x: any, digits: any = 0) => {
    const num = toNumber(x);
    const d = toNumber(digits);
    const factor = Math.pow(10, d);
    return Math.round(num * factor) / factor;
  },

  ROUNDUP: (x: any, digits: any = 0) => {
    const num = toNumber(x);
    const d = toNumber(digits);
    const factor = Math.pow(10, d);
    return (num >= 0 ? Math.ceil(num * factor) : Math.floor(num * factor)) / factor;
  },

  ROUNDDOWN: (x: any, digits: any = 0) => {
    const num = toNumber(x);
    const d = toNumber(digits);
    const factor = Math.pow(10, d);
    return (num >= 0 ? Math.floor(num * factor) : Math.ceil(num * factor)) / factor;
  },

  INT: (x: any) => Math.floor(toNumber(x)),

  MOD: (n: any, d: any) => {
    const divisor = toNumber(d);
    if (divisor === 0) throw new Error('#DIV/0!');
    return toNumber(n) % divisor;
  },

  POWER: (base: any, exp: any) => Math.pow(toNumber(base), toNumber(exp)),

  SQRT: (x: any) => {
    const val = toNumber(x);
    if (val < 0) throw new Error('#NUM!');
    return Math.sqrt(val);
  },

  // --- Statistical ---
  AVERAGE: (...args: any[]) => {
    const vals = flattenValues(args);
    let sum = 0;
    let count = 0;
    for (const v of vals) {
      if (typeof v === 'number') {
        sum += v;
        count++;
      } else if (typeof v === 'string' && !isNaN(Number(v)) && v.trim() !== '') {
        sum += Number(v);
        count++;
      }
    }
    if (count === 0) throw new Error('#DIV/0!');
    return sum / count;
  },

  COUNT: (...args: any[]) => {
    const vals = flattenValues(args);
    return vals.filter((v) => typeof v === 'number' || (typeof v === 'string' && !isNaN(Number(v)) && v.trim() !== '')).length;
  },

  COUNTA: (...args: any[]) => {
    const vals = flattenValues(args);
    return vals.filter((v) => v !== null && v !== undefined && v !== '').length;
  },

  MAX: (...args: any[]) => {
    const vals = flattenValues(args).filter((v) => typeof v === 'number') as number[];
    if (vals.length === 0) return 0;
    return Math.max(...vals);
  },

  MIN: (...args: any[]) => {
    const vals = flattenValues(args).filter((v) => typeof v === 'number') as number[];
    if (vals.length === 0) return 0;
    return Math.min(...vals);
  },

  MEDIAN: (...args: any[]) => {
    const vals = flattenValues(args).filter((v) => typeof v === 'number') as number[];
    if (vals.length === 0) throw new Error('#NUM!');
    vals.sort((a, b) => a - b);
    const mid = Math.floor(vals.length / 2);
    return vals.length % 2 !== 0 ? vals[mid] : (vals[mid - 1] + vals[mid]) / 2;
  },

  STDEV: (...args: any[]) => {
    const vals = flattenValues(args).filter((v) => typeof v === 'number') as number[];
    if (vals.length < 2) throw new Error('#DIV/0!');
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const variance = vals.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / (vals.length - 1);
    return Math.sqrt(variance);
  },

  VAR: (...args: any[]) => {
    const vals = flattenValues(args).filter((v) => typeof v === 'number') as number[];
    if (vals.length < 2) throw new Error('#DIV/0!');
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    return vals.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / (vals.length - 1);
  },

  COUNTIF: (range: any, criteria: any) => {
    const vals = flattenValues([range]);
    return vals.filter((v) => matchesCriteria(v, criteria)).length;
  },

  COUNTIFS: (...args: any[]) => {
    if (args.length < 2 || args.length % 2 !== 0) throw new Error('#VALUE!');
    const pairs: { range: any[]; crit: any }[] = [];
    for (let i = 0; i < args.length; i += 2) {
      pairs.push({ range: flattenValues([args[i]]), crit: args[i + 1] });
    }
    const len = pairs[0].range.length;
    let count = 0;
    for (let i = 0; i < len; i++) {
      const matchAll = pairs.every((p) => matchesCriteria(p.range[i], p.crit));
      if (matchAll) count++;
    }
    return count;
  },

  // --- Logical ---
  IF: (condition: any, trueVal: any, falseVal: any = false) => {
    return condition ? trueVal : falseVal;
  },

  IFS: (...args: any[]) => {
    if (args.length < 2 || args.length % 2 !== 0) throw new Error('#VALUE!');
    for (let i = 0; i < args.length; i += 2) {
      if (Boolean(args[i])) return args[i + 1];
    }
    throw new Error('#N/A');
  },

  AND: (...args: any[]) => {
    const vals = flattenValues(args);
    if (vals.length === 0) throw new Error('#VALUE!');
    return vals.every((v) => Boolean(v));
  },

  OR: (...args: any[]) => {
    const vals = flattenValues(args);
    if (vals.length === 0) throw new Error('#VALUE!');
    return vals.some((v) => Boolean(v));
  },

  NOT: (val: any) => !Boolean(val),

  IFERROR: (val: any, fallback: any) => {
    if (typeof val === 'string' && val.startsWith('#')) return fallback;
    return val;
  },

  TRUE: () => true,
  FALSE: () => false,

  // --- Text ---
  CONCAT: (...args: any[]) => {
    return flattenValues(args).map(toString).join('');
  },

  CONCATENATE: (...args: any[]) => {
    return flattenValues(args).map(toString).join('');
  },

  LEFT: (text: any, numChars: any = 1) => {
    const str = toString(text);
    return str.substring(0, Math.max(0, toNumber(numChars)));
  },

  RIGHT: (text: any, numChars: any = 1) => {
    const str = toString(text);
    const n = Math.max(0, toNumber(numChars));
    return str.substring(Math.max(0, str.length - n));
  },

  MID: (text: any, startNum: any, numChars: any) => {
    const str = toString(text);
    const start = Math.max(1, toNumber(startNum)) - 1;
    const len = Math.max(0, toNumber(numChars));
    return str.substring(start, start + len);
  },

  LEN: (text: any) => toString(text).length,

  LOWER: (text: any) => toString(text).toLowerCase(),

  UPPER: (text: any) => toString(text).toUpperCase(),

  TRIM: (text: any) => toString(text).trim().replace(/\s+/g, ' '),

  SUBSTITUTE: (text: any, oldText: any, newText: any, instanceNum?: any) => {
    const str = toString(text);
    const target = toString(oldText);
    const replacement = toString(newText);
    if (!target) return str;
    if (instanceNum === undefined) {
      return str.split(target).join(replacement);
    }
    let count = 0;
    const inst = toNumber(instanceNum);
    return str.replace(new RegExp(target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), (match) => {
      count++;
      return count === inst ? replacement : match;
    });
  },

  TEXT: (value: any, formatText: any) => {
    const v = toNumber(value);
    const fmt = String(formatText ?? '').trim();
    if (isNaN(v)) return String(value ?? '');
    if (fmt.includes('$')) {
      return `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    if (fmt.includes('%')) {
      return `${(v * 100).toFixed(2)}%`;
    }
    if (fmt.includes('0.00')) {
      return v.toFixed(2);
    }
    if (fmt.includes('0')) {
      return Math.round(v).toLocaleString('en-US');
    }
    return String(v);
  },

  VALUE: (text: any) => toNumber(text),

  // --- Date & Time ---
  DATE: (year: any, month: any, day: any) => {
    const d = new Date(toNumber(year), toNumber(month) - 1, toNumber(day));
    return dateToExcelSerial(d);
  },

  DAY: (serial: any) => {
    const d = excelSerialToDate(toNumber(serial));
    return d.getDate();
  },

  MONTH: (serial: any) => {
    const d = excelSerialToDate(toNumber(serial));
    return d.getMonth() + 1;
  },

  YEAR: (serial: any) => {
    const d = excelSerialToDate(toNumber(serial));
    return d.getFullYear();
  },

  TODAY: () => {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return dateToExcelSerial(d);
  },

  NOW: () => {
    return dateToExcelSerial(new Date());
  },

  DATEDIF: (startDate: any, endDate: any, unit: any) => {
    const start = excelSerialToDate(toNumber(startDate));
    const end = excelSerialToDate(toNumber(endDate));
    if (start > end) throw new Error('#NUM!');

    const u = toString(unit).toUpperCase();
    switch (u) {
      case 'Y':
        return end.getFullYear() - start.getFullYear() - (end < new Date(end.getFullYear(), start.getMonth(), start.getDate()) ? 1 : 0);
      case 'M':
        return (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
      case 'D':
        return Math.floor((end.getTime() - start.getTime()) / (86400 * 1000));
      default:
        throw new Error('#VALUE!');
    }
  },

  WEEKDAY: (serial: any, returnType: any = 1) => {
    const d = excelSerialToDate(toNumber(serial));
    const day = d.getDay(); // 0 is Sunday
    const rt = toNumber(returnType);
    if (rt === 1) return day + 1; // 1 (Sun) to 7 (Sat)
    if (rt === 2) return day === 0 ? 7 : day; // 1 (Mon) to 7 (Sun)
    return day;
  },

  // --- Lookup & Reference ---
  INDEX: (array: any, rowNum: any, colNum?: any) => {
    if (!Array.isArray(array)) return array;
    const r = toNumber(rowNum) - 1;
    if (r < 0 || r >= array.length) throw new Error('#REF!');
    const row = array[r];
    if (colNum === undefined) return row;
    if (!Array.isArray(row)) return row;
    const c = toNumber(colNum) - 1;
    if (c < 0 || c >= row.length) throw new Error('#REF!');
    return row[c];
  },

  MATCH: (lookupVal: any, lookupArray: any, matchType: any = 0) => {
    const arr = flattenValues([lookupArray]);
    const mt = toNumber(matchType);

    for (let i = 0; i < arr.length; i++) {
      if (mt === 0) {
        if (matchesCriteria(arr[i], lookupVal)) return i + 1;
      } else if (mt === 1) { // less than or equal (sorted asc)
        if (arr[i] === lookupVal) return i + 1;
        if (arr[i] != null && lookupVal != null && (arr[i] as any) > (lookupVal as any)) return i > 0 ? i : 1;
      } else if (mt === -1) { // greater than or equal (sorted desc)
        if (arr[i] === lookupVal) return i + 1;
        if (arr[i] != null && lookupVal != null && (arr[i] as any) < (lookupVal as any)) return i > 0 ? i : 1;
      }
    }
    throw new Error('#N/A');
  },

  VLOOKUP: (lookupVal: any, tableArray: any[][], colIndex: any, rangeLookup: any = true) => {
    if (!Array.isArray(tableArray) || tableArray.length === 0) throw new Error('#REF!');
    const colIdx = toNumber(colIndex) - 1;
    const exact = !Boolean(rangeLookup);

    for (let i = 0; i < tableArray.length; i++) {
      const row = tableArray[i];
      if (!row || colIdx < 0 || colIdx >= row.length) throw new Error('#REF!');
      const key = row[0];

      if (exact) {
        if (matchesCriteria(key, lookupVal)) return row[colIdx];
      } else {
        if (matchesCriteria(key, lookupVal) || key >= lookupVal) return row[colIdx];
      }
    }
    throw new Error('#N/A');
  },

  HLOOKUP: (lookupVal: any, tableArray: any[][], rowIndex: any, rangeLookup: any = true) => {
    if (!Array.isArray(tableArray) || tableArray.length === 0) throw new Error('#REF!');
    const rowIdx = toNumber(rowIndex) - 1;
    if (rowIdx < 0 || rowIdx >= tableArray.length) throw new Error('#REF!');
    const headerRow = tableArray[0];
    const exact = !Boolean(rangeLookup);

    for (let c = 0; c < headerRow.length; c++) {
      const key = headerRow[c];
      if (exact) {
        if (matchesCriteria(key, lookupVal)) return tableArray[rowIdx][c];
      } else {
        if (matchesCriteria(key, lookupVal) || key >= lookupVal) return tableArray[rowIdx][c];
      }
    }
    throw new Error('#N/A');
  },

  XLOOKUP: (
    lookupVal: any,
    lookupArray: any[],
    returnArray: any[],
    ifNotFound: any = '#N/A',
    matchMode: any = 0
  ) => {
    const lArr = flattenValues([lookupArray]);
    const rArr = flattenValues([returnArray]);

    for (let i = 0; i < lArr.length; i++) {
      if (matchMode === 0) { // Exact match
        if (matchesCriteria(lArr[i], lookupVal)) {
          return i < rArr.length ? rArr[i] : null;
        }
      } else if (matchMode === -1) { // Exact or next smaller
        if (matchesCriteria(lArr[i], lookupVal) || (lArr[i] != null && lookupVal != null && (lArr[i] as any) <= (lookupVal as any))) {
          return i < rArr.length ? rArr[i] : null;
        }
      } else if (matchMode === 1) { // Exact or next larger
        if (matchesCriteria(lArr[i], lookupVal) || (lArr[i] != null && lookupVal != null && (lArr[i] as any) >= (lookupVal as any))) {
          return i < rArr.length ? rArr[i] : null;
        }
      }
    }
    if (ifNotFound === '#N/A') throw new Error('#N/A');
    return ifNotFound;
  },

  // --- Conditional Aggregations ---
  SUMIF: (range: any, criteria: any, sumRange?: any) => {
    const rVals = flattenValues([range]);
    const sVals = sumRange !== undefined ? flattenValues([sumRange]) : rVals;
    let sum = 0;
    for (let i = 0; i < rVals.length; i++) {
      if (matchesCriteria(rVals[i], criteria)) {
        const val = i < sVals.length ? sVals[i] : 0;
        if (typeof val === 'number') sum += val;
        else if (typeof val === 'string' && !isNaN(Number(val))) sum += Number(val);
      }
    }
    return sum;
  },

  SUMIFS: (sumRange: any, ...criteriaPairs: any[]) => {
    if (criteriaPairs.length < 2 || criteriaPairs.length % 2 !== 0) throw new Error('#VALUE!');
    const sVals = flattenValues([sumRange]);
    const pairs: { range: any[]; crit: any }[] = [];
    for (let i = 0; i < criteriaPairs.length; i += 2) {
      pairs.push({ range: flattenValues([criteriaPairs[i]]), crit: criteriaPairs[i + 1] });
    }
    let sum = 0;
    for (let i = 0; i < sVals.length; i++) {
      const matchAll = pairs.every((p) => i < p.range.length && matchesCriteria(p.range[i], p.crit));
      if (matchAll) {
        const val = sVals[i];
        if (typeof val === 'number') sum += val;
        else if (typeof val === 'string' && !isNaN(Number(val))) sum += Number(val);
      }
    }
    return sum;
  },

  AVERAGEIF: (range: any, criteria: any, avgRange?: any) => {
    const rVals = flattenValues([range]);
    const aVals = avgRange !== undefined ? flattenValues([avgRange]) : rVals;
    let sum = 0;
    let count = 0;
    for (let i = 0; i < rVals.length; i++) {
      if (matchesCriteria(rVals[i], criteria)) {
        const val = i < aVals.length ? aVals[i] : 0;
        if (typeof val === 'number') {
          sum += val;
          count++;
        }
      }
    }
    if (count === 0) throw new Error('#DIV/0!');
    return sum / count;
  },

  AVERAGEIFS: (avgRange: any, ...criteriaPairs: any[]) => {
    if (criteriaPairs.length < 2 || criteriaPairs.length % 2 !== 0) throw new Error('#VALUE!');
    const aVals = flattenValues([avgRange]);
    const pairs: { range: any[]; crit: any }[] = [];
    for (let i = 0; i < criteriaPairs.length; i += 2) {
      pairs.push({ range: flattenValues([criteriaPairs[i]]), crit: criteriaPairs[i + 1] });
    }
    let sum = 0;
    let count = 0;
    for (let i = 0; i < aVals.length; i++) {
      const matchAll = pairs.every((p) => i < p.range.length && matchesCriteria(p.range[i], p.crit));
      if (matchAll) {
        const val = aVals[i];
        if (typeof val === 'number') {
          sum += val;
          count++;
        }
      }
    }
    if (count === 0) throw new Error('#DIV/0!');
    return sum / count;
  },

  // --- Information Functions ---
  ISBLANK: (val: any) => val === null || val === undefined || val === '',
  ISNUMBER: (val: any) => typeof val === 'number' && !isNaN(val),
  ISTEXT: (val: any) => typeof val === 'string' && !val.startsWith('#'),
  ISNONTEXT: (val: any) => typeof val !== 'string' || val.startsWith('#'),
  ISERROR: (val: any) => typeof val === 'string' && val.startsWith('#'),
  ISERR: (val: any) => typeof val === 'string' && val.startsWith('#') && val !== '#N/A',
  ISNA: (val: any) => val === '#N/A',
  TYPE: (val: any) => {
    if (typeof val === 'number') return 1;
    if (typeof val === 'string') return val.startsWith('#') ? 16 : 2;
    if (typeof val === 'boolean') return 4;
    return 1;
  },

  // --- Math & Trigonometry Functions ---
  CEILING: (num: any, sig: any = 1) => {
    const n = toNumber(num);
    const s = toNumber(sig);
    if (s === 0) return 0;
    return Math.ceil(n / s) * s;
  },
  FLOOR: (num: any, sig: any = 1) => {
    const n = toNumber(num);
    const s = toNumber(sig);
    if (s === 0) return 0;
    return Math.floor(n / s) * s;
  },
  SIGN: (num: any) => Math.sign(toNumber(num)),
  TRUNC: (num: any, digits: any = 0) => {
    const n = toNumber(num);
    const d = Math.pow(10, toNumber(digits));
    return Math.trunc(n * d) / d;
  },
  RAND: () => Math.random(),
  RANDBETWEEN: (min: any, max: any) => {
    const b = toNumber(min);
    const t = toNumber(max);
    return Math.floor(Math.random() * (t - b + 1)) + b;
  },
  EXP: (num: any) => Math.exp(toNumber(num)),
  LN: (num: any) => {
    const n = toNumber(num);
    if (n <= 0) throw new Error('#NUM!');
    return Math.log(n);
  },
  LOG: (num: any, base: any = 10) => {
    const n = toNumber(num);
    const b = toNumber(base);
    if (n <= 0 || b <= 0 || b === 1) throw new Error('#NUM!');
    return Math.log(n) / Math.log(b);
  },
  LOG10: (num: any) => {
    const n = toNumber(num);
    if (n <= 0) throw new Error('#NUM!');
    return Math.log10(n);
  },
  PI: () => Math.PI,
  RADIANS: (deg: any) => (toNumber(deg) * Math.PI) / 180,
  DEGREES: (rad: any) => (toNumber(rad) * 180) / Math.PI,
  SIN: (num: any) => Math.sin(toNumber(num)),
  COS: (num: any) => Math.cos(toNumber(num)),
  TAN: (num: any) => Math.tan(toNumber(num)),
  ASIN: (num: any) => Math.asin(toNumber(num)),
  ACOS: (num: any) => Math.acos(toNumber(num)),
  ATAN: (num: any) => Math.atan(toNumber(num)),

  // --- Statistical Functions ---
  LARGE: (array: any, k: any) => {
    const nums = flattenValues([array])
      .map(Number)
      .filter((n) => !isNaN(n))
      .sort((a, b) => b - a);
    const pos = toNumber(k);
    if (pos < 1 || pos > nums.length) throw new Error('#NUM!');
    return nums[pos - 1];
  },
  SMALL: (array: any, k: any) => {
    const nums = flattenValues([array])
      .map(Number)
      .filter((n) => !isNaN(n))
      .sort((a, b) => a - b);
    const pos = toNumber(k);
    if (pos < 1 || pos > nums.length) throw new Error('#NUM!');
    return nums[pos - 1];
  },
  RANK: (number: any, ref: any, order: any = 0) => {
    const target = toNumber(number);
    const nums = flattenValues([ref]).map(Number).filter((n) => !isNaN(n));
    const desc = toNumber(order) === 0;
    nums.sort((a, b) => (desc ? b - a : a - b));
    const idx = nums.indexOf(target);
    if (idx === -1) throw new Error('#N/A');
    return idx + 1;
  },
  MODE: (...args: any[]) => {
    const nums = flattenValues(args).map(Number).filter((n) => !isNaN(n));
    const counts: Record<number, number> = {};
    let maxCount = 0;
    let modeVal = nums[0];
    for (const n of nums) {
      counts[n] = (counts[n] || 0) + 1;
      if (counts[n] > maxCount) {
        maxCount = counts[n];
        modeVal = n;
      }
    }
    if (maxCount <= 1) throw new Error('#N/A');
    return modeVal;
  },
  PERCENTILE: (array: any, k: any) => {
    const nums = flattenValues([array])
      .map(Number)
      .filter((n) => !isNaN(n))
      .sort((a, b) => a - b);
    const p = toNumber(k);
    if (p < 0 || p > 1) throw new Error('#NUM!');
    const idx = (nums.length - 1) * p;
    const lower = Math.floor(idx);
    const upper = Math.ceil(idx);
    const weight = idx - lower;
    return nums[lower] * (1 - weight) + nums[upper] * weight;
  },

  // --- Financial Functions ---
  PMT: (rate: any, nper: any, pv: any, fv: any = 0, type: any = 0) => {
    const r = toNumber(rate);
    const n = toNumber(nper);
    const p = toNumber(pv);
    const f = toNumber(fv);
    const t = toNumber(type);
    if (r === 0) return -(p + f) / n;
    const pvif = Math.pow(1 + r, n);
    return (-r * (p * pvif + f)) / ((pvif - 1) * (1 + r * t));
  },
  PV: (rate: any, nper: any, pmt: any, fv: any = 0, type: any = 0) => {
    const r = toNumber(rate);
    const n = toNumber(nper);
    const m = toNumber(pmt);
    const f = toNumber(fv);
    const t = toNumber(type);
    if (r === 0) return -m * n - f;
    const pvif = Math.pow(1 + r, n);
    return (-m * (1 + r * t) * ((pvif - 1) / r) - f) / pvif;
  },
  FV: (rate: any, nper: any, pmt: any, pv: any = 0, type: any = 0) => {
    const r = toNumber(rate);
    const n = toNumber(nper);
    const m = toNumber(pmt);
    const p = toNumber(pv);
    const t = toNumber(type);
    if (r === 0) return -p - m * n;
    const pvif = Math.pow(1 + r, n);
    return -p * pvif - (m * (1 + r * t) * (pvif - 1)) / r;
  },
  NPV: (rate: any, ...values: any[]) => {
    const r = toNumber(rate);
    const vals = flattenValues(values).map(Number).filter((n) => !isNaN(n));
    let npv = 0;
    for (let i = 0; i < vals.length; i++) {
      npv += vals[i] / Math.pow(1 + r, i + 1);
    }
    return npv;
  },

  // --- Text Functions ---
  PROPER: (text: any) => toString(text).replace(/\b\w/g, (c) => c.toUpperCase()),
  REPLACE: (oldText: any, start: any, numChars: any, newText: any) => {
    const s = toString(oldText);
    const pos = toNumber(start) - 1;
    const len = toNumber(numChars);
    return s.substring(0, pos) + toString(newText) + s.substring(pos + len);
  },
  REPT: (text: any, times: any) => toString(text).repeat(Math.max(0, Math.floor(toNumber(times)))),
  EXACT: (text1: any, text2: any) => toString(text1) === toString(text2),
  TEXTJOIN: (delim: any, ignoreEmpty: any, ...texts: any[]) => {
    const d = toString(delim);
    const ignore = Boolean(ignoreEmpty);
    const vals = flattenValues(texts).map(toString);
    const filtered = ignore ? vals.filter((v) => v !== '') : vals;
    return filtered.join(d);
  },
  CHAR: (code: any) => String.fromCharCode(toNumber(code)),
  CODE: (text: any) => toString(text).charCodeAt(0) || 0,

  // --- Date & Time Functions ---
  EDATE: (startDate: any, months: any) => {
    const d = excelSerialToDate(toNumber(startDate));
    d.setMonth(d.getMonth() + toNumber(months));
    return dateToExcelSerial(d);
  },
  EOMONTH: (startDate: any, months: any) => {
    const d = excelSerialToDate(toNumber(startDate));
    d.setMonth(d.getMonth() + toNumber(months) + 1, 0);
    return dateToExcelSerial(d);
  },
  HOUR: (serialOrTime: any) => {
    const d = typeof serialOrTime === 'number' ? excelSerialToDate(serialOrTime) : new Date(`1970-01-01T${serialOrTime}`);
    return d.getHours();
  },
  MINUTE: (serialOrTime: any) => {
    const d = typeof serialOrTime === 'number' ? excelSerialToDate(serialOrTime) : new Date(`1970-01-01T${serialOrTime}`);
    return d.getMinutes();
  },
  SECOND: (serialOrTime: any) => {
    const d = typeof serialOrTime === 'number' ? excelSerialToDate(serialOrTime) : new Date(`1970-01-01T${serialOrTime}`);
    return d.getSeconds();
  },
  TIME: (h: any, m: any, s: any) => (toNumber(h) * 3600 + toNumber(m) * 60 + toNumber(s)) / 86400,
  DAYS: (endDate: any, startDate: any) => Math.floor(toNumber(endDate) - toNumber(startDate)),
  NETWORKDAYS: (startDate: any, endDate: any) => {
    const start = Math.min(toNumber(startDate), toNumber(endDate));
    const end = Math.max(toNumber(startDate), toNumber(endDate));
    let count = 0;
    for (let cur = start; cur <= end; cur++) {
      const d = excelSerialToDate(cur);
      const day = d.getDay();
      if (day !== 0 && day !== 6) count++;
    }
    return count;
  },

  // --- Lookup & Reference Functions ---
  CHOOSE: (index: any, ...values: any[]) => {
    const idx = toNumber(index);
    if (idx < 1 || idx > values.length) throw new Error('#VALUE!');
    return values[idx - 1];
  },
  ROWS: (range: any) => (Array.isArray(range) ? range.length : 1),
  COLUMNS: (range: any) => (Array.isArray(range) && Array.isArray(range[0]) ? range[0].length : 1),
  TRANSPOSE: (array: any) => {
    if (!Array.isArray(array)) return array;
    if (!Array.isArray(array[0])) return array.map((v) => [v]);
    return array[0].map((_, c) => array.map((row) => row[c]));
  },

  // --- Logical Functions ---
  SWITCH: (expression: any, ...cases: any[]) => {
    for (let i = 0; i < cases.length - 1; i += 2) {
      if (cases[i] === expression) return cases[i + 1];
    }
    if (cases.length % 2 === 1) return cases[cases.length - 1];
    throw new Error('#N/A');
  },
  XOR: (...args: any[]) => {
    const bools = flattenValues(args).map(Boolean);
    const trueCount = bools.filter(Boolean).length;
    return trueCount % 2 === 1;
  },

  // --- Advanced Power Functions ---
  SUMPRODUCT: (...arrays: any[]) => {
    if (arrays.length === 0) return 0;
    const flatArrays = arrays.map((arr) => (Array.isArray(arr) ? arr.flat(Infinity) : [arr]));
    const len = flatArrays[0].length;
    for (let i = 1; i < flatArrays.length; i++) {
      if (flatArrays[i].length !== len) throw new Error('#VALUE!');
    }
    let total = 0;
    for (let i = 0; i < len; i++) {
      let prod = 1;
      for (let j = 0; j < flatArrays.length; j++) {
        prod *= toNumber(flatArrays[j][i]);
      }
      total += prod;
    }
    return total;
  },

  COUNTBLANK: (...args: any[]) => {
    const vals = flattenValues(args);
    return vals.filter((v) => v === null || v === undefined || v === '').length;
  },

  SUBTOTAL: (fnNum: any, ...args: any[]) => {
    const fCode = toNumber(fnNum);
    const vals = flattenValues(args);
    const nums = vals.map(toNumber).filter((n) => !isNaN(n));
    switch (fCode) {
      case 1:
      case 101:
        return nums.reduce((a, b) => a + b, 0) / (nums.length || 1);
      case 2:
      case 102:
        return nums.length;
      case 3:
      case 103:
        return vals.filter((v) => v !== null && v !== undefined && v !== '').length;
      case 4:
      case 104:
        return Math.max(...nums);
      case 5:
      case 105:
        return Math.min(...nums);
      case 6:
      case 106:
        return nums.reduce((a, b) => a * b, 1);
      case 9:
      case 109:
        return nums.reduce((a, b) => a + b, 0);
      default:
        return nums.reduce((a, b) => a + b, 0);
    }
  },

  CLEAN: (text: any) => String(text ?? '').replace(/[\x00-\x1F\x7F]/g, ''),

  ROMAN: (num: any) => {
    const n = Math.floor(toNumber(num));
    if (n <= 0 || n >= 4000) throw new Error('#VALUE!');
    const romanNumerals = [
      { val: 1000, sym: 'M' },
      { val: 900, sym: 'CM' },
      { val: 500, sym: 'D' },
      { val: 400, sym: 'CD' },
      { val: 100, sym: 'C' },
      { val: 90, sym: 'XC' },
      { val: 50, sym: 'L' },
      { val: 40, sym: 'XL' },
      { val: 10, sym: 'X' },
      { val: 9, sym: 'IX' },
      { val: 5, sym: 'V' },
      { val: 4, sym: 'IV' },
      { val: 1, sym: 'I' },
    ];
    let res = '';
    let rem = n;
    for (const item of romanNumerals) {
      while (rem >= item.val) {
        res += item.sym;
        rem -= item.val;
      }
    }
    return res;
  },

  ARABIC: (text: any) => {
    const roman = String(text ?? '').toUpperCase().trim();
    if (!roman) return 0;
    const map: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
    let total = 0;
    for (let i = 0; i < roman.length; i++) {
      const current = map[roman[i]] || 0;
      const next = map[roman[i + 1]] || 0;
      if (current < next) {
        total -= current;
      } else {
        total += current;
      }
    }
    return total;
  },

  SEQUENCE: (rows: any, cols: any = 1, start: any = 1, step: any = 1) => {
    const r = Math.max(1, Math.floor(toNumber(rows)));
    const c = Math.max(1, Math.floor(toNumber(cols)));
    const s = toNumber(start);
    const st = toNumber(step);
    const grid: number[][] = [];
    let cur = s;
    for (let i = 0; i < r; i++) {
      const rowArr: number[] = [];
      for (let j = 0; j < c; j++) {
        rowArr.push(cur);
        cur += st;
      }
      grid.push(rowArr);
    }
    return r === 1 ? grid[0] : grid;
  },

  UNIQUE: (array: any) => {
    const flat = flattenValues([array]);
    return [...new Set(flat)];
  },

  HYPERLINK: (linkLocation: any, friendlyName?: any) => {
    return friendlyName !== undefined ? friendlyName : linkLocation;
  },
};
