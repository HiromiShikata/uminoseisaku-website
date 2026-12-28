import { describe, expect, it } from "vitest";
import * as storyModule from "../stories/PortfolioSection.stories";
import { portfolioItems } from "./portfolio-items";

describe("PortfolioSection story", () => {
  it("renders the same portfolio items as the production page", () => {
    expect(storyModule.Default.args?.items).toBe(portfolioItems);
  });
});
