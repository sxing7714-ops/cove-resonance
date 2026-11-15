import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const dockerfileUrl = new URL("../Dockerfile", import.meta.url);
const entrypointUrl = new URL("../docker/entrypoint.sh", import.meta.url);

test("Docker runtime installs and invokes the shared-egress entrypoint", async () => {
  const dockerfile = await readFile(dockerfileUrl, "utf8");

  assert.match(dockerfile, /proxychains4 shadowsocks-libev/);
  assert.match(dockerfile, /setcap -r \/usr\/bin\/ss-local/);
  assert.match(dockerfile, /ENTRYPOINT \["\/usr\/local\/bin\/cove-entrypoint"\]/);
  assert.match(dockerfile, /CMD \["node", "dist\/src\/server\.js"\]/);
});

test("shared egress is opt-in and keeps its secret out of arguments and logs", async () => {
  const script = await readFile(entrypointUrl, "utf8");

  assert.match(script, /COVE_EGRESS_ENABLED/);
  assert.match(script, /exec "\$@"/);
  assert.match(script, /umask 077/);
  assert.match(script, /password: process\.env\.COVE_EGRESS_PASSWORD/);
  assert.match(script, /rm -f "\$ss_config"/);
  assert.match(script, /proxy_dns/);
  assert.match(script, /exec proxychains4 -q -f "\$proxychains_config" "\$@"/);

  assert.doesNotMatch(script, /ss-local[^\n]*COVE_EGRESS_PASSWORD/);
  assert.doesNotMatch(script, /echo[^\n]*COVE_EGRESS_PASSWORD/);
});
