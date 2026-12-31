import { describe, expect, it } from "vitest";
import { createRefreshTokenAccessTokenProvider } from "./access-token-provider.ts";

type FetchCall = { input: RequestInfo | URL; init?: RequestInit };

const createWorkerdCompatibleFetch = (
  responseFor: (call: FetchCall) => Response,
): { fetchFn: typeof fetch; calls: FetchCall[] } => {
  const calls: FetchCall[] = [];
  const fetchFn = async function (
    this: unknown,
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> {
    if (this !== undefined && this !== globalThis) {
      throw new TypeError("Illegal invocation: function called with incorrect this reference");
    }
    const call = { input, init };
    calls.push(call);
    return responseFor(call);
  } as typeof fetch;
  return { fetchFn, calls };
};

const tokenProviderWith = (
  fetchFn: typeof fetch,
  nowEpochMilliseconds: () => number,
) =>
  createRefreshTokenAccessTokenProvider({
    clientId: "client-id-for-test",
    clientSecret: "client-secret-for-test",
    refreshToken: "refresh-token-for-test",
    tokenEndpoint: "https://oauth.example.test/token",
    fetchFn,
    nowEpochMilliseconds,
  });

describe("refresh token access token provider", () => {
  it("requests a new token after the cached token expires", async () => {
    let nowEpochMilliseconds = 0;
    let issuedTokenNumber = 0;
    const { fetchFn, calls } = createWorkerdCompatibleFetch(() => {
      issuedTokenNumber += 1;
      return new Response(
        JSON.stringify({ access_token: `issued-token-${issuedTokenNumber}`, expires_in: 3600 }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });
    const provider = tokenProviderWith(fetchFn, () => nowEpochMilliseconds);

    await expect(provider.getAccessToken()).resolves.toBe("issued-token-1");
    await expect(provider.getAccessToken()).resolves.toBe("issued-token-1");
    expect(calls).toHaveLength(1);

    nowEpochMilliseconds = 3600 * 1000;
    await expect(provider.getAccessToken()).resolves.toBe("issued-token-2");
    expect(calls).toHaveLength(2);
  });

  it("reports invalid_grant without exposing any token value", async () => {
    const refreshToken = "refresh-token-that-must-not-appear-in-errors";
    const issuedToken = "issued-token-that-must-not-appear-in-errors";
    const { fetchFn } = createWorkerdCompatibleFetch(
      () => new Response(JSON.stringify({ error: "invalid_grant" }), { status: 400 }),
    );
    const provider = createRefreshTokenAccessTokenProvider({
      clientId: "client-id-for-test",
      clientSecret: "client-secret-for-test",
      refreshToken,
      tokenEndpoint: "https://oauth.example.test/token",
      fetchFn,
      nowEpochMilliseconds: () => 0,
    });

    const error = await provider.getAccessToken().catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain("invalid_grant");
    expect((error as Error).message).not.toContain(refreshToken);
    expect((error as Error).message).not.toContain(issuedToken);
  });

  it("reports invalid_grant from a 401 response without exposing credentials", async () => {
    const clientSecret = "client-secret-that-must-not-appear-in-errors";
    const refreshToken = "refresh-token-that-must-not-appear-in-errors";
    const { fetchFn } = createWorkerdCompatibleFetch(
      () => new Response(JSON.stringify({ error: "invalid_grant" }), { status: 401 }),
    );
    const provider = createRefreshTokenAccessTokenProvider({
      clientId: "client-id-for-test",
      clientSecret,
      refreshToken,
      tokenEndpoint: "https://oauth.example.test/token",
      fetchFn,
      nowEpochMilliseconds: () => 0,
    });

    const error = await provider.getAccessToken().catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain("invalid_grant");
    expect((error as Error).message).not.toContain(clientSecret);
    expect((error as Error).message).not.toContain(refreshToken);
  });
});
