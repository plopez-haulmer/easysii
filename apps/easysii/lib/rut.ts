/**
 * A RUT in its usual writing, or null when its check digit is wrong (modulo 11).
 *
 * @example FORMAT_RUT("123456785") // "12.345.678-5"
 */
export function FORMAT_RUT(input: string): string | null {
  const match = /^([1-9][0-9]{6,7})([0-9K])$/.exec(input.replace(/[.\s-]/g, "").toUpperCase());
  if (!match) return null;
  const [, body = "", digit] = match;
  let sum = 0;
  let weight = 2;
  for (const figure of [...body].reverse()) {
    sum += Number(figure) * weight;
    weight = weight === 7 ? 2 : weight + 1;
  }
  const rest = 11 - (sum % 11);
  let expected = String(rest);
  if (rest === 11) expected = "0";
  else if (rest === 10) expected = "K";
  return digit === expected ? `${body.replace(/\B(?=(\d{3})+$)/g, ".")}-${digit}` : null;
}
