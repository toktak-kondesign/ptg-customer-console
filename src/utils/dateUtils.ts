export const formatDateThai = (date: Date | string): string => {
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: false, // ใช้รูปแบบ 24 ชั่วโมง
  };

  const formatter = new Intl.DateTimeFormat('th-TH', options);

  if (typeof date === 'string') {
    return formatter.format(new Date(date));
  }
  return formatter.format(date);
};
