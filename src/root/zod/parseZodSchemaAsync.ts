import type { z, ZodError, ZodType } from "zod";

import type { DataError } from "src/root/types";

import _parseZodSchema from "src/root/zod/_parseZodSchema";

async function parseZodSchemaAsync<SchemaType extends ZodType, ErrorType extends Error = DataError>(
  schema: SchemaType,
  input: unknown,
  onError?: ErrorType | ((zodError: ZodError) => ErrorType | void),
): Promise<z.infer<SchemaType>> {
  const parsedResult = await schema.safeParseAsync(input);
  return _parseZodSchema<SchemaType, ErrorType>(parsedResult, input, onError);
}

export default parseZodSchemaAsync;
