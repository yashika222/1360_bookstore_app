
const configuredBaseUrl = (process.env.NEXT_PUBLIC_API_URL || 'https://localhost:3001').trim();

export const API_BASE_URL = configuredBaseUrl.replace(/\/+$/, '');


export function buildApiUrl(path: string): string {
  if (!path) return API_BASE_URL;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}


export function normalizeApiAssetUrl(src?: string): string | undefined {
  if (!src) return src;
  if (/^https?:\/\//i.test(src) || src.startsWith('data:') || src.startsWith('blob:')) {
    return src;
  }
  if (src.startsWith('/api/') || src.startsWith('/openapi.json')) {
    return buildApiUrl(src);
  }
  return src;
}
