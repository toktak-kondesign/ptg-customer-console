/**
 * Format number with thousand separator and decimal places
 * 
 * @param num - Number to format
 * @param decimals - Number of decimal places (default: 0)
 * @param round - Whether to round or truncate decimals (default: false = truncate)
 * @returns Formatted number string with comma separator
 * 
 * @example
 * formatNumThousand(1234.567)           // "1,234" (truncate decimals)
 * formatNumThousand(1234.567, 2)        // "1,234.56" (truncate at 2 decimals)
 * formatNumThousand(1234.567, 2, true)  // "1,234.57" (round at 2 decimals)
 * formatNumThousand(1234.999)           // "1,234" (truncate decimals)
 * formatNumThousand(1234.999, 0, true)  // "1,235" (round to integer)
 */
export function formatNumThousand(
  num: number,
  decimals: number = 0,
  round: boolean = false
): string {
  let processedNum = num;

  // ถ้าไม่ต้องการปัดเศษ (default) ให้ตัดทศนิยมออกก่อน
  if (!round && decimals >= 0) {
    const multiplier = Math.pow(10, decimals);
    processedNum = Math.floor(num * multiplier) / multiplier;
  }

  // Format with thousand separator and decimal places
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(processedNum);
}

export function removeComma(numStr: string | number): number {
  if (numStr === null || numStr === undefined) return 0;

  // แปลงเป็น string ก่อน
  const cleaned = String(numStr).replace(/,/g, '');
  const parsed = parseFloat(cleaned);

  return isNaN(parsed) ? 0 : parsed;
}

/**
 * Validate whether an input string represents a non-negative decimal number
 * with at most `maxDecimals` digits after the decimal point.
 */
export function isValidDecimalInput(value: string, maxDecimals: number): boolean {
  if (value === '') return true;
  const regex = new RegExp(`^\\d*(?:\\.\\d{0,${maxDecimals}})?$`);
  return regex.test(value);
}

/**
 * Normalize a decimal input string on blur (e.g. ".5" -> "0.5", "10." -> "10", "." -> "").
 */
export function normalizeDecimalOnBlur(value: string): string {
  if (!value || value === '.') return '';
  let normalized = value;
  if (normalized.startsWith('.')) {
    normalized = `0${normalized}`;
  }
  if (normalized.endsWith('.')) {
    normalized = normalized.slice(0, -1);
  }
  return normalized;
}


