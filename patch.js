const fs = require('fs');
const content = fs.readFileSync('packages/opencode/src/util/abort.ts', 'utf8');
const newContent = content.replace('controller.abort()', 'controller.abort(signal.reason)');
fs.writeFileSync('packages/opencode/src/util/abort.ts', newContent);
