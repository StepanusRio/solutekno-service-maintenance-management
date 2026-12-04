export const SUPPORTED_ERROR_CODES = [401, 403, 404, 429, 500, 502] as const;
export type SupportedErrorCode = (typeof SUPPORTED_ERROR_CODES)[number];

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isSupportedErrorCode(
  code: number,
): code is SupportedErrorCode {
  return (SUPPORTED_ERROR_CODES as readonly number[]).includes(code);
}

export function isValidUuid(value: string | undefined): value is string {
  return Boolean(value && UUID_REGEX.test(value));
}
