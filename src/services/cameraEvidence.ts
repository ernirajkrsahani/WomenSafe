// SafeHer Stealth Camera Evidence Snapshot (Zero-Flash JPEG Capture)
import { nativeBridge } from './nativeBridge';

export const cameraEvidenceService = {
  isSupported(): boolean {
    return (
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof document !== 'undefined'
    );
  },

  async captureStealthSnapshot(): Promise<string | null> {
    if (!this.isSupported()) return null;

    let stream: MediaStream | null = null;
    try {
      await nativeBridge.ensureMediaPermissions();
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });

      const video = document.createElement('video');
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;

      await new Promise<void>((resolve, reject) => {
        const timer = window.setTimeout(() => resolve(), 1500);
        video.onloadedmetadata = () => {
          window.clearTimeout(timer);
          void video.play().then(resolve).catch(reject);
        };
      });

      const width = Math.min(480, video.videoWidth || 480);
      const height = Math.round(
        ((video.videoHeight || 360) / (video.videoWidth || 480)) * width
      );

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      ctx.drawImage(video, 0, 0, width, height);
      return canvas.toDataURL('image/jpeg', 0.65);
    } catch {
      return null;
    } finally {
      stream?.getTracks().forEach((track) => track.stop());
    }
  },
};
