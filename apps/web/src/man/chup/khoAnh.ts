export type AnhCho = { hoaDonId: number | null; trang: { nd: Blob; tepId: number | null }[] };

/** Ảnh chưa gửi được cất trong trình duyệt của điện thoại, đóng trang rồi mở lại vẫn còn. */
const mo = () =>
  new Promise<IDBDatabase>((xong, loi) => {
    const r = indexedDB.open('garapro-chup', 1);
    r.addEventListener('upgradeneeded', () => void r.result.createObjectStore('cho'));
    r.addEventListener('success', () => xong(r.result));
    r.addEventListener('error', () => loi(r.error));
  });
async function lam<T>(kieu: IDBTransactionMode, viec: (k: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  // Trình duyệt ở chế độ riêng tư có thể không cho cất. Khi đó ảnh vẫn nằm trong trang đang mở.
  try {
    const db = await mo();
    return await new Promise<T>((xong, loi) => {
      const r = viec(db.transaction('cho', kieu).objectStore('cho'));
      r.addEventListener('success', () => xong(r.result));
      r.addEventListener('error', () => loi(r.error));
    });
  } catch {
    return undefined;
  }
}
export const catAnh = (a: AnhCho) => lam('readwrite', (k) => k.put(a, 'dang-gui'));
export const layAnh = () => lam<AnhCho | undefined>('readonly', (k) => k.get('dang-gui'));
export const xoaAnh = () => lam('readwrite', (k) => k.delete('dang-gui'));

/** Ảnh gốc của điện thoại 5 đến 12 MB. Thu về cạnh dài 2.576 điểm, đủ nét để đọc số mà gửi nhanh. Ảnh HEIC của iPhone cũng thành JPG. */
export async function thuNho(f: File): Promise<Blob> {
  try {
    const anh = await createImageBitmap(f, { imageOrientation: 'from-image' });
    const ti = Math.min(1, 2576 / Math.max(anh.width, anh.height));
    const o = document.createElement('canvas');
    o.width = Math.round(anh.width * ti);
    o.height = Math.round(anh.height * ti);
    o.getContext('2d')?.drawImage(anh, 0, 0, o.width, o.height);
    return (await new Promise<Blob | null>((x) => o.toBlob(x, 'image/jpeg', 0.88))) ?? f;
  } catch {
    return f;
  }
}
