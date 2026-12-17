export function local<T>(k: string, d: T): T {
  return JSON.parse(localStorage.getItem("bp:" + k) ?? "null") ?? d;
}

export function save(k: string, d: unknown) {
  localStorage.setItem("bp:" + k, JSON.stringify(d));
}
