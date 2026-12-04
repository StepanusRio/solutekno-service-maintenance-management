export const SUPPORTED_ERROR_CODES = [401, 403, 404, 429, 500, 502] as const;
export type SupportedErrorCode = (typeof SUPPORTED_ERROR_CODES)[number];

export function isSupportedErrorCode(
  code: number,
): code is SupportedErrorCode {
  return (SUPPORTED_ERROR_CODES as readonly number[]).includes(code);
}
