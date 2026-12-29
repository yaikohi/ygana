export function join(...parts: string[]): string {
  const [first, ...rest] = parts;
  if (first === undefined) return "";
  const cleaned = first.replace(/\/+$/, "");
  const tail = rest
    .map((part) => part.replace(/^\/+|\/+$/g, ""))
    .filter((part) => part.length > 0);
  return [cleaned, ...tail].join("/");
}
