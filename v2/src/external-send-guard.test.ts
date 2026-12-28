import { execFile } from "node:child_process";
import { request } from "node:http";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import net from "node:net";
import tls from "node:tls";
import { promisify } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const require = createRequire(import.meta.url);
const { JSDOM } = require("jsdom") as {
  JSDOM: new (
    html: string,
    options: { url: string },
  ) => {
    window: { XMLHttpRequest: typeof XMLHttpRequest; close: () => void };
  };
};

const execFileAsync = promisify(execFile);
const externalUrl = "http://external-send.invalid/relay";
const blockedExternalHosts = ["192.0.2.1", "2001:db8::1"] as const;
const dns = require("node:dns") as typeof import("node:dns");
const originalDnsLookup = dns.lookup;
let fallbackBeaconCompletion = Promise.resolve();

function formatHostForUrl(host: string): string {
  return host.includes(":") ? `[${host}]` : host;
}

function defineTestBeacon(): void {
  Object.defineProperty(navigator, "sendBeacon", {
    configurable: true,
    value: (url: string, body: BodyInit | null) => {
      fallbackBeaconCompletion = fetch(url, { body, method: "POST" }).then(
        () => undefined,
        () => undefined,
      );
      return true;
    },
  });
}

async function listenOnLoopback(): Promise<{
  url: string;
  close: () => Promise<void>;
}> {
  const server = createServer((_request, response) => {
    response.writeHead(204, { "Access-Control-Allow-Origin": "*" });
    response.end();
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("missing server address");
  return {
    url: `http://127.0.0.1:${address.port}/relay`,
    close: promisify(server.close.bind(server)),
  };
}

async function listenOnIpv6Loopback(): Promise<{
  url: string;
  port: number;
  close: () => Promise<void>;
}> {
  const server = createServer((_request, response) => {
    response.writeHead(204);
    response.end();
  });
  await new Promise<void>((resolve) => server.listen(0, "::1", resolve));
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("missing IPv6 server address");
  return {
    url: `http://[::1]:${address.port}/relay`,
    port: address.port,
    close: promisify(server.close.bind(server)),
  };
}

async function expectBlockedSocket(
  startSocket: () => net.Socket,
): Promise<void> {
  const originalConnect = net.Socket.prototype.connect;
  const connectionAttempts: unknown[][] = [];
  net.Socket.prototype.connect = function (this: net.Socket, ...arguments_) {
    connectionAttempts.push(arguments_);
    this.destroy(new Error("recorder reached socket connection"));
    return this;
  } as net.Socket["connect"];
  const originalFetch = globalThis.fetch;
  try {
    vi.resetModules();
    const { installExternalSendGuard } = await import("./external-send-guard");
    installExternalSendGuard();
    const socketFailure = new Promise<Error>((resolve) => {
      startSocket().once("error", resolve);
    });
    await expect(socketFailure).resolves.toMatchObject({
      message: "External sends are blocked in automated tests",
    });
    expect(connectionAttempts).toEqual([]);
  } finally {
    net.Socket.prototype.connect = originalConnect;
    globalThis.fetch = originalFetch;
    dns.lookup = originalDnsLookup;
  }
}

async function expectBlockedLoopbackSocket(
  startSocket: () => net.Socket,
): Promise<void> {
  const guardedConnect = net.Socket.prototype.connect;
  let connectionAttempted = false;
  net.Socket.prototype.connect = function (this: net.Socket, ...arguments_) {
    connectionAttempted = true;
    return Reflect.apply(guardedConnect, this, arguments_) as net.Socket;
  } as net.Socket["connect"];
  try {
    await new Promise<void>((resolve, reject) => {
      const socket = startSocket();
      socket.once("connect", () => {
        socket.destroy();
        resolve();
      });
      socket.once("error", reject);
    });
    expect(connectionAttempted).toBe(true);
  } finally {
    net.Socket.prototype.connect = guardedConnect;
  }
}

function blockExternalDns(): { calls: () => number; names: () => string[] } {
  let lookupCalls = 0;
  const lookupNames: string[] = [];
  dns.lookup = ((hostname: string, options: unknown, callback: unknown) => {
    if (!["127.0.0.1", "localhost", "::1"].includes(hostname)) {
      lookupCalls += 1;
      lookupNames.push(hostname);
      const completion = typeof options === "function" ? options : callback;
      if (typeof completion === "function")
        completion(new Error("external DNS blocked by test"));
      return undefined as never;
    }
    return originalDnsLookup(hostname, options as never, callback as never);
  }) as typeof dns.lookup;
  return { calls: () => lookupCalls, names: () => lookupNames };
}

beforeEach(() => {
  dns.lookup = originalDnsLookup;
  fallbackBeaconCompletion = Promise.resolve();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  dns.lookup = originalDnsLookup;
  Reflect.deleteProperty(navigator, "sendBeacon");
});

describe("external send guard", () => {
  it("does not define navigator.sendBeacon", () => {
    expect(navigator.sendBeacon).toBeUndefined();
  });

  it("still rejects an external fetch after a timed-out test removes its stub", async () => {
    const externalDns = blockExternalDns();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("timed-out test stub")),
    );
    vi.unstubAllGlobals();

    await expect(fetch(externalUrl)).rejects.toThrow();
    expect(externalDns.calls()).toBe(0);
  });

  it("blocks external fetch, XHR, and beacon sends before network access", async () => {
    const externalDns = blockExternalDns();
    defineTestBeacon();

    await expect(fetch(externalUrl)).rejects.toThrow();

    const xhr = new XMLHttpRequest();
    const xhrFailure = new Promise<void>((resolve, reject) => {
      xhr.addEventListener("error", () => resolve());
      xhr.addEventListener("abort", () => resolve());
      xhr.addEventListener("load", () =>
        reject(new Error("external XHR completed")),
      );
    });
    xhr.open("POST", externalUrl);
    xhr.send("payload");
    await xhrFailure;

    expect(navigator.sendBeacon(externalUrl, "payload")).toBe(true);
    await fallbackBeaconCompletion;
    expect(externalDns.calls()).toBe(0);
    expect(externalDns.names()).toEqual([]);
  });

  it("allows loopback fetch, XHR, and beacon sends", async () => {
    const loopback = await listenOnLoopback();
    defineTestBeacon();
    try {
      await expect(fetch(loopback.url)).resolves.toHaveProperty("status", 204);

      const xhr = new XMLHttpRequest();
      const xhrSuccess = new Promise<number>((resolve, reject) => {
        xhr.addEventListener("load", () => resolve(xhr.status));
        xhr.addEventListener("error", () =>
          reject(new Error("loopback XHR failed")),
        );
      });
      xhr.open("POST", loopback.url);
      xhr.send("payload");
      await expect(xhrSuccess).resolves.toBe(204);

      expect(navigator.sendBeacon(loopback.url, "payload")).toBe(true);
      await fallbackBeaconCompletion;
    } finally {
      await loopback.close();
    }
  });

  it("allows IPv6 loopback fetch and net.connect in both call forms", async () => {
    const loopback = await listenOnIpv6Loopback();
    try {
      await expect(fetch(loopback.url)).resolves.toHaveProperty("status", 204);
      await expectBlockedLoopbackSocket(() =>
        net.connect(loopback.port, "::1"),
      );
      await expectBlockedLoopbackSocket(() =>
        net.connect({ host: "::1", port: loopback.port }),
      );
    } finally {
      await loopback.close();
    }
  });

  it.each(blockedExternalHosts)(
    "blocks jsdom XMLHttpRequest to %s with the guard error before connecting",
    async (host) => {
      const originalConnect = net.Socket.prototype.connect;
      const connectionAttempts: unknown[][] = [];
      const destroyedErrors: Error[] = [];
      const originalDestroy = net.Socket.prototype.destroy;
      net.Socket.prototype.connect = function (
        this: net.Socket,
        ...arguments_
      ) {
        connectionAttempts.push(arguments_);
        this.destroy(new Error("recorder reached socket connection"));
        return this;
      } as net.Socket["connect"];
      net.Socket.prototype.destroy = function (
        this: net.Socket,
        error?: Error,
      ) {
        if (error instanceof Error) destroyedErrors.push(error);
        return originalDestroy.call(this, error);
      };
      const originalFetch = globalThis.fetch;
      try {
        vi.resetModules();
        const { installExternalSendGuard } =
          await import("./external-send-guard");
        installExternalSendGuard();
        const xhr = new XMLHttpRequest();
        const xhrFailure = new Promise<void>((resolve, reject) => {
          xhr.addEventListener("error", () => resolve());
          xhr.addEventListener("load", () =>
            reject(new Error("external XHR completed")),
          );
        });
        xhr.open("POST", `http://${formatHostForUrl(host)}/relay`);
        xhr.send("payload");
        await xhrFailure;
        expect(connectionAttempts).toEqual([]);
        expect(destroyedErrors.at(-1)?.message).toBe(
          "External sends are blocked in automated tests",
        );
      } finally {
        net.Socket.prototype.connect = originalConnect;
        net.Socket.prototype.destroy = originalDestroy;
        globalThis.fetch = originalFetch;
        dns.lookup = originalDnsLookup;
      }
    },
  );

  it.each(blockedExternalHosts)(
    "blocks node:http request to %s with the guard error before connecting",
    async (host) => {
      const originalConnect = net.Socket.prototype.connect;
      const connectionAttempts: unknown[][] = [];
      net.Socket.prototype.connect = function (
        this: net.Socket,
        ...arguments_
      ) {
        connectionAttempts.push(arguments_);
        this.destroy(new Error("recorder reached socket connection"));
        return this;
      } as net.Socket["connect"];
      const originalFetch = globalThis.fetch;
      try {
        vi.resetModules();
        const { installExternalSendGuard } =
          await import("./external-send-guard");
        installExternalSendGuard();
        const requestFailure = new Promise<Error>((resolve, reject) => {
          const clientRequest = request(
            `http://${formatHostForUrl(host)}/relay`,
            () => reject(new Error("external request completed")),
          );
          clientRequest.once("error", resolve);
        });
        await expect(requestFailure).resolves.toMatchObject({
          message: "External sends are blocked in automated tests",
        });
        expect(connectionAttempts).toEqual([]);
      } finally {
        net.Socket.prototype.connect = originalConnect;
        globalThis.fetch = originalFetch;
        dns.lookup = originalDnsLookup;
      }
    },
  );

  it.each(blockedExternalHosts)(
    "blocks net.connect(port, host) to %s with the guard error before connecting",
    async (host) => {
      await expectBlockedSocket(() => net.connect(9, host));
    },
  );

  it.each(blockedExternalHosts)(
    "blocks net.connect({host, port}) to %s with the guard error before connecting",
    async (host) => {
      await expectBlockedSocket(() => net.connect({ host, port: 9 }));
    },
  );

  it.each(blockedExternalHosts)(
    "blocks tls.connect to %s with the guard error before connecting",
    async (host) => {
      await expectBlockedSocket(() => tls.connect({ host, port: 443 }));
    },
  );

  it("keeps a separate JSDOM window and child process usable on loopback", async () => {
    const loopback = await listenOnLoopback();
    const separateWindow = new JSDOM("<form></form>", { url: loopback.url })
      .window;
    try {
      const xhr = new separateWindow.XMLHttpRequest();
      const xhrSuccess = new Promise<number>((resolve, reject) => {
        xhr.addEventListener("load", () => resolve(xhr.status));
        xhr.addEventListener("error", () =>
          reject(new Error("separate window failed")),
        );
      });
      xhr.open("GET", loopback.url);
      xhr.send();
      await expect(xhrSuccess).resolves.toBe(204);

      const { stdout } = await execFileAsync(process.execPath, [
        "-e",
        `fetch(${JSON.stringify(loopback.url)}).then((response) => { if (response.status !== 204) process.exit(1); })`,
      ]);
      expect(stdout).toBe("");
    } finally {
      separateWindow.close();
      await loopback.close();
    }
  });
});
