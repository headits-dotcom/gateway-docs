import QRCode from 'qrcode';
import { env } from '../config/env';
import { getStorageProvider } from './storage';

/**
 * Generates a QR code PNG pointing to the document's public view page
 * and uploads it via the active storage provider. Returns the QR image URL.
 */
export async function generateDocumentQrCode(publicSlug: string): Promise<string> {
  const targetUrl = `${env.APP_PUBLIC_URL}/documents/${publicSlug}`;

  const buffer = await QRCode.toBuffer(targetUrl, {
    type: 'png',
    width: 400,
    margin: 2,
    errorCorrectionLevel: 'M',
  });

  const storage = getStorageProvider();
  const result = await storage.upload({
    buffer,
    fileName: `qr-${publicSlug}.png`,
    mimeType: 'image/png',
    folder: 'qrcodes',
  });

  return result.fileUrl;
}
