import { expect, it } from "vitest";
import { FORMAT_RUT } from "~/lib/rut";

it("formats a RUT whose check digit is right, and refuses the rest", () => {
  expect(FORMAT_RUT("123456785")).toBe("12.345.678-5");
  expect(FORMAT_RUT(" 12.345.678-5 ")).toBe("12.345.678-5");
  expect(FORMAT_RUT("20.000.001-3")).toBe("20.000.001-3");
  expect(FORMAT_RUT("1000005-k")).toBe("1.000.005-K");
  expect(FORMAT_RUT("76543210-3")).toBe("76.543.210-3");
  expect(FORMAT_RUT("12.345.678-9")).toBeNull();
  expect(FORMAT_RUT("12.345.678")).toBeNull();
  expect(FORMAT_RUT("abc")).toBeNull();
  expect(FORMAT_RUT("")).toBeNull();
});
