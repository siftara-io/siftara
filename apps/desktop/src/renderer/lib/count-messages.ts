export function countMessages(count: number): string {
  return count === 1 ? "1 message" : `${String(count)} messages`;
}
