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

const chuCuaTen = (s: string) => new Set(boDau(s).split(/[^a-z0-9]+/).filter(Boolean));
/** Hai tên gần giống: gần như cùng các chữ, hoặc tên này nằm trọn trong tên kia. */
export function ganGiong(a: string, b: string): boolean {
  const [x, y] = [chuCuaTen(a), chuCuaTen(b)];
  const chung = [...x].filter((c) => y.has(c)).length;
  if (chung < 2) return x.size === y.size && chung === x.size;
  return chung === Math.min(x.size, y.size) || chung / (x.size + y.size - chung) >= 0.8;
}
