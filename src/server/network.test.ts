import { expect, test } from "vitest";
import { networkOf } from "./network";

test("addresses of one home count as one visitor, however they are written", () => {
  expect(networkOf("2001:db8::1")).toBe("2001:db8:0:0");
  expect(networkOf("2001:db8::2")).toBe("2001:db8:0:0");
  expect(networkOf("2001:0db8:0000:0000:aaaa:bbbb:cccc:dddd")).toBe("2001:db8:0:0");
  expect(networkOf("2001:db8:0:1::1")).toBe("2001:db8:0:1");
  expect(networkOf("203.0.113.7")).toBe("203.0.113.7");
});
