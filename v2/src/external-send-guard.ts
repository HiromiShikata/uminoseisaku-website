import dns from "node:dns";
import net from "node:net";

type SocketConnectArguments = Parameters<net.Socket["connect"]>;

const originalFetch = globalThis.fetch;
const originalDnsLookup = dns.lookup;
const originalSocketConnect = net.Socket.prototype.connect;

function isLoopbackHostname(hostname: string): boolean {
  const normalizedHostname = hostname
    .toLowerCase()
    .replace(/^\[|\]$/g, "")
    .replace(/\.$/, "");
  if (normalizedHostname === "localhost" || normalizedHostname === "::1")
    return true;
  const ipv4Parts = normalizedHostname.split(".");
  return (
    ipv4Parts.length === 4 &&
    ipv4Parts[0] === "127" &&
    ipv4Parts
      .slice(1)
      .every((part) => /^\d+$/.test(part) && Number(part) <= 255)
  );
}

function getHostname(url: string | URL): string | null {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

function isExternalUrl(url: string | URL): boolean {
  const hostname = getHostname(url);
  return hostname !== null && !isLoopbackHostname(hostname);
}

function createExternalSendError(): Error {
  return new Error("External sends are blocked in automated tests");
}

function installDnsGuard(): void {
  let configuredDnsLookup = originalDnsLookup;
  const guardedDnsLookup = ((
    hostname: string,
    options: unknown,
    callback: unknown,
  ) => {
    if (typeof hostname === "string" && !isLoopbackHostname(hostname)) {
      const completion = typeof options === "function" ? options : callback;
      if (typeof completion === "function")
        completion(createExternalSendError());
      return undefined as never;
    }
    return configuredDnsLookup(hostname, options as never, callback as never);
  }) as typeof dns.lookup;
  Object.defineProperty(dns, "lookup", {
    configurable: true,
    get: () => guardedDnsLookup,
    set: (lookup: typeof dns.lookup) => {
      configuredDnsLookup =
        lookup === guardedDnsLookup ? originalDnsLookup : lookup;
    },
  });
}

function installSocketGuard(): void {
  net.Socket.prototype.connect = function (
    this: net.Socket,
    ...arguments_: SocketConnectArguments
  ) {
    const firstArgument = arguments_[0];
    const secondArgument = arguments_[1] as unknown;
    const normalizedFirstArgument = Array.isArray(firstArgument)
      ? firstArgument[0]
      : firstArgument;
    const connectionOptions = normalizedFirstArgument as unknown as {
      host?: unknown;
    };
    const hostname =
      typeof normalizedFirstArgument === "object" &&
      normalizedFirstArgument !== null
        ? typeof connectionOptions.host === "string"
          ? connectionOptions.host
          : null
        : typeof secondArgument === "string"
          ? secondArgument
          : null;
    if (hostname && !isLoopbackHostname(hostname)) {
      this.destroy(createExternalSendError());
      return this;
    }
    return originalSocketConnect.apply(this, arguments_);
  } as net.Socket["connect"];
}

function installFetchGuard(): void {
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const url =
      typeof input === "string" || input instanceof URL ? input : input.url;
    if (isExternalUrl(url)) {
      return Promise.reject(createExternalSendError());
    }
    return originalFetch(input, init);
  }) as typeof globalThis.fetch;
}

export function installExternalSendGuard(): void {
  installDnsGuard();
  installSocketGuard();
  installFetchGuard();
}
