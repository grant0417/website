/**
 * Interactive figures for posts. A post places one with a `widget` fence:
 *
 *     ```widget lwe/clock
 *     Caption.
 *     ```
 *
 * Each widget loads lazily, so a post only ships the ones it uses.
 */
import { lazy, type ComponentType, type LazyExoticComponent } from "react";

export const WIDGETS: Record<string, LazyExoticComponent<ComponentType>> = {
  "lwe/clock": lazy(() => import("./lwe/clock")),
  "lwe/one-equation": lazy(() => import("./lwe/one-equation")),
  "lwe/many-equations": lazy(() => import("./lwe/many-equations")),
  "lwe/brute-force": lazy(() => import("./lwe/brute-force")),
  "lwe/lattice": lazy(() => import("./lwe/lattice")),
  "lwe/encrypt-bit": lazy(() => import("./lwe/encrypt-bit")),
  "lwe/noise-budget": lazy(() => import("./lwe/noise-budget")),
  "lwe/structure": lazy(() => import("./lwe/structure")),
  "lwe/playground": lazy(() => import("./lwe/playground")),
};
