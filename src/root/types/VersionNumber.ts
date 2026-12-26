import z from "zod";

import { VERSION_NUMBER_REGEX } from "src/root/constants";
import {
  assertNotUndefined,
  normaliseIndents,
  parseIntStrict,
  VersionType,
} from "src/root/functions";
import DataError from "src/root/types/DataError";
import { preReleaseOrder, PreReleaseType } from "src/root/types/PreReleaseType";
import { az } from "src/root/zod";

/**
 * Options to apply to the stringification of the version number.
 *
 * @category Class Options
 */
export interface FormatOptionsBase {
  /** Whether you want to omit the "v" prefix or not (defaults to false). */
  omitPrefix?: boolean;
}

export interface FormatOptionsIncludeMinorIncludePatch extends FormatOptionsBase {
  /** Whether you want to omit the minor version or not. */
  omitMinor?: false;
  /** Whether you want to omit the patch version or not. */
  omitPatch?: false;
  /** Whether you want to omit the pre-release information or not. */
  omitPreRelease?: boolean;
}

export interface FormatOptionsIncludeMinorOmitPatch extends FormatOptionsBase {
  /** Whether you want to omit the minor version or not */
  omitMinor?: false;
  /** Whether you want to omit the patch version or not. */
  omitPatch: true;
  /** Whether you want to omit the pre-release information or not. */
  omitPreRelease?: never;
}

export interface FormatOptionsOmitMinor extends FormatOptionsBase {
  /** Whether you want to omit the minor version or not */
  omitMinor: true;
  /** Whether you want to omit the patch version or not. */
  omitPatch?: never;
  /** Whether you want to omit the pre-release information or not. */
  omitPreRelease?: never;
}

export type FormatStringOptions =
  | FormatOptionsIncludeMinorIncludePatch
  | FormatOptionsIncludeMinorOmitPatch
  | FormatOptionsOmitMinor;

export interface PreReleaseData {
  type: PreReleaseType;
  number: number;
}

export interface StableReleaseData {
  major: number;
  minor: number;
  patch: number;
}

class PreReleaseDataClass {
  /** The pre-release type. Can be one of `alpha`, `beta`, `next`, or `rc`. */
  public readonly type: PreReleaseType;
  /** The pre-release number. */
  public readonly number: number;

  readonly #major: number;
  readonly #minor: number;
  readonly #patch: number;

  public constructor({ major, minor, patch }: StableReleaseData, { type, number }: PreReleaseData) {
    this.#major = major;
    this.#minor = minor;
    this.#patch = patch;

    this.type = type;
    this.number = number;
  }

