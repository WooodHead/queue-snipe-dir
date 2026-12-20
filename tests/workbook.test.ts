import assert from "node:assert/strict";
import test from "node:test";
import { unzipSync, strFromU8 } from "fflate";
import { buildSocialWorkbook } from "../src/lib/workbook";

test("sample and full social workbooks contain 5 sheets with live formulas", () => {
  const sample = unzipSync(buildSocialWorkbook({ sampleOnly: true, channels: 10, seats: 3, brands: 2, billingCycle: "annual" }));
  const full = unzipSync(buildSocialWorkbook({ sampleOnly: false, channels: 24, seats: 6, brands: 5, billingCycle: "monthly" }));
  for (const files of [sample, full]) {
    assert.ok(files["xl/worksheets/sheet1.xml"]);
    assert.ok(files["xl/worksheets/sheet5.xml"]);
    const wb = strFromU8(files["xl/workbook.xml"]);
    assert.ok(wb.includes("Inputs"));
    assert.ok(wb.includes("Rate Comparison"));
    assert.ok(wb.includes("Agency Scaling Matrix"));
    const s2 = strFromU8(files["xl/worksheets/sheet2.xml"]);
    assert.ok(s2.includes("<f>"));
    const s5 = strFromU8(files["xl/worksheets/sheet5.xml"]);
    assert.ok(s5.includes("SUMPRODUCT"));
  }
});
