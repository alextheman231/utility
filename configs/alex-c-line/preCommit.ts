import type { PreCommitConfig } from "alex-c-line/configs";

const preCommitConfig: PreCommitConfig = {
  packageManager: "pnpm",
  steps: ["build", "format", "lint", "test"],
};

export default preCommitConfig;
