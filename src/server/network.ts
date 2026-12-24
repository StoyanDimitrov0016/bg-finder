/**
 * The part of an address that stands for one visitor. A home or a phone gets a whole /64 of IPv6
 * addresses to pick from, so only an address's first four groups count.
 */
export function networkOf(address: string) {
  if (!address.includes(":")) {
    return address;
  }

  // "::" stands for as many zero groups as are missing.
  const [head = "", tail = ""] = address.split("::");
  const front = head.split(":").filter(Boolean);
  const back = tail.split(":").filter(Boolean);
  const missing = address.includes("::") ? Math.max(0, 8 - front.length - back.length) : 0;
  const groups = [...front, ...Array.from({ length: missing }, () => "0"), ...back];
  return groups
    .slice(0, 4)
    .map((group) => Number.parseInt(group, 16).toString(16))
    .join(":");
}
