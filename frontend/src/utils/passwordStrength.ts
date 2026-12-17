export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: "Empty" | "Weak" | "Fair" | "Good" | "Strong";
  color: string;
  checks: {
    minLength: boolean;
    hasUpper: boolean;
    hasLower: boolean;
    hasNumber: boolean;
    hasSymbol: boolean;
  };
}

/**
 * Evaluates password strength transparently across 5 structural checks.
 */
export function evaluatePasswordStrength(
  password: string
): PasswordStrengthResult {
  const checks = {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSymbol: /[^A-Za-z0-9]/.test(password),
  };

  if (password.length === 0) {
    return {
      score: 0,
      label: "Empty",
      color: "var(--border-subtle)",
      checks,
    };
  }

  const passedCount = Object.values(checks).filter(Boolean).length;
  const bonusLong = password.length >= 12 ? 1 : 0;
  const raw = passedCount + bonusLong;

  if (!checks.minLength || raw <= 2) {
    return {
      score: 1,
      label: "Weak",
      color: "var(--status-disrupted)",
      checks,
    };
  }
  if (raw === 3) {
    return {
      score: 2,
      label: "Fair",
      color: "var(--status-warning)",
      checks,
    };
  }
  if (raw === 4) {
    return {
      score: 3,
      label: "Good",
      color: "var(--accent-brass)",
      checks,
    };
  }
  return {
    score: 4,
    label: "Strong",
    color: "var(--status-recovered)",
    checks,
  };
}
