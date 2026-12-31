import { dinhDangLucDu, dinhDangNgayNgan, gioCua, ngayCua, type NguonSaoLuu, QtKhoiPhuc } from '@garapro/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Flex, Modal, Select, Spin, Typography } from 'antd';
import { useRef, useState } from 'react';
import { guiTho, lay, LoiApi } from '../chung/api.ts';
import { O, useBieuMau } from '../chung/bieuMau.tsx';
import { Cau, Dong, KhoiKq, MAU } from '../chung/hienThi.tsx';
import { HopForm } from '../chung/hopForm.tsx';

const { Text } = Typography;
export type NoiLuu = { noi: 'noi1' | 'noi2'; duong: string; luc: number | null; ten: string | null; loi: string | null };
export type TrangThaiSaoLuu = { noi: NoiLuu[]; macDinh: string; caiDat: { noi1: string | null; noi2: string | null }; coTheSaoLuu: boolean; ganNhat: number | null };
export const useSaoLuu = () => useQuery({ queryKey: ['sao-luu'], queryFn: () => lay<TrangThaiSaoLuu>('/sao-luu') });
export const TEN_NOI = { noi1: 'Nơi lưu thứ nhất', noi2: 'Nơi lưu thứ hai' } as const;

export function CacNoi({ ds }: { ds: NoiLuu[] }) {
  return (
    <Flex vertical gap={12}>
      {ds.map((n) => (
        <div key={n.noi}>
          <Text strong>{TEN_NOI[n.noi]}</Text> <Text type="secondary">{n.duong}</Text>
          {n.loi ? <Cau>{`${n.loi}. ${n.luc ? `Bản gần nhất ở đây là ${dinhDangNgayNgan(ngayCua(n.luc))}.` : 'Chưa có bản nào ở đây.'}`}</Cau> : n.luc ? <Cau k="tot">{`Bản gần nhất ${dinhDangLucDu(n.luc)}`}</Cau> : <Cau k="canhBao">Chưa có bản nào. Phần mềm tự sao lưu lúc 18:00 mỗi ngày.</Cau>}
        </div>
      ))}
    </Flex>
  );
}

/** Nút Sao lưu ở cuối menu: ghi ngay ra hai nơi, hoặc tải một file về để cất. */
export function HopSaoLuu({ dong }: { dong: () => void }) {
  const { data } = useSaoLuu();
  const kho = useQueryClient();
  const { notification, message } = App.useApp();
  const [dang, datDang] = useState(false);
  const lam = async () => {
    datDang(true);
    try {
      const { kq } = await guiTho<{ kq: { ten: string | null; loi: string | null; duong: string }[] }>('/sao-luu/ngay', {});
      const hong = kq.filter((k) => k.loi);
      if (hong.length < kq.length) notification.success({ title: 'Đã sao lưu', description: kq.filter((k) => k.ten).map((k) => `${k.ten} ở ${k.duong}`).join('. ') });
      if (hong.length) notification.error({ duration: 0, title: 'Có nơi chưa sao lưu được', description: hong.map((k) => `${k.duong}: ${k.loi}`).join('. ') });
    } catch (e) {
      void message.error((e as Error).message);
    } finally {
      datDang(false);
      void kho.invalidateQueries();
    }
  };
  return (
    <Modal open width={560} title="Sao lưu dữ liệu" onCancel={dong}
      footer={<Flex gap={8} justify="flex-end" wrap><Button onClick={dong}>Đóng</Button><Button href="/api/sao-luu/tai-ve" disabled={!data?.coTheSaoLuu}>Tải bản sao lưu</Button><Button type="primary" loading={dang} disabled={!data?.coTheSaoLuu} onClick={() => void lam()}>Sao lưu ngay</Button></Flex>}>
      <Flex vertical gap={16}>
        {data && <CacNoi ds={data.noi} />}
        <Cau k="canhBao">Bản sao lưu mới không cần mật khẩu để khôi phục. Ai có file có thể đọc dữ liệu gara; hãy cất file và USB ở nơi an toàn.</Cau>
        <Text type="secondary">Tải bản sao lưu về rồi chép vào USB hoặc máy khác để cất.</Text>
      </Flex>
    </Modal>
  );
}

