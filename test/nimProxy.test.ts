import assert from "node:assert/strict";
import test from "node:test";
import { getNimProxyOptions } from "../src/netease/nimProxy.js";

test("native NIM proxy is disabled with shared egress off", () => {
  assert.equal(getNimProxyOptions({ COVE_EGRESS_ENABLED: "false" }), null);
  assert.equal(getNimProxyOptions({}), null);
});

test("native NIM uses the local shared-egress SOCKS5 endpoint", () => {
  assert.deepEqual(getNimProxyOptions({ COVE_EGRESS_ENABLED: "true" }), {
    type: 6,
    host: "127.0.0.1",
    port: 1080,
    user: "",
    password: "",
  });
});
