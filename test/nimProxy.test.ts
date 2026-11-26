import assert from "node:assert/strict";
import test from "node:test";
import { getNimProxyOptions } from "../src/netease/nimProxy.js";

test("native NIM SDK proxy is disabled unless explicitly enabled", () => {
  assert.equal(getNimProxyOptions({ COVE_EGRESS_ENABLED: "false" }), null);
  assert.equal(getNimProxyOptions({ COVE_EGRESS_ENABLED: "true" }), null);
  assert.equal(getNimProxyOptions({
    COVE_EGRESS_ENABLED: "false",
    COVE_NIM_SDK_PROXY_ENABLED: "true",
  }), null);
  assert.equal(getNimProxyOptions({}), null);
});

test("native NIM SDK proxy can be enabled explicitly on shared egress", () => {
  assert.deepEqual(getNimProxyOptions({
    COVE_EGRESS_ENABLED: "true",
    COVE_NIM_SDK_PROXY_ENABLED: "true",
  }), {
    type: 6,
    host: "127.0.0.1",
    port: 1080,
    user: "",
    password: "",
  });
});
