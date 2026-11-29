/**
 * Determines if a given value is contained within an array, in cases where the array may contain values from a type union so `.includes` by itself gives a type error.
 *
 * @param values - The array to search.
 * @param value - The value to look for.
 *
 * @returns `true` if the value was found in the array, and `false` if not.
 */
function isOneOf<ItemType>(values: ReadonlyArray<ItemType>, value: ItemType): boolean {
  return values.includes(value);
}

export default isOneOf;
