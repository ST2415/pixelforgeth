/**
 * Single source of truth for public legal pages and the site footer.
 * Update the revision date when the legal copy changes; final controller,
 * address, contact and governing-law if-updates remain pending confirmation.
 */
export const LEGAL_REVISION_DATE = '2 มกราคม 2027';
export const LEGAL_REVISION_ISO = '2027-01-02';

/** Copyright year shown in the footer and legal pages. */
export const SITE_COPYRIGHT_YEAR = new Date().getFullYear();

/** Reserved contact addresses (placeholders pending launch confirmation). */
export const LEGAL_CONTACTS = {
  privacy: 'privacy@pixelforgeth.com',
  support: 'support@pixelforgeth.com',
  abuse: 'abuse@pixelforgeth.com',
} as const;

export const LEGAL_CONTROLLER_PLACEHOLDER =
  '[ชื่อนิติบุคคลหรือผู้ประกอบการ — รอการยืนยัน]';
export const LEGAL_ADDRESS_PLACEHOLDER = '[ที่อยู่ติดต่อตามกฎหมาย — รอการยืนยัน]';
export const LEGAL_GOVERNING_LAW_PLACEHOLDER =
  '[ประเทศและเขตอำนาจตามกฎหมาย — รอการยืนยันโดยที่ปรึกษากฎหมาย]';
