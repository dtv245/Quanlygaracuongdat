import { CAU_DOI_NGAY, CAU_SO_DU, QtDatMatKhauSoDu } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { Alert, App, Button, Input, Typography } from 'antd';
import { useState } from 'react';
import { lay } from './api.ts';
import { type BieuMau, O, useBieuMau } from './bieuMau.tsx';
import { Luoi } from './hienThi.tsx';
import { HopForm } from './hopForm.tsx';
import { usePhien } from './phien.tsx';

export type MatKhauSoDu = { daDat: boolean; luc: number | null };
export const useMatKhauSoDu = () => useQuery({ queryKey: ['quy', 'mat-khau-so-du'], queryFn: () => lay<MatKhauSoDu>('/quy/mat-khau-so-du') });

/** Ô nhập mật khẩu đúng 6 chữ số, tự lọc ký tự không phải số. */
export const OPin6 = ({ id, value, onChange, onBlur, status, placeholder = 'Nhập 6 chữ số', disabled }: { id: string; value?: string; onChange: (v: string) => void; onBlur?: () => void; status?: 'error' | 'warning' | ''; placeholder?: string; disabled?: boolean }) => (
  <Input.Password
    id={id}
    value={value ?? ''}
    inputMode="numeric"
    maxLength={6}
    autoComplete="off"
    placeholder={placeholder}
    status={status ?? ''}
    disabled={disabled}
    onBlur={onBlur}
    onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
  />
);

/** Chủ gara đặt hoặc đổi mật khẩu 6 số dùng khi sửa số dư quỹ, đổi giờ xe vào, đổi ngày thu tiền và nhập thẳng vào kho. */
export function HopMatKhauSoDu({ daDat, dong, xong }: { daDat: boolean; dong: () => void; xong?: () => void }) {
  const { notification } = App.useApp();
  const [quen, datQuen] = useState(false);
  const f = useBieuMau({
    schema: QtDatMatKhauSoDu,
    dau: { matKhauCu: '', matKhauDangNhap: '', matKhauMoi: '', nhapLai: '' },
    duong: '/cai-dat/mat-khau-so-du',
    doi: (gt) => ({ ...gt, matKhauCu: daDat && !quen ? gt.matKhauCu : null, matKhauDangNhap: daDat && quen ? gt.matKhauDangNhap : null }),
    kiemThem: (gt) => ({
      matKhauCu: daDat && !quen && !gt.matKhauCu && 'Nhập mật khẩu 6 số cũ',
      matKhauDangNhap: daDat && quen && !gt.matKhauDangNhap && 'Nhập mật khẩu đăng nhập chủ gara',
    }),
    xong: () => {
      notification.success({ title: daDat ? 'Đã đổi mật khẩu 6 số' : 'Đã đặt mật khẩu 6 số' });
      (xong ?? dong)();
    },
  });
  return (
    <HopForm f={f} ten={daDat ? 'Đổi mật khẩu 6 số' : 'Đặt mật khẩu 6 số'} nut="Lưu mật khẩu 6 số" dong={dong} rong={520}>
      <Typography.Text type="secondary">Mật khẩu gồm đúng 6 chữ số, dùng khi sửa số dư quỹ tiền, đổi giờ xe vào, đổi ngày thu tiền và nhập thẳng vào kho.</Typography.Text>
      <Luoi>
        {daDat && !quen && (
          <O f={f} o="matKhauCu" nhan="Mật khẩu 6 số cũ" batBuoc rong={2}
            phai={<Button type="link" style={{ padding: 0, height: 20 }} onClick={() => { datQuen(true); f.dat({ matKhauCu: '' }); }}>Quên mật khẩu 6 số?</Button>}
            con={(p) => <OPin6 id={p.id} value={p.value} onChange={p.onChange} onBlur={p.onBlur} status={p.status} />} />
        )}
        {daDat && quen && (
          <O f={f} o="matKhauDangNhap" nhan="Mật khẩu đăng nhập chủ gara" batBuoc rong={2} kieu="matKhau" tuDien="current-password"
            phai={<Button type="link" style={{ padding: 0, height: 20 }} onClick={() => { datQuen(false); f.dat({ matKhauDangNhap: '' }); }}>Nhập mật khẩu 6 số cũ</Button>} />
        )}
        <O f={f} o="matKhauMoi" nhan="Mật khẩu 6 số mới" batBuoc con={(p) => <OPin6 id={p.id} value={p.value} onChange={p.onChange} onBlur={p.onBlur} status={p.status} />} />
        <O f={f} o="nhapLai" nhan="Nhập lại mật khẩu 6 số" batBuoc con={(p) => <OPin6 id={p.id} value={p.value} onChange={p.onChange} onBlur={p.onBlur} status={p.status} />} />
      </Luoi>
    </HopForm>
  );
}

/** Đã đổi ngày giờ mà chưa gõ đủ 6 số thì báo ngay, không chờ máy chủ. */
export const loiPin = (gt: { matKhau?: string | null | undefined }, doi: boolean) => doi && !/^\d{6}$/.test(gt.matKhau ?? '') && CAU_SO_DU.dinhDang;

/** Ô mật khẩu 6 số của form đổi ngày giờ hoặc nhập thẳng vào kho. Chưa đặt mật khẩu thì chủ gara đặt ngay tại đây. */
export function OMatKhauDoiNgay({ f, hien = true, lam = 'đổi ngày giờ', goiY = CAU_DOI_NGAY.nhapMatKhau }: { f: BieuMau; hien?: boolean; /** Việc cần mật khẩu, viết giữa câu. */ lam?: string; goiY?: string }) {
  const { laChu } = usePhien();
  const { data: mk } = useMatKhauSoDu();
  const [dat, datDat] = useState(false);
  if (!hien) return null;
  const chuaDat = mk !== undefined && !mk.daDat;
  return (
    <>
      <O f={f} o="matKhau" nhan="Mật khẩu 6 số" batBuoc khoa={chuaDat} goiY={goiY}
        con={(p) => <OPin6 id={p.id} value={p.value} onChange={p.onChange} onBlur={p.onBlur} status={p.status} disabled={chuaDat} />} />
      {chuaDat && (
        <Alert style={{ gridColumn: '1 / -1' }} type="warning" showIcon title="Chưa đặt mật khẩu 6 số"
          description={laChu ? `Đặt mật khẩu 6 số trước rồi mới ${lam} được.` : `Chủ gara cần đặt mật khẩu 6 số ở mục Cài đặt trước khi ${lam}.`}
          action={laChu && <Button size="small" type="primary" onClick={() => datDat(true)}>Đặt mật khẩu 6 số</Button>} />
      )}
      {dat && <HopMatKhauSoDu daDat={false} dong={() => datDat(false)} />}
    </>
  );
}
