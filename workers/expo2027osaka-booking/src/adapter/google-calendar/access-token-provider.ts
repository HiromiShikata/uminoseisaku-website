export type AccessTokenProvider = {
  getAccessToken(): Promise<string>;
};

export const createEnvironmentAccessTokenProvider = (
  accessToken: string,
): AccessTokenProvider => ({
  getAccessToken: async () => {
    if (accessToken.length === 0) throw new Error("GOOGLE_ACCESS_TOKEN is empty");
    return accessToken;
  },
});

export type RefreshTokenConfig = {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  tokenEndpoint: string;
  fetchFn: typeof fetch;
  nowEpochMilliseconds: () => number;
};

const refreshSafetyMilliseconds = 60 * 1000;

export const createRefreshTokenAccessTokenProvider = (
  config: RefreshTokenConfig,
): AccessTokenProvider => {
  let cached: { token: string; expiresAtEpochMilliseconds: number } | null = null;
  return {
    getAccessToken: async () => {
      if (cached !== null && cached.expiresAtEpochMilliseconds > config.nowEpochMilliseconds()) {
        return cached.token;
      }
      const response = await config.fetchFn(config.tokenEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: config.clientId,
          client_secret: config.clientSecret,
          refresh_token: config.refreshToken,
          grant_type: "refresh_token",
        }).toString(),
      });
      if (!response.ok) {
        throw new Error(`token refresh failed with HTTP ${response.status}`);
      }
      const body = (await response.json()) as { access_token?: unknown; expires_in?: unknown };
      if (typeof body.access_token !== "string" || typeof body.expires_in !== "number") {
        throw new Error("token refresh response has no access_token");
      }
      cached = {
        token: body.access_token,
        expiresAtEpochMilliseconds:
          config.nowEpochMilliseconds() + body.expires_in * 1000 - refreshSafetyMilliseconds,
      };
      return cached.token;
    },
  };
};
