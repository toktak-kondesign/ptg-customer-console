const THAI_CONSONANTS = "ก-ฮ";
const THAI_DIGIT_ZERO = "๐".charCodeAt(0);

// รูปแบบป้ายทะเบียนรถไทย (ตัดช่องว่างออกก่อนตรวจ) — บังคับตัวย่อจังหวัด 2-3 ตัวอักษรท้ายป้าย:
//  - เลขนำหน้า 2-3 หลัก + เลข 4 หลัก (มีขีดหรือไม่ก็ได้) + จังหวัด  เช่น 83-1193 นศ, 700-4508 กทม
//  - [เลข 1-2 หลัก] + พยัญชนะ 1-2 ตัว + เลข 1-4 หลัก + จังหวัด  เช่น 1ขค 1228 กท
const PLATE_PATTERNS = [
  new RegExp(`^\\d{2,3}-?\\d{4}[${THAI_CONSONANTS}]{2,3}$`),
  new RegExp(
    `^\\d{0,2}[${THAI_CONSONANTS}]{1,2}\\d{1,4}[${THAI_CONSONANTS}]{2,3}$`,
  ),
];

export const normalizePlate = (raw: string) =>
  raw
    .replace(/[\s\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g, "")
    .replace(/[‐-―−]/g, "-")
    .replace(/[๐-๙]/g, (digit) =>
      String(digit.charCodeAt(0) - THAI_DIGIT_ZERO),
    );

export const isValidThaiPlate = (raw: string) => {
  const plate = normalizePlate(raw);
  return PLATE_PATTERNS.some((pattern) => pattern.test(plate));
};
