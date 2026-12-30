/** Configuration options for recursive sensitive value redaction. */
export interface RedactSensitiveOptions {
  /** Additional case-insensitive key substrings to redact alongside built-in secret patterns. */
  readonly extraSensitiveKeys?: readonly string[];
  /** Maximum object/array nesting depth before replacing deeper values with `"[MaxDepth]"`. */
  readonly maxDepth?: number;
}
