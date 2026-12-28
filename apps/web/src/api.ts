export class LoiApi extends Error {
  readonly ma: number;
  constructor(ma: number, thongBao: string) {
    super(thongBao);
    this.ma = ma;
  }
}

export async function lay<T>(duong: string): Promise<T> {
  const tra = await fetch(`/api${duong}`, { headers: { Accept: 'application/json' } });
  const nd = (await tra.json().catch(() => ({}))) as { thongBao?: string };
  if (!tra.ok) throw new LoiApi(tra.status, nd.thongBao ?? 'Máy chủ không trả lời');
  return nd as T;
}
