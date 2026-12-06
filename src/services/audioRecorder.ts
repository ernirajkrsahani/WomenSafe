// SafeHer Ambient Audio Evidence Recorder (Web MediaRecorder API)
import { nativeBridge } from './nativeBridge';

export interface AudioEvidenceResult {
  dataUrl: string;
  mimeType: string;
  sizeBytes: number;
  durationSeconds: number;
}

export const audioRecorderService = {
  isSupported(): boolean {
    return (
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined'
    );
  },

  async captureAmbientClip(durationSeconds = 10): Promise<AudioEvidenceResult | null> {
    if (!this.isSupported()) return null;

    let stream: MediaStream | null = null;
    try {
      await nativeBridge.ensureMediaPermissions();
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
      const mimeType =
        preferredTypes.find((type) =>
          typeof MediaRecorder.isTypeSupported === 'function'
            ? MediaRecorder.isTypeSupported(type)
            : false
        ) || '';

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      const chunks: BlobPart[] = [];
      const startedAt = Date.now();

      return await new Promise<AudioEvidenceResult | null>((resolve) => {
        const timeoutId = window.setTimeout(() => {
          if (recorder.state === 'recording') {
            recorder.stop();
          }
        }, durationSeconds * 1000);

        recorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            chunks.push(event.data);
          }
        };

        recorder.onerror = () => {
          window.clearTimeout(timeoutId);
          stream?.getTracks().forEach((t) => t.stop());
          resolve(null);
        };

        recorder.onstop = () => {
          window.clearTimeout(timeoutId);
          stream?.getTracks().forEach((t) => t.stop());

          const finalMime = recorder.mimeType || mimeType || 'audio/webm';
          const blob = new Blob(chunks, { type: finalMime });
          if (blob.size === 0) {
            resolve(null);
            return;
          }

          const reader = new FileReader();
          reader.onloadend = () => {
            const dataUrl = typeof reader.result === 'string' ? reader.result : '';
            if (!dataUrl) {
              resolve(null);
              return;
            }
            resolve({
              dataUrl,
              mimeType: finalMime,
              sizeBytes: blob.size,
              durationSeconds: Math.max(1, Math.round((Date.now() - startedAt) / 1000)),
            });
          };
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(blob);
        };

        recorder.start(1000);
      });
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      return null;
    }
  },
};
