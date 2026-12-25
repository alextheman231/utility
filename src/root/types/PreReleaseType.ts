import type { ObjectValue } from "src/root/types/ObjectValue";

export const PreReleaseType = {
  ALPHA: "alpha",
  BETA: "beta",
  RC: "rc",
} as const;

export type PreReleaseType = ObjectValue<typeof PreReleaseType>;

export const preReleaseOrder: Record<PreReleaseType, number> = {
  rc: 3,
  beta: 2,
  alpha: 1,
};
