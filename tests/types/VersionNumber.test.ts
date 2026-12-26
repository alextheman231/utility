import { describe, expect, test } from "vitest";

import { assertNotNull, VersionType } from "src/root/functions";
import { DataError, PreReleaseType, VersionNumber } from "src/root/types";

describe("VersionNumber", () => {
  describe("constructor", () => {
    test('Gets the valid major, minor, and patch versions from a given string not prefixed "v"', () => {
      const version = new VersionNumber("1.2.3");
      expect(version.major).toBe(1);
      expect(version.minor).toBe(2);
      expect(version.patch).toBe(3);
    });
    test('Gets the valid major, minor, and patch versions from a given string prefixed "v"', () => {
      const version = new VersionNumber("v2.3.4");
      expect(version.major).toBe(2);
      expect(version.minor).toBe(3);
      expect(version.patch).toBe(4);
    });
    test("Gets the valid major, minor, and patch version from a tuple of three numbers", () => {
      const version = new VersionNumber([3, 6, 2]);
      expect(version.major).toBe(3);
      expect(version.minor).toBe(6);
      expect(version.patch).toBe(2);
    });
    test("Creates a new instance of VersionNumber if a VersionNumber was already passed in", () => {
      const version = new VersionNumber([2, 3, 4]);
      expect(version.major).toBe(2);
      expect(version.minor).toBe(3);
      expect(version.patch).toBe(4);

      const versionCopy = new VersionNumber(version);
      expect(versionCopy.major).toBe(2);
      expect(versionCopy.minor).toBe(3);
      expect(versionCopy.patch).toBe(4);

      expect(versionCopy).not.toBe(version);
    });
    test("Throws a DataError if the version string is not valid", () => {
      const error = DataError.expectError(() => {
        new VersionNumber("hello");
      });
      expect(error.code).toBe("INVALID_VERSION");
      expect(error.data.input).toBe("hello");
    });
    test.each<[string, Array<unknown>, string]>([
      ["does not contain numbers", ["hello", "there", "world"], "INTEGER_PARSING_ERROR"],
      ["contains too many numbers", [1, 2, 3, 4], "INVALID_LENGTH"],
      ["contains too few numbers", [1, 2], "INVALID_LENGTH"],
      ["contains negative numbers", [-1, -2, -3], "NEGATIVE_INPUTS"],
    ])("Fails when tuple %s", (_, tuple, code) => {
      const error = DataError.expectError(() => {
        // @ts-expect-error: We are testing what happens if the type system allows invalid inputs anyway.
        new VersionNumber(tuple);
      });
      expect(error.code).toBe(code);
    });
    test("Throws an error at runtime even for inputs not allowed by the type system", () => {
      const error = DataError.expectError(() => {
        // @ts-expect-error: We are testing what happens if the type system allows invalid inputs anyway.
        new VersionNumber(true);
      });
      expect(error.data.input).toBe(true);
      expect(error.code).toBe("INVALID_INPUT");
    });
    test.each<PreReleaseType>(Object.values(PreReleaseType))(
      "Accepts a %s version string",
      (type) => {
        const version = new VersionNumber(`v1.2.3-${type}.4`);

        expect(version.major).toBe(1);
        expect(version.minor).toBe(2);
        expect(version.patch).toBe(3);

        assertNotNull(version.preRelease);

        expect(version.preRelease.type).toBe(type);
        expect(version.preRelease.number).toBe(4);
      },
    );
    test.each<PreReleaseType>(Object.values(PreReleaseType))(
      "Accepts a %s pre-release tuple",
      (type) => {
        const version = new VersionNumber([1, 2, 3, type, 4]);

        expect(version.major).toBe(1);
        expect(version.minor).toBe(2);
        expect(version.patch).toBe(3);

        assertNotNull(version.preRelease);

        expect(version.preRelease.type).toBe(type);
        expect(version.preRelease.number).toBe(4);
      },
    );

    test.each<PreReleaseType>(Object.values(PreReleaseType))(
      "Accepts a %s pre-release VersionNumber instance",
      (type) => {
        const version = new VersionNumber(new VersionNumber([1, 2, 3, type, 4]));

        expect(version.major).toBe(1);
        expect(version.minor).toBe(2);
        expect(version.patch).toBe(3);

        assertNotNull(version.preRelease);

        expect(version.preRelease.type).toBe(type);
        expect(version.preRelease.number).toBe(4);
      },
    );
  });

  describe("VersionNumber.isEqual()", () => {
    test("Considers the same instance of VersionNumber to be equal", () => {
      const version = new VersionNumber([1, 2, 3]);
      expect(VersionNumber.isEqual(version, version)).toBe(true);
    });
    test("Considers two different instances with matching version numbers to be equal", () => {
      const firstVersion = new VersionNumber([1, 2, 3]);
      const secondVersion = new VersionNumber([1, 2, 3]);
      expect(VersionNumber.isEqual(firstVersion, secondVersion)).toBe(true);
      // Test the other way for commutativity
      expect(VersionNumber.isEqual(secondVersion, firstVersion)).toBe(true);
    });
    test("Considers differences instances that were initialised in different ways but resolve to the same version to be equal", () => {
      const versions = [
        new VersionNumber([1, 2, 3]),
        new VersionNumber("1.2.3"),
        new VersionNumber("v1.2.3"),
        new VersionNumber(new VersionNumber([1, 2, 3])),
      ];

      // Test all permutations
      for (const outerVersion of versions) {
        for (const innerVersion of versions) {
          expect(VersionNumber.isEqual(outerVersion, innerVersion)).toBe(true);
        }
      }
    });
    test("Considers two different instances that are actually different to be different", () => {
      const firstVersion = new VersionNumber([1, 2, 3]);
      const secondVersion = new VersionNumber([4, 5, 6]);

      expect(VersionNumber.isEqual(firstVersion, secondVersion)).toBe(false);
      expect(VersionNumber.isEqual(secondVersion, firstVersion)).toBe(false);
    });
    test("Considers two different instances with the same stable numbers and pre-release information to be the same", () => {
      const firstVersion = new VersionNumber([1, 2, 3, "alpha", 4]);
      const secondVersion = new VersionNumber([1, 2, 3, "alpha", 4]);

      expect(VersionNumber.isEqual(firstVersion, secondVersion)).toBe(true);
    });
    test("Considers two different instances with the same stable numbers but differing pre-release information to not be the same", () => {
      const firstPreReleaseVersion = new VersionNumber([1, 2, 3, "alpha", 4]);
      const secondPreReleaseVersion = new VersionNumber([1, 2, 3, "beta", 4]);
      const thirdPreReleaseVersion = new VersionNumber([1, 2, 3, "alpha", 5]);
      const stableVersion = new VersionNumber([1, 2, 3]);

      expect(VersionNumber.isEqual(firstPreReleaseVersion, secondPreReleaseVersion)).toBe(false);
      expect(VersionNumber.isEqual(firstPreReleaseVersion, thirdPreReleaseVersion)).toBe(false);
      expect(VersionNumber.isEqual(firstPreReleaseVersion, stableVersion)).toBe(false);
    });
    test("Can be used as an instance method", () => {
      const firstVersion = new VersionNumber([1, 2, 3]);
      const secondVersion = new VersionNumber([1, 2, 3]);
      const thirdVersion = new VersionNumber([4, 5, 6]);

      expect(firstVersion.isEqual(secondVersion)).toBe(true);
      expect(firstVersion.isEqual(thirdVersion)).toBe(false);
    });
  });

  describe(".toString()", () => {
    test('Returns the version string prefixed with "v"', () => {
      const version = new VersionNumber([1, 2, 3]);
      expect(version.toString()).toBe("v1.2.3");
    });
    test("Includes the pre-release version part if it exists", () => {
      const version = new VersionNumber([1, 2, 3, "alpha", 4]);
      expect(version.toString()).toBe("v1.2.3-alpha.4");
    });
    test("Implemented in a [Symbol.toPrimitive] method to allow it to nicely be coerced to the right string", () => {
      const version = new VersionNumber([1, 2, 3]);
      expect(`Version: ${version}`).toBe("Version: v1.2.3");
      expect("Version: " + version).toBe("Version: v1.2.3");
      expect(String(version)).toBe("v1.2.3");

      const error = DataError.expectError(() => {
        Number(new VersionNumber([1, 2, 3]));
      });
      expect(error.code).toBe("INVALID_COERCION");
      expect(error.message).toBe("VersionNumber cannot be coerced to a number type.");
    });
    test("Implemented in a .toJSON() method to allow it to nicely be coerced to the right string", () => {
      const version = new VersionNumber([1, 2, 3]);
      expect(JSON.stringify({ version })).toBe('{"version":"v1.2.3"}');
      expect(JSON.parse(JSON.stringify({ version })).version).toBe("v1.2.3");
    });
  });

  describe(".format()", () => {
    const version = new VersionNumber([1, 2, 3]);
    test("Returns the same thing as .toString() with no arguments", () => {
      expect(version.format()).toBe(version.toString());
    });
    describe.each<[boolean, string]>([
      [true, ""],
      [false, "v"],
    ])("With omitPrefix: %s", (omitPrefix, v) => {
      test("Omits the minor version from the resulting string if omitMinor: true", () => {
        expect(version.format({ omitPrefix, omitMinor: true })).toBe(`${v}1`);
      });
      test("Omits the patch version from the resulting string if omitPatch: true", () => {
        expect(version.format({ omitPrefix, omitPatch: true })).toBe(`${v}1.2`);
      });
      test("Does not allow omitPatch when omitMinor: true", () => {
        // @ts-expect-error: omitPatch is not allowed when omitMinor is true
        version.format({ omitPrefix, omitMinor: true, omitPatch: false });
      });

      const preReleaseVersion = new VersionNumber([1, 2, 3, "alpha", 4]);

      test("If there is pre-release information, don't omit it if not explicitly omitted", () => {
        expect(preReleaseVersion.format({ omitPrefix })).toBe(`${v}1.2.3-alpha.4`);
      });
      test("Omit the pre-release information if explicitly omitted", () => {
        expect(preReleaseVersion.format({ omitPrefix, omitPreRelease: true })).toBe(`${v}1.2.3`);
      });
    });
  });

  describe(".type", () => {
    test("Considers it a major version if minor and patch numbers are zero", () => {
      expect(new VersionNumber([1, 0, 0]).type).toBe(VersionType.MAJOR);
    });
    test("Considers it a minor version if only patch is zero", () => {
      expect(new VersionNumber([1, 2, 0]).type).toBe(VersionType.MINOR);
    });
    test("Considers it a patch version if no numbers are zero", () => {
      expect(new VersionNumber([1, 2, 3]).type).toBe(VersionType.PATCH);
    });
    test("Ignores zero major version", () => {
      expect(new VersionNumber([0, 1, 0]).type).toBe(VersionType.MINOR);
      expect(new VersionNumber([0, 1, 2]).type).toBe(VersionType.PATCH);
    });
    test("Considers it a pre-release version if there is a pre-release part", () => {
      expect(new VersionNumber([1, 2, 3, "alpha", 4]).type).toBe(VersionType.PRE_RELEASE);
    });
  });

  describe(".increment()", () => {
    const inputVersion = new VersionNumber([1, 2, 3, "alpha", 4]);

    test.each<[VersionType, VersionNumber]>([
      ["major", new VersionNumber([2, 0, 0])],
      ["minor", new VersionNumber([1, 3, 0])],
      ["patch", new VersionNumber([1, 2, 4])],
      ["pre-release", new VersionNumber([1, 2, 3, "alpha", 5])],
    ])("Increments the %s version", (versionType, expectedVersion) => {
      const calculatedVersion = inputVersion.increment(versionType);
      expect(VersionNumber.isEqual(calculatedVersion, expectedVersion)).toBe(true);
    });

    describe.each<number>([2, 1, 0, -1])("Increment amounts", (incrementAmount) => {
      test.each<[VersionType, VersionNumber]>([
        ["major", new VersionNumber([1 + incrementAmount, 0, 0])],
        ["minor", new VersionNumber([1, 2 + incrementAmount, 0])],
        ["patch", new VersionNumber([1, 2, 3 + incrementAmount])],
        ["pre-release", new VersionNumber([1, 2, 3, "alpha", 4 + incrementAmount])],
      ])(`Increments the %s version by ${incrementAmount}`, (versionType, expectedVersion) => {
        const calculatedVersion = inputVersion.increment(versionType, incrementAmount);
        expect(VersionNumber.isEqual(calculatedVersion, expectedVersion)).toBe(true);
      });
    });

    test.each<VersionType>(["major", "minor", "patch", "pre-release"])(
      "Does not allow negative versions when decrementing %s",
      (versionType) => {
        const incrementAmount = -5;
        const error = DataError.expectError(() => {
          inputVersion.increment(versionType, incrementAmount);
        });

        assertNotNull(inputVersion.preRelease);

        expect(error.data).toEqual({
          currentVersion: inputVersion.toString(),
          calculatedRawVersion: {
            major: `v${inputVersion.major + incrementAmount}.0.0`,
            minor: `v${inputVersion.major}.${inputVersion.minor + incrementAmount}.0`,
            patch: `v${inputVersion.major}.${inputVersion.minor}.${inputVersion.patch + incrementAmount}`,
            "pre-release": `v${inputVersion.major}.${inputVersion.minor}.${inputVersion.patch}-${inputVersion.preRelease.type}.${inputVersion.preRelease.number + incrementAmount}`,
          }[versionType],
          incrementAmount,
        });
        expect(error.code).toBe("NEGATIVE_VERSION");
      },
    );

    test.each<VersionType>(["major", "minor", "patch"])(
      "Discards pre-release information when incrementing by %s",
      (versionType) => {
        const version = new VersionNumber([1, 2, 3, "alpha", 4]);
        expect(version.increment(versionType).preRelease).toBeNull();
      },
    );

    test("Does not mutate the original version", () => {
      // Increment by major because I know for a fact that this will affect all numbers
      inputVersion.increment("major");
      expect(VersionNumber.isEqual(inputVersion, new VersionNumber([1, 2, 3, "alpha", 4]))).toBe(
        true,
      );
    });

    test("Returns a new reference in memory", () => {
      const newVersion = inputVersion.increment("major");
      expect(newVersion).not.toBe(inputVersion);
    });
  });

  describe(".preRelease.advance()", () => {
    test.each<[PreReleaseType, PreReleaseType]>([
      ["alpha", "beta"],
      ["beta", "next"],
      ["next", "rc"],
    ])("Increments %s to %s", (start, incremented) => {
      const initialVersion = new VersionNumber([1, 2, 3, start, 4]);
      assertNotNull(initialVersion.preRelease);
      expect(
        VersionNumber.isEqual(
          initialVersion.preRelease.advance(),
          new VersionNumber([1, 2, 3, incremented, 0]),
        ),
      ).toBe(true);
    });
    test("Increments rc to a stable release", () => {
      const initialVersion = new VersionNumber([1, 2, 3, "rc", 4]);
      assertNotNull(initialVersion.preRelease);
      expect(
        VersionNumber.isEqual(initialVersion.preRelease.advance(), new VersionNumber([1, 2, 3])),
      ).toBe(true);
      expect(initialVersion.preRelease.advance().preRelease).toBeNull();
    });
  });

  describe("VersionNumber.compare()", () => {
    test.each<[VersionNumber, VersionNumber]>([
      [new VersionNumber([2, 3, 4]), new VersionNumber([1, 2, 3])],
      [new VersionNumber([1, 3, 0]), new VersionNumber([1, 2, 3])],
      [new VersionNumber([1, 2, 4]), new VersionNumber([1, 2, 3])],
      [new VersionNumber([1, 2, 3]), new VersionNumber([1, 2, 3, "alpha", 4])],
      [new VersionNumber([1, 2, 3, "alpha", 4]), new VersionNumber([1, 2, 3, "alpha", 3])],
      [new VersionNumber([1, 2, 3, "beta", 4]), new VersionNumber([1, 2, 3, "beta", 3])],
      [new VersionNumber([1, 2, 3, "rc", 4]), new VersionNumber([1, 2, 3, "rc", 3])],
      [new VersionNumber([1, 2, 3, "rc", 4]), new VersionNumber([1, 2, 3, "next", 4])],
      [new VersionNumber([1, 2, 3, "rc", 4]), new VersionNumber([1, 2, 3, "beta", 4])],
      [new VersionNumber([1, 2, 3, "rc", 4]), new VersionNumber([1, 2, 3, "alpha", 4])],
      [new VersionNumber([1, 2, 3, "next", 4]), new VersionNumber([1, 2, 3, "beta", 4])],
      [new VersionNumber([1, 2, 3, "next", 4]), new VersionNumber([1, 2, 3, "alpha", 4])],
      [new VersionNumber([1, 2, 3, "beta", 4]), new VersionNumber([1, 2, 3, "alpha", 4])],
    ])(
      "Returns 1 if the first version number is greater than the second (%s is greater than %s)",
      (first, second) => {
        expect(VersionNumber.compare(first, second)).toBe(1);
      },
    );
    test.each<[VersionNumber, VersionNumber]>([
      [new VersionNumber([1, 2, 3]), new VersionNumber([2, 3, 4])],
      [new VersionNumber([1, 2, 3]), new VersionNumber([1, 3, 0])],
      [new VersionNumber([1, 2, 3]), new VersionNumber([1, 2, 4])],
      [new VersionNumber([1, 2, 3, "alpha", 3]), new VersionNumber([1, 2, 3, "alpha", 4])],
      [new VersionNumber([1, 2, 3, "beta", 3]), new VersionNumber([1, 2, 3, "beta", 4])],
      [new VersionNumber([1, 2, 3, "rc", 3]), new VersionNumber([1, 2, 3, "rc", 4])],
      [new VersionNumber([1, 2, 3, "next", 4]), new VersionNumber([1, 2, 3, "rc", 4])],
      [new VersionNumber([1, 2, 3, "beta", 4]), new VersionNumber([1, 2, 3, "rc", 4])],
      [new VersionNumber([1, 2, 3, "alpha", 4]), new VersionNumber([1, 2, 3, "rc", 4])],
      [new VersionNumber([1, 2, 3, "beta", 4]), new VersionNumber([1, 2, 3, "next", 4])],
      [new VersionNumber([1, 2, 3, "alpha", 4]), new VersionNumber([1, 2, 3, "next", 4])],
      [new VersionNumber([1, 2, 3, "alpha", 4]), new VersionNumber([1, 2, 3, "beta", 4])],
    ])(
      "Returns -1 if the first version number is less than the second (%s is less than %s)",
      (first, second) => {
        expect(VersionNumber.compare(first, second)).toBe(-1);
      },
    );
    test("Returns 0 if the two version numbers are equal", () => {
      expect(
        VersionNumber.compare(new VersionNumber([1, 2, 3]), new VersionNumber([1, 2, 3])),
      ).toBe(0);
    });
  });
});
