import type { z, ZodError, ZodType } from "zod";

import type { DataError } from "src/root/types";

import _parseZodSchema from "src/root/zod/_parseZodSchema";

function parseZodSchema<SchemaType extends ZodType, ErrorType extends Error = DataError>(
  schema: SchemaType,
  input: unknown,
  onError?: ErrorType | ((zodError: ZodError) => ErrorType | void),
): z.infer<SchemaType> {
  const parsedResult = schema.safeParse(input);
  return _parseZodSchema<SchemaType, ErrorType>(parsedResult, input, onError);
}

export default parseZodSchema;
