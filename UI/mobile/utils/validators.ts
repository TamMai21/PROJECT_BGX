export const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
export const isValidPassword = (pwd: string) => pwd.length >= 7 && pwd.length <= 16;
export const passwordsMatch = (a: string, b: string) => a === b;
export const maskEmail = (email: string) => {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  const hidden = local.length > 3 ? `${'*'.repeat(Math.max(local.length - 3, 4))}${local.slice(-3)}` : '****';
  return `${hidden}@${domain}`;
};
