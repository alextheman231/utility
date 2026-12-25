import type CodeError from "src/root/types/CodeError";

import { normaliseIndents } from "src/root";

export interface ExpectErrorOptions<ErrorCode extends string = string> {
  expectedCode?: ErrorCode;
}

function checkCaughtError<
  ErrorCode extends string = string,
  ErrorType extends CodeError<ErrorCode> = CodeError<ErrorCode>,
>(
  error: unknown,
  check: (input: unknown) => input is ErrorType,
  options?: ExpectErrorOptions<ErrorCode>,
): ErrorType {
  if (check(error)) {
    if (options?.expectedCode && error.code !== options.expectedCode) {
      throw new Error(
        normaliseIndents`The error code on the thrown error does not match the expected error code.

          Expected: ${options.expectedCode}
          Received: ${error.code}
          `,
        { cause: error },
      );
    }

    return error;
  }

  throw error;
}

export default checkCaughtError;
