import type { ZodType } from "zod";

import Decimal from "decimal.js";
import z from "zod";

const zodDecimal: ZodType<Decimal> = z.preprocess((input) => {
  if (input instanceof Decimal) {
    return input;
  }

  if (typeof input === "number" || typeof input === "string") {
    try {
      return new Decimal(input);
    } catch {
      return input;
    }
  }

  return input;
}, z.instanceof(Decimal));

export default zodDecimal;
