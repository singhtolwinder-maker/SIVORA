/**
 * Flatten untrusted text before it reaches a log line or a stored metadata
 * field. Control characters (including CR/LF) let a client forge extra log
 * entries or corrupt a single-line JSON record, so they are replaced with a
 * space and the result is capped.
 */
export function sanitizeText(value, max = 2000) {
  if (value === undefined || value === null) return value;

  let output = "";
  for (const char of String(value)) {
    const code = char.codePointAt(0);
    const isLineBreak = code === 0x0a || code === 0x0d || code === 0x85;
    const isSeparator = code === 0x2028 || code === 0x2029;
    const isControl = code < 0x20 || code === 0x7f;
    output += isLineBreak || isSeparator || isControl ? " " : char;
  }

  return output.replace(/\s{2,}/g, " ").trim().slice(0, max);
}

export default sanitizeText;
