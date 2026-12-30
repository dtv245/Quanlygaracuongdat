/** Chép chữ vào bộ nhớ tạm. Máy khác mở bằng địa chỉ http nên không có navigator.clipboard, phải dùng cách cũ. */
export async function chepChu(s: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(s);
    return true;
  } catch {
    const o = document.createElement('textarea');
    o.value = s;
    o.style.position = 'fixed';
    // Ngăn kéo và popup giữ con trỏ ở trong nó, nên ô tạm phải nằm cùng chỗ với nút vừa bấm.
    (document.activeElement?.parentElement ?? document.body).append(o);
    o.select();
    const duoc = document.execCommand('copy');
    o.remove();
    return duoc;
  }
}
