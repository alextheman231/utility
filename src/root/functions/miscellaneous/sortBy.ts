import type { SortDirection } from "src/root/types/SortDirection";

import Decimal from "decimal.js";

import VersionNumber from "src/root/types/VersionNumber";

type SortFunction<ItemType> = (first: ItemType, second: ItemType) => number;

/**
 * Provides a function to pass to the `sort` or `toSorted` methods on arrays, which will allow those methods to sort the items by the chosen value in the chosen direction.
 *
 * @template ItemType - The type of each array item.
 * @template SortValue - The type of the value to sort by.
 *
 * @param selector - A function that takes the item and returns the value to sort by.
 * @param direction - The sort direction.
 *
 * @returns A function to pass into the `.sort()` or `.toSorted()` methods on arrays.
 */
function sortBy<ItemType, SortValue extends string | number | Date | VersionNumber | Decimal>(
  selector: (item: ItemType) => SortValue,
  direction: SortDirection = "asc",
): SortFunction<ItemType> {
  return (first, second) => {
    const firstValue: SortValue = selector(first);
    const secondValue: SortValue = selector(second);

    if (firstValue instanceof Date && secondValue instanceof Date) {
      const firstTime = firstValue.getTime();
      const secondTime = secondValue.getTime();

      return direction === "asc" ? firstTime - secondTime : secondTime - firstTime;
    }

    if (firstValue instanceof VersionNumber && secondValue instanceof VersionNumber) {
      if (direction === "asc") {
        return VersionNumber.compare(firstValue, secondValue);
      }
      return VersionNumber.compare(secondValue, firstValue);
    }

    if (firstValue instanceof Decimal && secondValue instanceof Decimal) {
      if (!firstValue.eq(secondValue)) {
        return direction === "asc"
          ? firstValue.lessThan(secondValue)
            ? -1
            : 1
          : firstValue.greaterThan(secondValue)
            ? -1
            : 1;
      }
    }

    if (firstValue < secondValue) {
      return direction === "asc" ? -1 : 1;
    }

    if (firstValue > secondValue) {
      return direction === "asc" ? 1 : -1;
    }

    return 0;
  };
}

export default sortBy;
