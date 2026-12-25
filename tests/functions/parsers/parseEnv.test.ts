import type { Env } from "src/root/functions/parsers/parseEnv";

import { describe, expect, test } from "vitest";

import parseEnv from "src/root/functions/parsers/parseEnv";
import DataError from "src/root/types/DataError";

describe("parseEnv", () => {
  test("Is successful when input is a valid environment", () => {
    const testInput: Env = "test";
    expect(parseEnv(testInput)).toBe("test");

    const developmentInput: Env = "development";
    expect(parseEnv(developmentInput)).toBe("development");

    const productionInput: Env = "production";
    expect(parseEnv(productionInput)).toBe("production");
  });
  test("Throws an error when input is not a valid environment", () => {
    const error = DataError.expectError(() => {
      parseEnv("Invalid env");
    });

    expect(error.data.input).toBe("Invalid env");
    expect(error.code).toBe("INVALID_ENV");
    expect(error.message).toBe(
      "The provided environment type must be one of `test | development | production`",
    );
  });
});
