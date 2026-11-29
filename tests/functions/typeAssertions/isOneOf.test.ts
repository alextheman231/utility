import { describe, expect, test } from "vitest";

import { isOneOf } from "src/root";

describe("isOneOf", () => {
  test("Returns true if the item is present", () => {
    const array = [1, 2, 3, 4];
    expect(isOneOf(array, 4)).toBe(true);
  });
  test("Returns false if the item is not present", () => {
    const array = [1, 2, 3, 4];
    expect(isOneOf(array, 5)).toBe(false);
  });
  test("Narrows down the type in cases where .includes() does not", () => {
    const array = [1, 2, 3, 4] as const;
    // @ts-expect-error: The const array narrows down the type to be a union of `1 | 2 | 3 | 4`, and 5 is not included in the union so the type check fails.
    array.includes(5);
    // But `isOneOf` succeeds the type check because the type inference here adds `5` to the existing union of `1 | 2 | 3 | 4`.
    isOneOf(array, 5);

    // In cases where the search value is a broader type, it still succeeds because the type inference broadens the array type to the broader type (e.g. `number` in this case.)
    const searchNumber: number = 5;
    isOneOf(array, searchNumber);
  });
});
