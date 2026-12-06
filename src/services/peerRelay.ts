// SafeHer Offline Zero-Network Peer SOS Beacon & Compact Emergency Packet
export interface OfflineSosPacket {
  v: 1;
  app: 'SafeHer';
  sender: string;
  lat: number | null;
  lng: number | null;
  phone: string;
  ts: number;
  msg: string;
}

export function buildOfflineSosPacket(params: {
  senderName: string;
  latitude: number | null;
  longitude: number | null;
  primaryPhone: string;
  message: string;
}): OfflineSosPacket {
  return {
    v: 1,
    app: 'SafeHer',
    sender: params.senderName || 'SafeHer User',
    lat: params.latitude,
    lng: params.longitude,
    phone: params.primaryPhone || '112',
    ts: Date.now(),
    msg: params.message.slice(0, 140),
  };
}

export function encodeOfflineSosToken(packet: OfflineSosPacket): string {
  return `SAFEHER-SOS|${packet.sender}|${packet.lat?.toFixed(5) ?? 'NA'},${packet.lng?.toFixed(5) ?? 'NA'}|${packet.phone}|${packet.msg}`;
}

export async function broadcastPeerSos(packet: OfflineSosPacket): Promise<{
  broadcastSent: boolean;
  bluetoothPrompted: boolean;
  token: string;
}> {
  const token = encodeOfflineSosToken(packet);
  let broadcastSent = false;
  let bluetoothPrompted = false;

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const channel = new BroadcastChannel('safeher-peer-sos');
      channel.postMessage({ packet, token });
      channel.close();
      broadcastSent = true;
    } catch {
      // Ignore
    }
  }

  // Optional Web Bluetooth nearby helper scan when triggered explicitly by user gesture
  if (typeof navigator !== 'undefined' && 'bluetooth' in navigator) {
    try {
      const bt = (navigator as Navigator & {
        bluetooth?: { requestDevice: (opts: { acceptAllDevices: boolean }) => Promise<unknown> };
      }).bluetooth;
      if (bt) {
        await bt.requestDevice({ acceptAllDevices: true });
        bluetoothPrompted = true;
      }
    } catch {
      // User cancelled or unsupported
    }
  }

  return { broadcastSent, bluetoothPrompted, token };
}
