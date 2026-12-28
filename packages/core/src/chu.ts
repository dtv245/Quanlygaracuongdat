/** "Đèn sương mù" → "den suong mu", để tìm không cần gõ dấu. */
export function boDau(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
}

/** Mọi chữ trong ô tìm đều có mặt, không phân biệt dấu, gạch và chấm. */
export function khopTim(noiDung: string, tim: string): boolean {
  const nd = boDau(noiDung);
  const lien = nd.replace(/[.\s-]/g, '');
  return boDau(tim).split(/\s+/).filter(Boolean).every((t) => nd.includes(t) || lien.includes(t.replace(/[.\s-]/g, '')));
}
