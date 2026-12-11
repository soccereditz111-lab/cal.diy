"use client";

import type { Route, FormField, RouteActionType } from "../types";

interface RouteListProps {
  routes: Route[];
  fields: FormField[];
  onChange: (routes: Route[]) => void;
}

const ACTION_LABELS: Record<RouteActionType, string> = {
  eventTypeRedirectUrl: "Event Type",
  externalRedirectUrl: "External URL",
  customPageMessage: "Custom Message",
};

export function RouteList({ routes, fields, onChange }: RouteListProps) {
  const addRoute = (isFallback = false) => {
    const id = crypto.randomUUID();
    onChange([
      ...routes,
      {
        id,
        name: isFallback ? "Fallback" : `Route ${routes.length + 1}`,
        queryValue: isFallback
          ? null
          : {
              id: crypto.randomUUID(),
              type: "group",
              combinator: "and",
              rules: [],
            },
        action: {
          type: "eventTypeRedirectUrl",
          value: "",
        },
        isFallback,
      },
    ]);
  };

  const updateRoute = (id: string, patch: Partial<Route>) => {
    onChange(routes.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const removeRoute = (id: string) => {
    onChange(routes.filter((r) => r.id !== id));
  };

  return (
    <div className="space-y-4">
      {routes.map((route) => (
        <div
          key={route.id}
          className="rounded-cal-lg border border-default bg-default p-4"
        >
          <div className="mb-3 flex items-center justify-between">
            <input
              className="rounded-cal border-0 bg-transparent text-sm font-medium text-emphasis outline-none focus:ring-0"
              value={route.name ?? ""}
              onChange={(e) => updateRoute(route.id, { name: e.target.value })}
              placeholder="Route name"
            />
            {!route.isFallback && (
              <button
                type="button"
                onClick={() => removeRoute(route.id)}
                className="text-sm text-subtle hover:text-error"
              >
                Remove
              </button>
            )}
          </div>

          {route.isFallback ? (
            <p className="mb-3 text-xs text-muted">
              Runs when no other route matches
            </p>
          ) : (
            <p className="mb-3 text-xs text-muted">
              Conditions: {route.queryValue?.rules?.length ?? 0} rule(s)
              {/* Full query builder UI comes next */}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-subtle">
                Action
              </label>
              <select
                className="w-full rounded-cal border border-default bg-default px-3 py-2 text-sm"
                value={route.action.type}
                onChange={(e) =>
                  updateRoute(route.id, {
                    action: {
                      ...route.action,
                      type: e.target.value as RouteActionType,
                    },
                  })
                }
              >
                {Object.entries(ACTION_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-subtle">
                {route.action.type === "eventTypeRedirectUrl"
                  ? "Event Type ID / path"
                  : route.action.type === "externalRedirectUrl"
                    ? "URL (https:// only)"
                    : "Message"}
              </label>
              <input
                className="w-full rounded-cal border border-default bg-default px-3 py-2 text-sm"
                value={route.action.value}
                onChange={(e) =>
                  updateRoute(route.id, {
                    action: { ...route.action, value: e.target.value },
                  })
                }
                placeholder={
                  route.action.type === "externalRedirectUrl"
                    ? "https://example.com/thanks"
                    : ""
                }
              />
            </div>
          </div>
        </div>
      ))}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => addRoute(false)}
          className="rounded-cal border border-default bg-default px-3 py-1.5 text-sm font-medium text-default hover:bg-subtle"
        >
          + Add route
        </button>
        {!routes.some((r) => r.isFallback) && (
          <button
            type="button"
            onClick={() => addRoute(true)}
            className="rounded-cal border border-default bg-default px-3 py-1.5 text-sm font-medium text-subtle hover:bg-subtle"
          >
            + Fallback
          </button>
        )}
      </div>
    </div>
  );
}
