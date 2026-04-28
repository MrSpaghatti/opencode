import { readFileSync, writeFileSync } from "fs";

const path = "packages/opencode/src/util/abort.ts";
let content = readFileSync(path, "utf-8");

content = content.replace(
  /controller\.abort\(\)/g,
  "controller.abort(signal.reason)"
);

content = content.replace(
  /controller\.abort\(signal\.reason\)\n      break/g,
  "controller.abort(signal.reason)\n      break" // It was already correct from previous iteration but let's be careful. Actually wait, let's just use sed or regex replacement.
);

writeFileSync(path, content);
