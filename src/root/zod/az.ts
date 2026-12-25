import type Decimal from "decimal.js";
import type { ZodCoercedDate, ZodCoercedNumber, ZodType } from "zod";

import type { DataError, VersionNumber } from "src/root/types";

import z from "zod";

import { zodVersionNumber } from "src/root/types";
import parseZodSchema from "src/root/zod/parseZodSchema";
import parseZodSchemaAsync from "src/root/zod/parseZodSchemaAsync";
import zodDecimal from "src/root/zod/zodDecimal";
import zodFieldWrapper from "src/root/zod/zodFieldWrapper";

export type AzParsingErrorHandler<ErrorType extends Error = DataError> =
  | ErrorType
  | ((zodError: z.ZodError) => void | ErrorType);

const az = {
  field: zodFieldWrapper,
  fieldNumber: (): ZodCoercedNumber<string | null> => {
    return z.coerce.number<string | null>();
  },
  versionNumber: (): ZodType<VersionNumber> => {
    return zodVersionNumber;
  },
  fieldDate: (): ZodCoercedDate<string | null> => {
    return z.coerce.date<string | null>();
  },
  decimal: (): ZodType<Decimal> => {
    return zodDecimal;
  },
  /**
   * Perform operations based on a given schema.
   *
   * @template SchemaType - The Zod schema type.
   *
   * @param schema - The schema to use.
   *
   * @returns An object containing methods to act on the input schema.
   */
  with: <SchemaType extends ZodType>(schema: SchemaType) => {
    return {
      /**
       * An alternative to zodSchema.parse() that can be used to strictly parse Zod schemas.
       *
       * NOTE: Use `parseZodSchemaAsync` if your schema includes an asynchronous function.
       *
       * @template ErrorType - The type of error to throw on invalid data.
       *
       * @param input - The data to parse.
       * @param onError - A custom error to throw on invalid data (defaults to `DataError`). May either be the error itself, or a function that returns the error or nothing. If nothing is returned, the default error is thrown instead.
       *
       * @throws {DataErrorCode} If the given data cannot be parsed according to the schema.
       *
       * @returns The parsed data from the Zod schema.
       */
      parse: <ErrorType extends Error = DataError>(
        input: unknown,
        error?: AzParsingErrorHandler<ErrorType>,
      ): ReturnType<typeof parseZodSchema<SchemaType, ErrorType>> => {
        return parseZodSchema<SchemaType, ErrorType>(schema, input, error);
      },
      /**
       * An alternative function to zodSchema.parseAsync() that can be used to strictly parse asynchronous Zod schemas.
       *
       * @template ErrorType - The type of error to throw on invalid data.
       *
       * @param input - The data to parse.
       * @param onError - A custom error to throw on invalid data (defaults to `DataError`). May either be the error itself, or a function that returns the error or nothing. If nothing is returned, the default error is thrown instead.
       *
       * @throws {DataError} If the given data cannot be parsed according to the schema.
       *
       * @returns The parsed data from the Zod schema.
       */
      parseAsync: async <ErrorType extends Error = DataError>(
        input: unknown,
        error?: AzParsingErrorHandler<ErrorType>,
      ): ReturnType<typeof parseZodSchemaAsync<SchemaType, ErrorType>> => {
        return await parseZodSchemaAsync<SchemaType, ErrorType>(schema, input, error);
      },
    };
  },
};

export default az;
