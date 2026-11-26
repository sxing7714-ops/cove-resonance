const LOCAL_SOCKS_HOST = "127.0.0.1";
const LOCAL_SOCKS_PORT = 1080;
const NIM_SOCKS5_PROXY_TYPE = 6;

export type NimProxyOptions = {
  type: number;
  host: string;
  port: number;
  user: string;
  password: string;
};

export function getNimProxyOptions(
  env: NodeJS.ProcessEnv = process.env,
): NimProxyOptions | null {
  const sharedEgressEnabled = /^(1|true|yes)$/i.test(
    env.COVE_EGRESS_ENABLED?.trim() ?? "",
  );
  const nativeSdkProxyEnabled = /^(1|true|yes)$/i.test(
    env.COVE_NIM_SDK_PROXY_ENABLED?.trim() ?? "",
  );

  if (!sharedEgressEnabled || !nativeSdkProxyEnabled) {
    return null;
  }

  return {
    type: NIM_SOCKS5_PROXY_TYPE,
    host: LOCAL_SOCKS_HOST,
    port: LOCAL_SOCKS_PORT,
    user: "",
    password: "",
  };
}
