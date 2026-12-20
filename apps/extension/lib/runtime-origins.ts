import {
  DEFAULT_APP_ORIGINS,
  DEFAULT_TARGET_ORIGINS,
} from './quick-fill-origins';

declare const __JA_ALLOWED_APP_ORIGINS__: readonly string[] | undefined;
declare const __JA_ALLOWED_TARGET_ORIGINS__: readonly string[] | undefined;
declare const __JA_ALLOW_LOOPBACK_HTTP__: boolean | undefined;

export function getAllowedAppOrigins(): readonly string[] {
  if (typeof __JA_ALLOWED_APP_ORIGINS__ !== 'undefined' && Array.isArray(__JA_ALLOWED_APP_ORIGINS__)) {
    return __JA_ALLOWED_APP_ORIGINS__;
  }
  return DEFAULT_APP_ORIGINS;
}

export function getAllowedTargetOrigins(): readonly string[] {
  if (typeof __JA_ALLOWED_TARGET_ORIGINS__ !== 'undefined' && Array.isArray(__JA_ALLOWED_TARGET_ORIGINS__)) {
    return __JA_ALLOWED_TARGET_ORIGINS__;
  }
  return DEFAULT_TARGET_ORIGINS;
}

export function isLoopbackHttpAllowed(): boolean {
  if (typeof __JA_ALLOW_LOOPBACK_HTTP__ !== 'undefined') {
    return __JA_ALLOW_LOOPBACK_HTTP__ === true;
  }
  return false;
}
