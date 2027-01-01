import { describe, expect, it } from "vitest";
import { tabForOrganizerPath, tabIsOff } from "./admin-switches";

describe("tabForOrganizerPath", () => {
  it("maps cabinet pages to menu tabs", () => {
    expect(tabForOrganizerPath("/organizer")).toBe("overview");
    expect(tabForOrganizerPath("/organizer/tournaments/abc")).toBe("tournaments");
    expect(tabForOrganizerPath("/organizer/tournaments/abc/live")).toBe("panel");
    expect(tabForOrganizerPath("/organizer/identity")).toBe("players");
    expect(tabForOrganizerPath("/organizer/settings")).toBe("clubs");
    expect(tabForOrganizerPath("/organizer/switches")).toBeNull();
  });

  it("treats a missing list as all tabs on", () => {
    expect(tabIsOff(undefined, "audit")).toBe(false);
    expect(tabIsOff(["audit"], "audit")).toBe(true);
  });
});
