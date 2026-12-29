import { crc32 } from 'node:zlib';

/** File ZIP không nén. Ảnh và PDF vốn đã nén sẵn, nén thêm không nhỏ đi mà lại chậm. */
export function taoZip(cac: readonly { ten: string; nd: Buffer; luc: Date }[]): Buffer {
  const [than, mucLuc]: [Buffer[], Buffer[]] = [[], []];
  let viTri = 0;
  for (const { ten, nd, luc } of cac) {
    const t = Buffer.from(ten, 'utf8');
    const gio = (luc.getHours() << 11) | (luc.getMinutes() << 5) | (luc.getSeconds() >> 1);
    const ngay = ((luc.getFullYear() - 1980) << 9) | ((luc.getMonth() + 1) << 5) | luc.getDate();
    // Phần chung của đầu file và mục lục: phiên bản, tên viết bằng UTF-8, không nén, giờ, ngày, mã kiểm, cỡ, độ dài tên.
    const chung = Buffer.alloc(26);
    [[20, 0], [0x0800, 2], [0, 4], [gio, 6], [ngay, 8]].forEach(([v, o]) => chung.writeUInt16LE(v as number, o as number));
    [[crc32(nd), 10], [nd.length, 14], [nd.length, 18]].forEach(([v, o]) => chung.writeUInt32LE(v as number, o as number));
    chung.writeUInt16LE(t.length, 22);
    than.push(Buffer.from('PK\x03\x04', 'latin1'), chung, t, nd);
    const cuoi = Buffer.alloc(14);
    cuoi.writeUInt32LE(viTri, 10);
    mucLuc.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), chung, cuoi, t);
    viTri += 30 + t.length + nd.length;
  }
  const ml = Buffer.concat(mucLuc);
  const ket = Buffer.alloc(22);
  ket.write('PK\x05\x06', 0, 'latin1');
  ket.writeUInt16LE(cac.length, 8);
  ket.writeUInt16LE(cac.length, 10);
  ket.writeUInt32LE(ml.length, 12);
  ket.writeUInt32LE(viTri, 16);
  return Buffer.concat([...than, ml, ket]);
}
