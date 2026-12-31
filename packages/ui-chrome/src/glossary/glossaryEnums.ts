/** Canonical audit violation reasons for glossary binding checks. */
export const GLOSSARY_AUDIT_REASON = /*#__PURE__*/ Object.freeze({
  MISSING: 'missing',
  EMPTY_DEFINITION: 'empty-definition',
} as const);

/** Violation reason reported when a bound glossary term has a missing or empty definition. */
export type GlossaryAuditReason = (typeof GLOSSARY_AUDIT_REASON)[keyof typeof GLOSSARY_AUDIT_REASON];
