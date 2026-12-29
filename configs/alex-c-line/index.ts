import type { AlexCLineConfig } from "alex-c-line/configs";

import preCommitConfig from "configs/alex-c-line/preCommit";
import pullRequestTemplateConfig from "configs/alex-c-line/pullRequestTemplate";

const alexCLineConfig: AlexCLineConfig = {
  preCommit: preCommitConfig,
  template: {
    pullRequest: pullRequestTemplateConfig,
  },
};

export default alexCLineConfig;
