/** Shared error handling for password-protected PDFs. */

export const ENCRYPTED_PDF_MESSAGE =
  'ไฟล์ PDF นี้ถูกล็อกด้วยรหัสผ่าน กรุณาปลดล็อกก่อนแล้วลองใหม่';

/** pdf-lib throws EncryptedPDFError; pdf.js throws PasswordException. */
export function isEncryptedPdfError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return /encrypt|password/i.test(`${err.name} ${err.message}`);
}
