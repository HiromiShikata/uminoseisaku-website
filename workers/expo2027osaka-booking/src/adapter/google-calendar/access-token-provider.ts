import { InterviewCalendarAuthError } from "../../usecase/ports.ts";

export type AccessTokenProvider = {
  getAccessToken(): Promise<string>;
};

export class GoogleOAuthTokenError extends InterviewCalendarAuthError {
  constructor(readonly code: string) {
    super(code);
    this.message = `Google OAuth token refresh failed: ${code}`;
  }
}

export const isGoogleOAuthTokenError = (error: unknown): error is GoogleOAuthTokenError =>
  error instanceof GoogleOAuthTokenError;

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
      let response: Response;
      try {
        const fetchRequest = config.fetchFn;
        response = await fetchRequest(config.tokenEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            client_id: config.clientId,
            client_secret: config.clientSecret,
            refresh_token: config.refreshToken,
            grant_type: "refresh_token",
          }).toString(),
        });
      } catch {
        throw new GoogleOAuthTokenError("network_error");
      }
      let body: { access_token?: unknown; expires_in?: unknown; error?: unknown } = {};
      try {
        body = (await response.json()) as typeof body;
      } catch {
        if (!response.ok) throw new GoogleOAuthTokenError(`HTTP ${response.status}`);
      }
      if (!response.ok) {
        const code = typeof body.error === "string" && body.error.length > 0
          ? body.error
          : `HTTP ${response.status}`;
        throw new GoogleOAuthTokenError(code);
      }
      if (typeof body.access_token !== "string" || typeof body.expires_in !== "number") {
        throw new GoogleOAuthTokenError("invalid_token_response");
      }
      cached = {
        token: body.access_token,
        expiresAtEpochMilliseconds:
          config.nowEpochMilliseconds() + Math.max(0, body.expires_in * 1000 - refreshSafetyMilliseconds),
      };
      return cached.token;
    },
  };
};
