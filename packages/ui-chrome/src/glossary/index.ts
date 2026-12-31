export { SbcGlossaryPanel } from './SbcGlossaryPanel.ts';
export { SbcGlossaryTerm } from './SbcGlossaryTerm.ts';
export { annotateGlossaryContent } from './annotateGlossaryContent.ts';
export {
  auditGlossaryBindings,
  bindGlossaryTooltips,
  getGlossaryDictionary,
  lookupGlossaryEntry,
  registerGlossaryDictionary,
} from './bindGlossaryTooltips.ts';
export { normalizeGlossaryKey } from './normalizeGlossaryKey.ts';
export { GLOSSARY_AUDIT_REASON } from './glossaryEnums.ts';
export type {
  GlossaryAuditIssue,
  GlossaryAuditReason,
  GlossaryAuditReport,
  GlossaryBindOptions,
  GlossaryDictionary,
  GlossaryEntry,
  GlossaryQueryRootLike,
} from './types.ts';
