export function findNextAvailableRollNumber(usedNumbers: number[]): number {
  if (usedNumbers.length === 0) return 1;

  const sortedNumbers = [...usedNumbers].sort((a, b) => a - b);

  for (let i = 1; i <= sortedNumbers.length + 1; i++) {
    if (!sortedNumbers.includes(i)) {
      return i;
    }
  }

  return sortedNumbers.length + 1;
}

export function isRollNumberAvailable(rollNumber: number, usedNumbers: number[]): boolean {
  return !usedNumbers.includes(rollNumber);
}

export function getRollNumberGaps(usedNumbers: number[]): number[] {
  if (usedNumbers.length === 0) return [];

  const sortedNumbers = [...usedNumbers].sort((a, b) => a - b);
  const gaps: number[] = [];

  for (let i = 1; i < sortedNumbers[sortedNumbers.length - 1]; i++) {
    if (!sortedNumbers.includes(i)) {
      gaps.push(i);
    }
  }

  return gaps;
}
