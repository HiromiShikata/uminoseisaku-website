import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PNG } from "pngjs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SiteFooter } from "./components/SiteFooter";
import { ORGANIZATION_LOGO_PATH, organizationJsonLd } from "./social-head";

const docsDirectory = resolve(import.meta.dirname, "../../docs");
const registeredName = "海野制作株式会社";
const registeredHeadOfficeAddress =
  "〒107-0062 東京都港区南青山2-2-15 WIN青山531";
const approvedLogoSize = { width: 3392, height: 512 };

describe("company identity on every page", () => {
  it("shows the registered name and head-office address in the footer", () => {
    const markup = renderToStaticMarkup(<SiteFooter />);
    expect(markup).toContain(`<span>${registeredName}</span>`);
    expect(markup.replace(/<[^>]+>/g, "")).toContain(
      registeredHeadOfficeAddress,
    );
    expect(markup).toContain('src="/img/umino-logo-ja-reverse.svg"');
    expect(markup).not.toMatch(/class="[^"]*site-footer/);
  });

  it("points the organization logo at the approved logo file", () => {
    const logo = PNG.sync.read(
      readFileSync(resolve(docsDirectory, ORGANIZATION_LOGO_PATH.slice(1))),
    );
    expect({ width: logo.width, height: logo.height }).toEqual(
      approvedLogoSize,
    );
    const json = organizationJsonLd();
    expect(json.logo).toBe(`https://uminoseisaku.com${ORGANIZATION_LOGO_PATH}`);
    expect(json.name).toBe(registeredName);
  });

  it("serves an apple-touch-icon at 180 px", () => {
    const icon = PNG.sync.read(
      readFileSync(resolve(docsDirectory, "apple-touch-icon.png")),
    );
    expect({ width: icon.width, height: icon.height }).toEqual({
      width: 180,
      height: 180,
    });
  });

  it("serves a favicon.ico with the approved symbol", () => {
    const icon = readFileSync(resolve(docsDirectory, "favicon.ico"));
    expect(icon.readUInt16LE(0)).toBe(0);
    expect(icon.readUInt16LE(2)).toBe(1);
    expect(icon.readUInt16LE(4)).toBe(3);
  });
});
