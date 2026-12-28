import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const assetLinksPath = resolve(
  __dirname,
  "../../docs/.well-known/assetlinks.json",
);

describe("Termux Android App Link asset statements", () => {
  it("contains exactly the com.termux production signing statement", () => {
    const statements = JSON.parse(readFileSync(assetLinksPath, "utf8"));

    expect(statements).toHaveLength(1);
    expect(statements[0]).toEqual({
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: "com.termux",
        sha256_cert_fingerprints: [
          "71:9B:2C:24:60:51:E7:2B:82:EB:08:49:E1:6A:51:0F:3C:38:9E:9B:5E:C0:08:13:08:DD:53:6D:17:5F:5B:F0",
          "B6:DA:01:48:0E:EF:D5:FB:F2:CD:37:71:B8:D1:02:1E:C7:91:30:4B:DD:6C:4B:F4:1D:3F:AA:BA:D4:8E:E5:E1",
        ],
      },
    });
  });
});
