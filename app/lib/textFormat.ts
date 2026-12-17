/*
 * "happy paws grooming" -> "Happy Paws Grooming".
 *
 * Capitalises the first letter of every word (after a space, hyphen,
 * slash, "&", "(" or "."), and leaves the other letters as typed, so
 * "ABC Pet Spa", "McKenzie" and "Sam's" stay correct. Works for accented
 * letters too ("éclat" -> "Éclat").
 */
export function capitalizeWords(value: string): string {
  return value.replace(/(^|[\s\-/&(.])(\p{Ll})/gu, (_, before: string, letter: string) => before + letter.toLocaleUpperCase());
}
