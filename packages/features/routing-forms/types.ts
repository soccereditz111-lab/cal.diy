/**
 * Routing Forms — core types
 * Matches original Cal.com routing contracts while remaining self-contained for Cal.diy
 */

export type FieldType =
  | "text"
  | "email"
  | "phone"
  | "number"
  | "textarea"
  | "select"
  | "multiselect"
  | "radio"
  | "checkbox"
  | "name";

export type RouteActionType = "eventTypeRedirectUrl" | "customPageMessage" | "externalRedirectUrl";

export type Operator =
  | "equal"
  | "notEqual"
  | "contains"
  | "not contains"
  | "is empty"
  | "is not empty"
  | "greater than"
  | "less than";

export interface FormFieldOption {
  id: string;
  label: string;
}

export interface FormField {
  id: string;
  /** Unique identifier used in routing rules and headless params */
  identifier: string;
  label: string;
  type: FieldType;
  required: boolean;
  placeholder?: string;
  options?: FormFieldOption[];
  /** For select/radio — whether to show "Other" */
  allowOther?: boolean;
}

export interface RouteQueryValue {
  id: string;
  type: "rule" | "group";
  /** For type === "rule" */
  field?: string; // field identifier
  operator?: Operator;
  value?: string | string[] | number | boolean;
  /** For type === "group" */
  combinator?: "and" | "or";
  rules?: RouteQueryValue[];
}

export interface RouteAction {
  type: RouteActionType;
  /** eventTypeRedirectUrl → event type id or slug path */
  value: string;
}

export interface Route {
  id: string;
  /** Human label in the builder */
  name?: string;
  /** Query builder tree. Empty / null = fallback route */
  queryValue: RouteQueryValue | null;
  action: RouteAction;
  /** Order matters — first match wins */
  isFallback?: boolean;
}

export interface RoutingFormSettings {
  /** Show branding / powered-by */
  showBranding?: boolean;
  /** Custom submit button text */
  submitText?: string;
  /** Thank-you / custom message when action is customPageMessage */
  thankYouMessage?: string;
}

export interface RoutingForm {
  id: string;
  name: string;
  description: string | null;
  disabled: boolean;
  fields: FormField[];
  routes: Route[];
  settings: RoutingFormSettings;
  userId: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface RoutingFormResponse {
  id: string;
  formId: string;
  /** Map of field.identifier → answer */
  response: Record<string, string | string[] | number | boolean | null>;
  /** Which route matched */
  chosenRouteId: string | null;
  createdAt: Date;
}

/** Result of evaluating routes against a response */
export type RouteEvaluationResult =
  | {
      matched: true;
      route: Route;
      action: RouteAction;
      /** Safe redirect URL after validation */
      redirectUrl?: string;
    }
  | {
      matched: false;
      reason: "no_match" | "invalid_action" | "security_blocked";
    };
