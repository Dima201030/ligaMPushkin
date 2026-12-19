import { describe, expect, it } from "vitest";
import {
  isAdminOtlaHost,
  isPublicOtlaHost,
  organizerCabinetHref,
  organizerLoginHref,
} from "./hosts";

describe("otla hosts", () => {
  it("treats apex and www as the public site", () => {
    expect(isPublicOtlaHost("otla.space")).toBe(true);
    expect(isPublicOtlaHost("www.otla.space:443")).toBe(true);
    expect(isPublicOtlaHost("admin.otla.space")).toBe(false);
    expect(isPublicOtlaHost("tournaments.pairly.space")).toBe(false);
  });

  it("treats admin.otla.space as the cabinet host", () => {
    expect(isAdminOtlaHost("admin.otla.space")).toBe(true);
    expect(isAdminOtlaHost("otla.space")).toBe(false);
  });

  it("keeps organizer login and cabinet on the current host", () => {
    expect(organizerCabinetHref("otla.space")).toBe("/organizer");
    expect(organizerCabinetHref("admin.otla.space")).toBe("/organizer");
    expect(organizerCabinetHref("tournaments.pairly.space")).toBe("/organizer");
    expect(organizerLoginHref("www.otla.space", "/organizer")).toBe(
      "/login?next=%2Forganizer",
    );
  });
});
