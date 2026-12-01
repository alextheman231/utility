import type { ExpectErrorOptions } from "src/v6/checkCaughtError";

import { containsKeys } from "src/root/functions";
import checkCaughtError from "src/v6/checkCaughtError";

export interface CodeErrorStatic<ErrorCode extends string = string> {
  name: string;
  check(input: unknown): input is CodeError<ErrorCode>;
}

/**
 * Represents errors that can be described using a standardised error code, and a human-readable error message.
 *
 * @category Types
 *
 * @template ErrorCode The type of the standardised error code.
 */
class CodeError<ErrorCode extends string = string> extends Error {
  public code: ErrorCode;

  /**
   * @param code - A standardised code (e.g. UNEXPECTED_DATA).
   * @param message  - A human-readable error message (e.g. The data provided is invalid).
   * @param options - Extra options to pass to super Error constructor.
   */
  public constructor(
    code: ErrorCode,
    message: string = "Something went wrong.",
    options?: ErrorOptions,
  ) {
    super(message, options);

    this.name = new.target.name;
    this.code = code;

    Object.defineProperty(this, "message", { enumerable: true });
    Object.setPrototypeOf(this, new.target.prototype);
  }

  /**
   * Checks whether the given input may have been caused by a CodeError.
   *
   * @param input - The input to check.
   *
   * @returns `true` if the input is a CodeError, and `false` otherwise. The type of the input will also be narrowed down to CodeError if `true`.
   */
  public static check(input: unknown): input is CodeError {
    if (input instanceof CodeError) {
      return true;
    }

    return (
      containsKeys(input, ["message", "code"]) &&
      typeof input.message === "string" &&
      typeof input.code === "string"
    );
  }
  /**
   * Check a `CodeError` against its error code
   *
   * This will also automatically narrow down the type of the input to be `CodeError`, with its error code properly typed if this function returns true.
   *
   * @template ErrorCode The type of the error code
   *
   * @param input - The input to check.
   * @param code - The expected code of the resulting error.
   *
   * @returns `true` if the error code matches the expected code, and `false` otherwise. The type of the input will also be narrowed down to CodeError, and its code will be narrowed to the expected code's type if the function returns `true`.
   */
  public static checkWithCode<ErrorCode extends string = string>(
    input: unknown,
    code: ErrorCode,
  ): input is CodeError<ErrorCode> {
    return this.check(input) && input.code === code;
  }
  /**
   * Gets the thrown `CodeError` from a given function if one was thrown, and re-throws any other errors, or throws a default `CodeError` if no error thrown.
   *
   * @param errorFunction - The function expected to throw the error.
   * @param options - Extra options to apply.
   *
   * @throws {Error} Any other errors thrown by the `errorFunction` that are not a `CodeError`.
   * @throws {Error} If no `CodeError` was thrown by the `errorFunction`
   *
   * @returns The `CodeError` that was thrown by the `errorFunction`
   */
  public static expectError<ErrorCode extends string = string>(
    this: CodeErrorStatic<ErrorCode>,
    errorFunction: () => unknown,
    options?: ExpectErrorOptions<ErrorCode>,
  ): CodeError<ErrorCode> {
    try {
      errorFunction();
    } catch (error) {
      return checkCaughtError(
        error,
        (input) => {
          return this.check(input);
        },
        options,
      );
    }
    throw new Error(`Expected a ${this.name} to be thrown but none was thrown`);
  }
  /**
   * Gets the thrown `CodeError` from a given asynchronous function if one was thrown, and re-throws any other errors, or throws a default `CodeError` if no error thrown.
   *
   * @param errorFunction - The function expected to throw the error.
   * @param options - Extra options to apply.
   *
   * @throws {Error} Any other errors thrown by the `errorFunction` that are not a `CodeError`.
   * @throws {Error} If no `CodeError` was thrown by the `errorFunction`
   *
   * @returns The `CodeError` that was thrown by the `errorFunction`
   */
  public static async expectErrorAsync<ErrorCode extends string = string>(
    this: CodeErrorStatic<ErrorCode>,
    errorFunction: () => Promise<unknown>,
    options?: ExpectErrorOptions<ErrorCode>,
  ): Promise<CodeError<ErrorCode>> {
    try {
      await errorFunction();
    } catch (error) {
      return checkCaughtError(
        error,
        (input) => {
          return this.check(input);
        },
        options,
      );
    }
    throw new Error(`Expected a ${this.name} to be thrown but none was thrown`);
  }

  /**
   * Converts the `CodeError` instance to a serialised JSON payload.
   *
   * @returns A JSON serialised version of the current `CodeError` instance.
   */
  public toJSON(): Omit<CodeError<ErrorCode>, "toJSON" | "name"> {
    return {
      code: this.code,
      message: this.message,
    };
  }
}

export default CodeError;
