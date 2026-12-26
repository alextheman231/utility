import type { ObjectValue } from "src/root/types/ObjectValue";

export const PreReleaseType = {
  ALPHA: "alpha",
  BETA: "beta",
  NEXT: "next",
  RC: "rc",
} as const;

export type PreReleaseType = ObjectValue<typeof PreReleaseType>;

export const preReleaseOrder: Record<PreReleaseType, number> = {
  rc: 4,
  next: 3,
  beta: 2,
  alpha: 1,
};
