/**
 * Feature Flags — Monk's Dream Jazz Bar POS
 *
 * COSTING_ENABLED:
 *   When `false`, hides all F&B COGS, ingredient costing, moving average cost (MAC),
 *   inventory valuation, profit margin, and resold-markup UI/exports, switching
 *   Inventory & Sales to quantity-tracking and revenue-tracking only.
 *   Underlying Supabase schema, RPCs, and unit calculation helpers remain intact.
 */
export const FEATURE_FLAGS = {
  COSTING_ENABLED: false,
} as const;
