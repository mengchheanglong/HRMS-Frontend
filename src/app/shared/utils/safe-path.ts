/** Returns the path when it stays inside the app, otherwise null. Guards against links to other sites. */
export function safePath(path: string | null | undefined): string | null {
  return path && /^\/(?![/\\])/.test(path) && !/[\\\s]/.test(path) ? path : null;
}
