/**
 * Secure route evaluation engine for Routing Forms
 *
 * Security guarantees:
 * - External redirects only allow http:, https:, mailto:
 * - Rejects javascript:, data:, file:, protocol-relative, and other schemes
 * - Input values are treated as data, never executed
 * - First matching route wins; fallback is last resort
 * - No open redirects via crafted field values
 */

import type {
  FormField,
  Operator,
  Route,
  RouteAction,
  RouteEvaluationResult,
  RouteQueryValue,
} from "./types";

const ALLOWED_EXTERNAL_SCHEMES = new Set(["http:", "https:", "mailto:"]);

/**
 * Validate and normalize an external redirect URL.
 * Returns null if the URL is unsafe.
 */
export function sanitizeExternalRedirectUrl(raw: string): string | null {
  if (!raw || typeof raw !== "string") return null;

  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Block protocol-relative URLs
  if (trimmed.startsWith("//")) return null;

  try {
    const url = new URL(trimmed);

    if (!ALLOWED_EXTERNAL_SCHEMES.has(url.protocol)) {
      return null;
    }

    // Extra hard block on dangerous schemes that might slip past URL constructor
    const lower = trimmed.toLowerCase();
    if (
      lower.startsWith("javascript:") ||
      lower.startsWith("data:") ||
      lower.startsWith("vbscript:") ||
      lower.startsWith("file:")
    ) {
      return null;
    }

    return url.toString();
  } catch {
    // mailto: without full URL can still be valid in some cases, but we require proper parsing
    return null;
  }
}

function normalizeValue(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (Array.isArray(val)) return val.map(String).join(",");
  return String(val);
}

function evaluateOperator(
  operator: Operator,
  fieldValue: unknown,
  ruleValue: unknown
): boolean {
  const left = normalizeValue(fieldValue).toLowerCase();
  const right = normalizeValue(ruleValue).toLowerCase();

  switch (operator) {
    case "equal":
      return left === right;
    case "not equal":
      return left !== right;
    case "contains":
      return left.includes(right);
    case "not contains":
      return !left.includes(right);
    case "is empty":
      return left === "" || left === "null" || left === "undefined";
    case "is not empty":
      return left !== "" && left !== "null" && left !== "undefined";
    case "greater than": {
      const nLeft = Number(fieldValue);
      const nRight = Number(ruleValue);
      return !Number.isNaN(nLeft) && !Number.isNaN(nRight) && nLeft > nRight;
    }
    case "less than": {
      const nLeft = Number(fieldValue);
      const nRight = Number(ruleValue);
      return !Number.isNaN(nLeft) && !Number.isNaN(nRight) && nLeft < nRight;
    }
    default:
      return false;
  }
}

function evaluateQuery(
  query: RouteQueryValue | null,
  response: Record<string, unknown>
): boolean {
  if (!query) return true; // null query = always match (fallback)

  if (query.type === "rule") {
    if (!query.field || !query.operator) return false;
    const fieldValue = response[query.field];
    return evaluateOperator(query.operator, fieldValue, query.value);
  }

  if (query.type === "group") {
    const rules = query.rules ?? [];
    if (rules.length === 0) return true;

    if (query.combinator === "or") {
      return rules.some((r) => evaluateQuery(r, response));
    }
    // default AND
    return rules.every((r) => evaluateQuery(r, response));
  }

  return false;
}

/**
 * Evaluate a list of routes against a form response.
 * Routes are evaluated in order. First match wins.
 * Fallback routes (isFallback or null queryValue) are considered last.
 */
export function evaluateRoutes(
  routes: Route[],
  response: Record<string, unknown>,
  options?: {
    /** Base URL for constructing event-type redirects, e.g. https://cal.example.com */
    baseUrl?: string;
    /** Map of eventTypeId → public booking path */
    eventTypePaths?: Record<string, string>;
  }
): RouteEvaluationResult {
  const ordered = [
    ...routes.filter((r) => !r.isFallback),
    ...routes.filter((r) => r.isFallback),
  ];

  for (const route of ordered) {
    const matches = evaluateQuery(route.queryValue, response);
    if (!matches) continue;

    const action = route.action;

    if (action.type === "externalRedirectUrl") {
      const safe = sanitizeExternalRedirectUrl(action.value);
      if (!safe) {
        return { matched: false, reason: "security_blocked" };
      }
      return {
        matched: true,
        route,
        action,
        redirectUrl: safe,
      };
    }

    if (action.type === "eventTypeRedirectUrl") {
      // Prefer explicit path map; otherwise treat value as relative path or id
      const path =
        options?.eventTypePaths?.[action.value] ??
        (action.value.startsWith("/") ? action.value : `/${action.value}`);

      const base = options?.baseUrl?.replace(/\/$/, "") ?? "";
      const redirectUrl = base ? `${base}${path}` : path;

      return {
        matched: true,
        route,
        action,
        redirectUrl,
      };
    }

    if (action.type === "customPageMessage") {
      return {
        matched: true,
        route,
        action,
      };
    }

    return { matched: false, reason: "invalid_action" };
  }

  return { matched: false, reason: "no_match" };
}

/**
 * Validate that every field identifier referenced in routes exists on the form.
 * Call this on save to prevent broken rules.
 */
export function validateRouteFieldReferences(
  routes: Route[],
  fields: FormField[]
): { valid: boolean; missing: string[] } {
  const identifiers = new Set(fields.map((f) => f.identifier));
  const missing = new Set<string>();

  function walk(q: RouteQueryValue | null) {
    if (!q) return;
    if (q.type === "rule" && q.field && !identifiers.has(q.field)) {
      missing.add(q.field);
    }
    if (q.type === "group" && q.rules) {
      q.rules.forEach(walk);
    }
  }

  routes.forEach((r) => walk(r.queryValue));

  return {
    valid: missing.size === 0,
    missing: Array.from(missing),
  };
}

/**
 * Sanitize a public response before storing or evaluating.
 * Strips unexpected keys and coerces types based on field definitions.
 */
export function sanitizeResponse(
  raw: Record<string, unknown>,
  fields: FormField[]
): Record<string, string | string[] | number | boolean | null> {
  const result: Record<string, string | string[] | number | boolean | null> = {};

  for (const field of fields) {
    const val = raw[field.identifier];
    if (val === undefined || val === null) {
      result[field.identifier] = null;
      continue;
    }

    switch (field.type) {
      case "number": {
        const n = Number(val);
        result[field.identifier] = Number.isFinite(n) ? n : null;
        break;
      }
      case "checkbox":
      case "multiselect": {
        if (Array.isArray(val)) {
          result[field.identifier] = val.map(String);
        } else if (typeof val === "string") {
          result[field.identifier] = [val];
        } else {
          result[field.identifier] = null;
        }
        break;
      }
      case "email":
      case "text":
      case "textarea":
      case "phone":
      case "name":
      case "select":
      case "radio":
      default:
        result[field.identifier] = String(val).slice(0, 2000); // hard length limit
    }
  }

  return result;
}
