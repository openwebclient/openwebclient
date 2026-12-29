import type {
  SduiAction,
  SduiSectionNode,
  SduiSectionVariant,
  SduiValidationResult,
  SduiVisibilityRule,
} from './types.ts';

/** Current supported SDUI page document schema version. */
export const SUPPORTED_SDUI_SCHEMA_VERSION = 1;

const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype', 'innerhtml', 'outerhtml', 'srcdoc', 'dangerouslysetinnerhtml']);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const isBlockedUrl = (v: string): boolean => /^(?:javascript:|vbscript:|data:text\/html)/i.test(v.replace(/[\u0000-\u0020\u007F]+/g, ''));
const isBlockedKey = (k: string): boolean => BLOCKED_KEYS.has(k.toLowerCase()) || /^on[a-z]/i.test(k);

const sanitizeValue = (v: unknown, depth: number): unknown => {
  if (depth > 8 || v === undefined || typeof v === 'function' || typeof v === 'symbol') return undefined;
  if (typeof v === 'string') return isBlockedUrl(v) ? undefined : v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'boolean' || v === null) return v;
  if (Array.isArray(v)) return v.map((x) => sanitizeValue(x, depth + 1)).filter((x) => x !== undefined);
  return isObj(v) ? sanitizeSduiProps(v, depth + 1) : undefined;
};

/** Strips prototype-pollution keys, `on*` event attributes, raw HTML sinks, and unsafe URLs from SDUI props. */
export const sanitizeSduiProps = (raw: Record<string, unknown>, depth = 0): Record<string, unknown> => {
  if (!isObj(raw) || depth > 8) return {};
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(raw)) {
    if (isBlockedKey(k)) continue;
    const clean = sanitizeValue(raw[k], depth + 1);
    if (clean !== undefined) out[k] = clean;
  }
  return out;
};

const parseActions = (raw: unknown): Record<string, SduiAction> | undefined => {
  if (!isObj(raw)) return undefined;

  const out: Record<string, SduiAction> = {};
  for (const k of Object.keys(raw)) {
    const e = raw[k];
    const type = isObj(e) ? str(e['type']) : '';
    if (isBlockedKey(k) || !type || !isObj(e)) continue;

    out[k] = {
      type,
      ...(typeof e['target'] === 'string' && !isBlockedUrl(e['target']) ? { target: e['target'] } : {}),
      ...(isObj(e['payload']) ? { payload: sanitizeSduiProps(e['payload']) } : {}),
    };
  }
  return out;
};

const parseVisibility = (raw: unknown): SduiVisibilityRule | undefined => {
  if (!isObj(raw)) return undefined;

  const list = (v: unknown): readonly string[] | undefined =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim().length > 0) : undefined;
  const cc = list(raw['clientClasses']);
  const ec = list(raw['excludeClientClasses']);
  const rc = list(raw['requiredCapabilities']);
  const lm = raw['disableOnLowMemory'];

  return {
    ...(cc ? { clientClasses: cc } : {}),
    ...(ec ? { excludeClientClasses: ec } : {}),
    ...(rc ? { requiredCapabilities: rc } : {}),
    ...(typeof lm === 'boolean' ? { disableOnLowMemory: lm } : {}),
  };
};

const parseVariants = (raw: unknown): Record<string, SduiSectionVariant> | undefined => {
  if (!isObj(raw)) return undefined;

  const out: Record<string, SduiSectionVariant> = {};
  for (const arm of Object.keys(raw)) {
    const v = raw[arm];
    if (isBlockedKey(arm) || !isObj(v)) continue;

    const ct = str(v['componentType']);
    const acts = parseActions(v['actions']);
    out[arm] = {
      ...(ct ? { componentType: ct } : {}),
      ...(isObj(v['props']) ? { props: sanitizeSduiProps(v['props']) } : {}),
      ...(acts ? { actions: acts } : {}),
    };
  }
  return out;
};

const validateSection = (raw: unknown, path: string, errors: string[], depth = 0): SduiSectionNode | null => {
  if (depth > 4 || !isObj(raw)) {
    errors.push(`${path}: ${depth > 4 ? 'fallback depth > 4' : 'invalid section'}.`);
    return null;
  }

  const id = str(raw['id']);
  const componentType = str(raw['componentType']);
  if (!id || !componentType) {
    errors.push(`${path}: id and componentType required.`);
    return null;
  }

  const fb = raw['fallbackSection'] !== undefined ? validateSection(raw['fallbackSection'], `${path}.fallbackSection`, errors, depth + 1) : null;
  const actions = parseActions(raw['actions']);
  const vis = parseVisibility(raw['visibilityRules']);
  const variants = parseVariants(raw['variants']);

  return {
    id,
    componentType,
    ...(isObj(raw['props']) ? { props: sanitizeSduiProps(raw['props']) } : {}),
    ...(actions ? { actions } : {}),
    ...(vis ? { visibilityRules: vis } : {}),
    ...(str(raw['killSwitchKey']) ? { killSwitchKey: str(raw['killSwitchKey']) } : {}),
    ...(str(raw['experimentKey']) ? { experimentKey: str(raw['experimentKey']) } : {}),
    ...(variants ? { variants } : {}),
    ...(fb ? { fallbackSection: fb } : {}),
  };
};

/** Validates and sanitizes an untrusted JSON payload into a typed `SduiPageDocument`. */
export const validateSduiDocument = (raw: unknown): SduiValidationResult => {
  if (!isObj(raw)) return { ok: false, errors: ['SDUI document must be an object.'] };

  const errors: string[] = [];
  if (raw['schemaVersion'] !== SUPPORTED_SDUI_SCHEMA_VERSION) errors.push('Unsupported schemaVersion.');

  const layoutId = str(raw['layoutId']);
  const etag = str(raw['etag']);
  if (!layoutId || !etag) errors.push('layoutId and etag required.');
  if (!Array.isArray(raw['sections'])) return { ok: false, errors: [...errors, 'sections must be an array.'] };

  const sections = raw['sections'].map((item, i) => validateSection(item, `sections[${i}]`, errors)).filter((s): s is SduiSectionNode => s !== null);
  if (errors.length > 0) return { ok: false, errors };

  const rawTtl = raw['ttlSeconds'];
  const ttl = typeof rawTtl === 'number' && Number.isFinite(rawTtl) && rawTtl >= 0 ? rawTtl : undefined;
  return {
    ok: true,
    document: { schemaVersion: SUPPORTED_SDUI_SCHEMA_VERSION, layoutId, etag, ...(ttl !== undefined ? { ttlSeconds: ttl } : {}), sections },
  };
};
