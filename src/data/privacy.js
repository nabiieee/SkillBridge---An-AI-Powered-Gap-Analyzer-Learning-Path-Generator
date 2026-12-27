export function sanitizeStoredText(value) {
  return String(value || "")
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[redacted]")
    .replace(/\b(?:address|home address|residential address)\s*[:=-]\s*[^,.;\n]+/gi, "address: [redacted]")
    .replace(/\+?\d[\d\s().-]{7,}\d/g, (candidate) => {
      const digitCount = candidate.replace(/\D/g, "").length;
      return digitCount >= 8 ? "[redacted]" : candidate;
    });
}

export function sanitizePrivateValue(value) {
  if (Array.isArray(value)) return value.map(sanitizePrivateValue);
  if (!value || typeof value !== "object") {
    return typeof value === "string" ? sanitizeStoredText(value) : value;
  }
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !/^(?:phone|email|address|location|aadhar|aadhaar)$/i.test(key))
      .map(([key, item]) => [key, sanitizePrivateValue(item)]),
  );
}