  /**
   * Advances the pre-release version type, according to the following:
   *
   * - `alpha` gets advanced to `beta`.
   * - `beta` gets advanced to `rc`.
   * - `rc` gets advanced to `patch`, and is therefore considered stable.
   *
   * @returns A new `VersionNumber` instance with the advancement applied.
   */
  public advance(): VersionNumber {
    switch (this.type) {
      case "alpha": {
        return new VersionNumber([this.#major, this.#minor, this.#patch, "beta", 0]);
      }
      case "beta": {
        return new VersionNumber([this.#major, this.#minor, this.#patch, "next", 0]);
      }
      case "next": {
        return new VersionNumber([this.#major, this.#minor, this.#patch, "rc", 0]);
      }
      case "rc": {
        return new VersionNumber([this.#major, this.#minor, this.#patch]);
      }
      default: {
        throw this.type satisfies never;
      }
    }
  }
}

/**
 * Represents a software version number, considered to be made up of a major, minor, and patch part.
 *
 * @category Types
 */
class VersionNumber {
  private static readonly NON_NEGATIVE_TUPLE_ERROR =
    "Input array must be a tuple of three non-negative integers, along with an optional pre-release type and number as the respective fourth and fifth items.";

  /** The major number. Increments when a feature is removed or changed in a way that is not backwards-compatible with the previous release. */
  public readonly major: number = 0;
  /** The minor number. Increments when a new feature is added/deprecated and is expected to be backwards-compatible with the previous release. */
  public readonly minor: number = 0;
  /** The patch number. Increments when the next release is fixing a bug or doing a small refactor that should not be noticeable in practice. */
  public readonly patch: number = 0;
  /** The pre-release data if it is a pre-release. If there is no pre-release data this will be `null`. */
  public readonly preRelease: PreReleaseDataClass | null = null;

  /**
   * @param input - The input to create a new instance of `VersionNumber` from.
   */
  public constructor(
    input:
      | string
      | [number, number, number]
      | [number, number, number, PreReleaseType, number]
      | VersionNumber,
  ) {
    if (input instanceof VersionNumber) {
      this.major = input.major;
      this.minor = input.minor;
      this.patch = input.patch;
      this.preRelease = input.preRelease;
    } else if (typeof input === "string") {
      const result = VERSION_NUMBER_REGEX.exec(input);

      if (result === null) {
        throw new DataError(
          { input },
          "INVALID_VERSION",
          `"${input}" is not a valid version number. Version numbers must be of the format "X.Y.Z", "vX.Y.Z", "X.Y.Z-(${Object.values(PreReleaseType).join("|")}).A", or "vX.Y.Z-(${Object.values(PreReleaseType).join("|")}).A" where X, Y, Z, and A are non-negative integers.`,
        );
      }

      assertNotUndefined(result.groups);

      const { major, minor, patch, preReleaseType, preReleaseNumber } = result.groups;

      this.major = parseIntStrict(major);
      this.minor = parseIntStrict(minor);
      this.patch = parseIntStrict(patch);

      if ((preReleaseType && !preReleaseNumber) || (preReleaseNumber && !preReleaseType)) {
        throw new DataError(
          { input },
          "INVALID_PRE_RELEASE_DATA",
          "If it is a pre-release version, both the pre-release type and pre-release number must be present.",
        );
      }

      if (preReleaseNumber && preReleaseType) {
        this.preRelease = new PreReleaseDataClass(this, {
          type: az.with(z.enum(PreReleaseType)).parse(preReleaseType),
          number: parseIntStrict(preReleaseNumber),
        });
      }
    } else if (Array.isArray(input)) {
      function parseVersionNumberPart(rawNumber: unknown): number {
        return az.with(z.int().nonnegative()).parse(rawNumber, (error) => {
          if (
            error.issues
              .map((issue) => {
                return issue.code;
              })
              .includes("too_small")
          ) {
            return new DataError(
              { input },
              "NEGATIVE_INPUTS",
              VersionNumber.NON_NEGATIVE_TUPLE_ERROR,
            );
          } else {
            return new DataError(
              { input },
              "INTEGER_PARSING_ERROR",
              VersionNumber.NON_NEGATIVE_TUPLE_ERROR,
            );
          }
        });
      }

      if (input.length === 3) {
        const [major, minor, patch] = input.map(parseVersionNumberPart);
        this.major = major;
        this.minor = minor;
        this.patch = patch;
      } else if (input.length === 5) {
        const [rawMajor, rawMinor, rawPatch, rawPreReleaseType, rawPreReleaseNumber] = input;

        this.major = parseVersionNumberPart(rawMajor);
        this.minor = parseVersionNumberPart(rawMinor);
        this.patch = parseVersionNumberPart(rawPatch);
        this.preRelease = new PreReleaseDataClass(this, {
          type: az.with(z.enum(PreReleaseType)).parse(rawPreReleaseType),
          number: parseVersionNumberPart(rawPreReleaseNumber),
        });
      } else {
        throw new DataError({ input }, "INVALID_LENGTH", VersionNumber.NON_NEGATIVE_TUPLE_ERROR);
      }
    } else {
      throw new DataError(
        { input },
        "INVALID_INPUT",
        normaliseIndents`
        The provided input can not be parsed into a valid version number.
        Expected one of the following:
         - A string of format \`X.Y.Z\`.
         - A string of format \`vX.Y.Z\`.
         - A string of format \`vX.Y.Z-(${Object.values(PreReleaseType).join("|")}).A\`, not including the brackets.
         - A tuple of three numbers.
         - A tuple of three numbers, followed by a pre-release type and pre-release number.
         - Another \`VersionNumber\` instance.
      `,
      );
    }
  }

  /**
   * Gets the current version type of the current instance of `VersionNumber`.
   *
   * @returns Either `"major"`, `"minor"`, or `"patch"`, depending on the version type.
   */
  public get type(): VersionType {
    if (this.preRelease !== null) {
      return VersionType.PRE_RELEASE;
    }
    if (this.minor === 0 && this.patch === 0) {
      return VersionType.MAJOR;
    }
    if (this.patch === 0) {
      return VersionType.MINOR;
    }
    return VersionType.PATCH;
  }

  private static formatString(input: string, options?: { omitPrefix?: boolean }) {
    if (options?.omitPrefix) {
      return input.startsWith("v") ? input.slice(1) : input;
    }
    return input.startsWith("v") ? input : `v${input}`;
  }

  /**
   * Compares two given `VersionNumber` instances depending on order.
   *
   * @param first - The first version number to compare.
   * @param second - The second version number to compare.
   *
   * @returns 0 if the version numbers are equal, 1 if the first version number is bigger than the second, and -1 if the first version number is smaller than the second.
   */
  public static compare(first: VersionNumber, second: VersionNumber): number {
    if (first.major > second.major) {
      return 1;
    } else if (first.major < second.major) {
      return -1;
    }

    if (first.minor > second.minor) {
      return 1;
    } else if (first.minor < second.minor) {
      return -1;
    }

    if (first.patch > second.patch) {
      return 1;
    } else if (first.patch < second.patch) {
      return -1;
    }

    if (first.preRelease === null && second.preRelease !== null) {
      return 1;
    } else if (first.preRelease !== null && second.preRelease === null) {
      return -1;
    } else if (first.preRelease !== null && second.preRelease !== null) {
      if (preReleaseOrder[first.preRelease.type] === preReleaseOrder[second.preRelease.type]) {
        if (first.preRelease.number > second.preRelease.number) {
          return 1;
        } else if (first.preRelease.number < second.preRelease.number) {
          return -1;
        }
      } else if (preReleaseOrder[first.preRelease.type] > preReleaseOrder[second.preRelease.type]) {
        return 1;
      } else if (preReleaseOrder[first.preRelease.type] < preReleaseOrder[second.preRelease.type]) {
        return -1;
      }
    }

    // All parts are the same.
    return 0;
  }
  /**
   * Checks if the provided version numbers have the exact same major, minor, and patch numbers, and pre-release information.
   *
   * @param first - The first version number to compare.
   * @param second - The second version number to compare.
   *
   * @returns `true` if the provided version numbers have exactly the same major, minor, and patch numbers, and returns `false` otherwise.
   */
  public static isEqual(first: VersionNumber, second: VersionNumber): boolean {
    return VersionNumber.compare(first, second) === 0;
  }

  /**
   * Checks if the provided version number has the exact same major, minor, and patch numbers, and pre-release information as the current instance.
   *
   * @param comparator - The `VersionNumber` to compare against.
   *
   * @returns `true` if the provided version numbers have exactly the same major, minor, and patch numbers, and returns `false` otherwise.
   */
  public isEqual(comparator: VersionNumber): boolean {
    return VersionNumber.isEqual(this, comparator);
  }

  /**
   * Get a formatted string representation of the current version number
   *
   * @param options - Options to apply to the string formatting.
   *
   * @returns A formatted string representation of the current version number with the options applied.
   */
  public format(options?: FormatStringOptions): string {
    let baseOutput = `${this.major}`;

    if (!options?.omitMinor) {
      baseOutput += `.${this.minor}`;
      if (!options?.omitPatch) {
        baseOutput += `.${this.patch}`;
        if (!options?.omitPreRelease && this.preRelease !== null) {
          baseOutput += `-${this.preRelease.type}.${this.preRelease.number}`;
        }
      }
    }

    return VersionNumber.formatString(baseOutput, { omitPrefix: options?.omitPrefix });
  }
  /**
   * Increments the current version number by the given increment type, returning the result as a new reference in memory.
   *
   * @param incrementType - The type of increment. Can be one of the following:
   * - `"major"`: Change the major version `v1.2.3` → `v2.0.0`
   * - `"minor"`: Change the minor version `v1.2.3` → `v1.3.0`
   * - `"patch"`: Change the patch version `v1.2.3` → `v1.2.4`
   * @param incrementAmount - The amount to increment by (defaults to 1).
   *
   * @returns A new instance of `VersionNumber` with the increment applied.
   */
  public increment(incrementType: VersionType, incrementAmount: number = 1): VersionNumber {
    const incrementBy = az.with(z.int()).parse(incrementAmount);

    try {
      switch (incrementType) {
        case "major": {
          return new VersionNumber([this.major + incrementBy, 0, 0]);
        }
        case "minor": {
          return new VersionNumber([this.major, this.minor + incrementBy, 0]);
        }
        case "patch": {
          return new VersionNumber([this.major, this.minor, this.patch + incrementBy]);
        }
        case "pre-release": {
          if (this.preRelease === null) {
            throw new DataError(
              { currentVersion: this.toString() },
              "NOT_PRE_RELEASE",
              "Cannot increment the pre-release number because this is not a pre-release version.",
            );
          }
          return new VersionNumber([
            this.major,
            this.minor,
            this.patch,
            this.preRelease.type,
            this.preRelease.number + incrementBy,
          ]);
        }
        default: {
          throw incrementType satisfies never;
        }
      }
    } catch (error) {
      if (
        DataError.checkWithCode<
          { input: [number, number, number] | [number, number, number, PreReleaseType, number] },
          "NEGATIVE_INPUTS"
        >(error, "NEGATIVE_INPUTS")
      ) {
        throw new DataError(
          {
            currentVersion: this.toString(),
            calculatedRawVersion: `v${error.data.input.length === 3 ? error.data.input.join(".") : `${error.data.input[0]}.${error.data.input[1]}.${error.data.input[2]}-${error.data.input[3]}.${error.data.input[4]}`}`,
            incrementAmount,
          },
          "NEGATIVE_VERSION",
          "Cannot apply this increment amount as it would lead to a negative version number.",
        );
      } else {
        throw error;
      }
    }
  }
  /**
   * Checks if the current `VersionNumber` instance is bigger than the input `VersionNumber`.
   *
   * @param comparator - The `VersionNumber` to compare against.
   *
   * @returns `true` if the instance is bigger than the input, and `false` otherwise
   */
  public isGreaterThan(comparator: VersionNumber): boolean {
    return VersionNumber.compare(this, comparator) === 1;
  }
  /**
   * Checks if the current `VersionNumber` instance is smaller than the input `VersionNumber`.
   *
   * @param comparator - The `VersionNumber` to compare against.
   *
   * @returns `true` if the instance is smaller than the input, and `false` otherwise
   */
  public isLessThan(comparator: VersionNumber): boolean {
    return VersionNumber.compare(this, comparator) === -1;
  }
  /**
   * Ensures that the VersionNumber behaves correctly when attempted to be coerced to a string.
   *
   * @param hint - Not used as of now, but generally used to help with numeric coercion, I think (which we most likely do not need for version numbers).
   *
   * @returns A stringified representation of the current version number, prefixed with `v`.
   */
  public [Symbol.toPrimitive](hint: "default" | "string" | "number"): string {
    if (hint === "number") {
      throw new DataError(
        { thisVersion: this.toString() },
        "INVALID_COERCION",
        "VersionNumber cannot be coerced to a number type.",
      );
    }
    return this.toString();
  }
  /**
   * Ensures that the VersionNumber behaves correctly when attempted to be converted to JSON.
   *
   * @returns A stringified representation of the current version number, prefixed with `v`.
   */
  public toJSON(): string {
    return this.toString();
  }
  /**
   * Get a string representation of the current version number.
   *
   * @returns A stringified representation of the current version number with the prefix.
   */
  public toString(): string {
    const rawString =
      this.preRelease === null
        ? `${this.major}.${this.minor}.${this.patch}`
        : `${this.major}.${this.minor}.${this.patch}-${this.preRelease.type}.${this.preRelease.number}`;
    return VersionNumber.formatString(rawString, { omitPrefix: false });
  }
}

export const zodVersionNumber: z.ZodType<VersionNumber> = z
  .union([
    z.string(),
    z.tuple([z.number(), z.number(), z.number()]),
    z.tuple([z.number(), z.number(), z.number(), z.enum(PreReleaseType), z.number()]),
    z.instanceof(VersionNumber),
  ])
  .transform((rawVersionNumber) => {
    return new VersionNumber(rawVersionNumber);
  });

export default VersionNumber;