/** Kế toán bấm Khôi phục thì nói rõ vì sao không được và đi tiếp thế nào. */
export function HopChiChuGara({ dong }: { dong: () => void }) {
  const kho = useQueryClient();
  return (
    <Modal open width={480} title="Chỉ chủ gara khôi phục được dữ liệu" onCancel={dong} footer={<><Button onClick={dong}>Đóng</Button><Button type="primary" onClick={() => void guiTho('/dang-xuat', {}).then(() => kho.resetQueries())}>Đổi tài khoản</Button></>}>
      Bạn đang dùng tài khoản kế toán. Đăng nhập tài khoản chủ gara để khôi phục từ bản sao lưu.
    </Modal>
  );
}

type Ban = { noi: 'noi1' | 'noi2'; ten: string; luc: number; co: number; truocKhoiPhuc: boolean };
type XemBan = { luc: number; phienBan: string; phan: Record<string, number>; soTep: number; canMatKhau: boolean; seMat: { donBan: number; phieuMua: number; phieuThuChi: number } };
const nhanBan = (b: Ban) => `${dinhDangLucDu(b.luc)}, ${b.noi === 'noi1' ? 'nơi thứ nhất' : 'nơi thứ hai'}${b.truocKhoiPhuc ? ', trước lần khôi phục' : ''}`;

