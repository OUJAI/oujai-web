/**
 * WebSocket hook subscribing to /ws/v1/operations for real-time bed state and alert broadcasts.
 */
export function getOperationsSocketUrl(baseUrl: string, token: string): string {
  return `${baseUrl}?token=${encodeURIComponent(token)}`;
}
