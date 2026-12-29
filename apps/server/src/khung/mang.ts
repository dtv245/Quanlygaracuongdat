import { networkInterfaces } from 'node:os';

const ipGon = (ip: string) => ip.replace('::ffff:', '');
/** Chỉ các dải địa chỉ của mạng trong nhà. */
export const trongMang = (ip: string) => /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|::1$|f[cd]|fe80:)/i.test(ipGon(ip));

/** Địa chỉ của máy chính trong mạng gara. Bỏ các card mạng ảo, vì điện thoại không vào được. */
export function diaChiMang(): string[] {
  return Object.entries(networkInterfaces())
    .filter(([ten]) => !/virtual|vmware|vbox|docker|vethernet|wsl|tailscale|zerotier|^br-|^veth|^tun|^tap/i.test(ten))
    .flatMap(([ten, cac]) => (cac ?? []).filter((x) => x.family === 'IPv4' && !x.internal && trongMang(x.address) && !x.address.startsWith('169.254.')).map((x) => ({ ten, ip: x.address })))
    .toSorted((a, b) => Number(/wi-?fi|wlan|wlp|ethernet|^en|^eth/i.test(b.ten)) - Number(/wi-?fi|wlan|wlp|ethernet|^en|^eth/i.test(a.ten)))
    .map((x) => x.ip);
}