/** Thay toàn bộ dữ liệu bằng một bản sao lưu. Trước khi thay, máy chủ tự lưu một bản hiện tại. */
export function HopKhoiPhuc({ dong, mayMoi }: { dong: () => void; /** Máy chưa có tài khoản nào thì không có gì để mất. */ mayMoi?: boolean }) {
  const { data: ds, error } = useQuery({ queryKey: ['khoi-phuc', 'ds'], queryFn: () => lay<Ban[]>('/khoi-phuc/ds') });
  const [ban, datBan] = useState<XemBan | null>(null);
  const [tenTep, datTenTep] = useState<string | null>(null);
  const [dangDoc, datDangDoc] = useState(false);
  const [loiTep, datLoiTep] = useState<string | null>(null);
  const [xong, datXong] = useState<{ thieuTep: number; san: boolean } | null>(null);
  const oTep = useRef<HTMLInputElement>(null);
  const f = useBieuMau<typeof QtKhoiPhuc, { thieuTep: number }>({
    schema: QtKhoiPhuc,
    dau: { nguon: null as never, matKhau: '', xacNhan: '' },
    khiGui: (dl) => guiTho('/khoi-phuc/lam', dl),
    kiemThem: () => ({ nguon: loiTep ?? undefined }),
    xong: (kq) => {
      datXong({ thieuTep: kq.thieuTep, san: false });
      // Máy chủ bật lại mất vài giây. Hỏi đến khi trả lời được thì mới cho đăng nhập.
      const hoi = () => setTimeout(() => void lay('/he-thong').then(() => datXong({ thieuTep: kq.thieuTep, san: true })).catch(hoi), 1200);
      hoi();
    },
  });
  const xem = async (nguon: NguonSaoLuu) => {
    datBan(null);
    datLoiTep(null);
    f.dat({ nguon });
    datDangDoc(true);
    try {
      datBan(await guiTho<XemBan>('/khoi-phuc/xem', { nguon }));
    } catch (e) {
      datLoiTep(e instanceof LoiApi ? (e.nd.loi?.nguon ?? e.message) : 'Chưa đọc được file');
      f.cham('nguon');
    } finally {
      datDangDoc(false);
    }
  };
  const taiLen = async (tep: File) => {
    datTenTep(tep.name);
    datBan(null);
    datLoiTep(null);
    f.cham('nguon');
    if (!/\.json$/i.test(tep.name)) return datLoiTep('Không phải file sao lưu. Chọn file có đuôi .json');
    datDangDoc(true);
    try {
      const r = await fetch('/api/khoi-phuc/tai-len', { method: 'POST', headers: { 'Content-Type': 'application/x-garapro-sao-luu' }, body: tep });
      const nd = await r.json();
      if (!r.ok) throw new LoiApi(r.status, nd);
      await xem({ ma: nd.ma });
    } catch (e) {
      datLoiTep(e instanceof LoiApi ? (e.nd.loi?.nguon ?? e.message) : 'Chưa tải được file lên');
    } finally {
      datDangDoc(false);
    }
  };
  if (xong) {
    return (
      <Modal open closable={false} width={480} title={xong.san ? 'Đã khôi phục dữ liệu' : 'Đang khôi phục'} footer={xong.san && <Button type="primary" onClick={() => window.location.assign('/')}>Đăng nhập lại</Button>}>
        <Flex vertical gap={12}>
          {xong.san ? <span>Dữ liệu đã về lúc {ban && dinhDangLucDu(ban.luc)}. Mọi máy phải đăng nhập lại, dùng mật khẩu của lúc sao lưu.</span> : <Flex gap={12} align="center"><Spin /><span>Phần mềm đang thay dữ liệu và bật lại. Đừng tắt máy.</span></Flex>}
          {xong.thieuTep > 0 && <Cau k="canhBao">{`Thiếu ${xong.thieuTep} ảnh vì bản sao lưu này không kèm ảnh. Cắm USB có thư mục tep rồi khôi phục lại để có đủ ảnh.`}</Cau>}
        </Flex>
      </Modal>
    );
  }
  const chonDs = f.gt.nguon && 'ten' in f.gt.nguon ? `${f.gt.nguon.noi}/${f.gt.nguon.ten}` : undefined;
  const mat = ban ? [[ban.seMat.donBan, 'đơn bán'], [ban.seMat.phieuMua, 'phiếu mua'], [ban.seMat.phieuThuChi, 'phiếu thu chi']].filter(([n]) => Number(n) > 0).map((x) => x.join(' ')).join(', ') : '';
  return (
    <HopForm f={f} ten="Sao lưu và khôi phục" nut="Khôi phục dữ liệu" lam="khôi phục" nguyHiem dong={dong} khoaNut={dangDoc}>
      <O f={f} o="nguon" nhan="File sao lưu" batBuoc tot={ban && !loiTep && `Đọc được, đủ ${Object.keys(ban.phan).length} phần dữ liệu`}
        con={(p) => (
          <Flex gap={8} wrap>
            <Select id={p.id} style={{ flex: '1 1 260px' }} loading={dangDoc || (!ds && !error)} status={p.status} placeholder={tenTep ?? (ds?.length ? 'Chọn bản đã lưu trên máy này' : 'Máy này chưa có bản nào')} value={chonDs} options={(ds ?? []).map((b) => ({ value: `${b.noi}/${b.ten}`, label: nhanBan(b) }))}
              onChange={(v: string) => { const [noi, ten] = v.split('/') as ['noi1' | 'noi2', string]; datTenTep(null); void xem({ noi, ten }); }} />
            <Button onClick={() => oTep.current?.click()}>Chọn file khác</Button>
            <input ref={oTep} type="file" hidden accept=".json,application/json" aria-label="Chọn file sao lưu" onChange={(e) => { const t = e.target.files?.[0]; e.target.value = ''; if (t) void taiLen(t); }} />
          </Flex>
        )} />
      <Dong a="Dữ liệu trong file đến" b={ban ? dinhDangLucDu(ban.luc) : 'Chưa rõ'} />
      {ban?.canMatKhau && <O f={f} o="matKhau" nhan="Mật khẩu lúc sao lưu" batBuoc kieu="matKhau" tuDien="off" goiY="Bản sao lưu cũ cần mật khẩu chủ gara lúc tạo bản" />}
      {ban && !ban.canMatKhau && <Text type="secondary">Bản này khôi phục không cần mật khẩu.</Text>}
      <O f={f} o="xacNhan" nhan="Gõ KHOI PHUC để xác nhận" batBuoc />
      {ban && !mayMoi && (
        <KhoiKq sai>
          <Dong a={`Dữ liệu nhập sau ${gioCua(ban.luc)} ngày ${dinhDangNgayNgan(ngayCua(ban.luc))}`} b="Sẽ mất" mau={MAU.do} dam />
          {mat && <span>Gồm {mat}.</span>}
          <Dong a="Trước khi khôi phục" b="Tự lưu một bản hiện tại" />
        </KhoiKq>
      )}
    </HopForm>
  );
}
