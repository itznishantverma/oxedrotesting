export interface PasswordConfig {
  length?: number;
  includeUppercase?: boolean;
  includeLowercase?: boolean;
  includeNumbers?: boolean;
  includeSpecialChars?: boolean;
}

function getSecureRandomInt(max: number): number {
  const randomBuffer = new Uint32Array(1);
  crypto.getRandomValues(randomBuffer);
  return randomBuffer[0] % max;
}

function secureShuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = getSecureRandomInt(i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function generateSecurePassword(config: PasswordConfig = {}): string {
  const {
    length = 12,
    includeUppercase = true,
    includeLowercase = true,
    includeNumbers = true,
    includeSpecialChars = true,
  } = config;

  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const numbers = '0123456789';
  const specialChars = '!@#$%^&*';

  let allChars = '';
  const passwordChars: string[] = [];

  if (includeUppercase) {
    allChars += uppercase;
    passwordChars.push(uppercase[getSecureRandomInt(uppercase.length)]);
  }

  if (includeLowercase) {
    allChars += lowercase;
    passwordChars.push(lowercase[getSecureRandomInt(lowercase.length)]);
  }

  if (includeNumbers) {
    allChars += numbers;
    passwordChars.push(numbers[getSecureRandomInt(numbers.length)]);
  }

  if (includeSpecialChars) {
    allChars += specialChars;
    passwordChars.push(specialChars[getSecureRandomInt(specialChars.length)]);
  }

  for (let i = passwordChars.length; i < length; i++) {
    passwordChars.push(allChars[getSecureRandomInt(allChars.length)]);
  }

  return secureShuffleArray(passwordChars).join('');
}

export function validatePasswordStrength(password: string): {
  isValid: boolean;
  strength: 'weak' | 'medium' | 'strong';
  feedback: string[];
} {
  const feedback: string[] = [];
  let score = 0;

  if (password.length < 8) {
    feedback.push('Password should be at least 8 characters long');
  } else if (password.length >= 12) {
    score += 2;
  } else {
    score += 1;
  }

  if (/[A-Z]/.test(password)) {
    score += 1;
  } else {
    feedback.push('Include at least one uppercase letter');
  }

  if (/[a-z]/.test(password)) {
    score += 1;
  } else {
    feedback.push('Include at least one lowercase letter');
  }

  if (/[0-9]/.test(password)) {
    score += 1;
  } else {
    feedback.push('Include at least one number');
  }

  if (/[!@#$%^&*]/.test(password)) {
    score += 1;
  } else {
    feedback.push('Include at least one special character (!@#$%^&*)');
  }

  const isValid = password.length >= 8 && score >= 4;
  const strength: 'weak' | 'medium' | 'strong' =
    score >= 5 ? 'strong' : score >= 3 ? 'medium' : 'weak';

  return { isValid, strength, feedback };
}
