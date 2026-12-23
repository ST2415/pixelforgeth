import { describe, expect, it } from 'vitest';
import { ENCRYPTED_PDF_MESSAGE, isEncryptedPdfError } from '@/lib/pdfErrors';

describe('isEncryptedPdfError', () => {
  it('detects pdf-lib and pdf.js password errors', () => {
    const libError = new Error('Input document is encrypted');
    libError.name = 'EncryptedPDFError';
    expect(isEncryptedPdfError(libError)).toBe(true);

    const jsError = new Error('No password given');
    jsError.name = 'PasswordException';
    expect(isEncryptedPdfError(jsError)).toBe(true);
  });

  it('ignores generic and non-Error values', () => {
    expect(isEncryptedPdfError(new Error('Invalid PDF structure'))).toBe(false);
    expect(isEncryptedPdfError('PasswordException')).toBe(false);
    expect(ENCRYPTED_PDF_MESSAGE).toContain('รหัสผ่าน');
  });
});
