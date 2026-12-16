import jsQR from 'jsqr';

/**
 * Decodes a real QR code from an uploaded image file (PNG, JPEG, WebP, etc.)
 * using jsQR across multiple scales and inversion attempts.
 * Returns the raw decoded string or null if no valid QR code exists in the image.
 */
export async function decodeQrImageFile(file: File): Promise<string | null> {
  if (!file || !file.type.startsWith('image/')) {
    return null;
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('تعذر تحميل الصورة للتحقق من رمز QR'));
    el.src = dataUrl;
  });

  const naturalWidth = img.naturalWidth || img.width;
  const naturalHeight = img.naturalHeight || img.height;
  if (!naturalWidth || !naturalHeight) return null;

  const scales = [1, 0.75, 0.5, 1.5];
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  for (const scale of scales) {
    const targetW = Math.max(64, Math.min(1400, Math.round(naturalWidth * scale)));
    const targetH = Math.max(64, Math.min(1400, Math.round(naturalHeight * scale)));
    canvas.width = targetW;
    canvas.height = targetH;

    // Fill with crisp white first so transparent PNG QR codes keep high contrast
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const imageData = ctx.getImageData(0, 0, targetW, targetH);
    const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: 'attemptBoth',
    });
    if (decoded?.data && decoded.data.trim()) {
      return decoded.data.trim();
    }
  }

  return null;
}
