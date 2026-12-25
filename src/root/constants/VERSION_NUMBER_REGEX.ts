import { PreReleaseType } from "src/root/types/PreReleaseType";

export const VERSION_NUMBER_REGEX_PATTERN = String.raw`(?:v)?(?<major>0|[1-9]\d*)\.(?<minor>0|[1-9]\d*)\.(?<patch>0|[1-9]\d*)(?:-(?<preReleaseType>${Object.values(PreReleaseType).join("|")})\.(?<preReleaseNumber>0|[1-9]\d*))?`;

const VERSION_NUMBER_REGEX: RegExp = RegExp(`^${VERSION_NUMBER_REGEX_PATTERN}$`);

export default VERSION_NUMBER_REGEX;
