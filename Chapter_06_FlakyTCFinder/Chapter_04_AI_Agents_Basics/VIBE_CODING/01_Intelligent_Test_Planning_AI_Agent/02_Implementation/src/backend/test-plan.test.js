import test from "node:test";
import assert from "node:assert/strict";
import { INSUFFICIENT, isValidIssueKey, renderTestPlan, toJiraText } from "./test-plan.js";

test("validates issue keys without accepting arbitrary input", () => {
  assert.equal(isValidIssueKey("QA-123"), true);
  assert.equal(isValidIssueKey("A_1-2"), true);
  assert.equal(isValidIssueKey("QA-0"), false);
  assert.equal(isValidIssueKey("QA-123?fields=*"), false);
});

test("extracts readable text from Jira description documents", () => {
  assert.equal(toJiraText({
    type: "doc",
    content: [
      { type: "paragraph", content: [{ text: "First" }] },
      { type: "paragraph", content: [{ text: "Second" }] }
    ]
  }), "First\nSecond");
});

test("renders the supplied section order and fills absent details explicitly", () => {
  const plan = renderTestPlan({ key: "QA-123", summary: "Login", url: "https://jira.example/browse/QA-123" }, {});
  assert.ok(plan.indexOf("## 1. Scope & Objectives") < plan.indexOf("## 2. Gaps & Questions for the author"));
  assert.ok(plan.indexOf("## 2. Gaps & Questions for the author") < plan.indexOf("## 3. Test Scenarios"));
  assert.ok(plan.includes(INSUFFICIENT));
  assert.ok(plan.includes("## HUMAN REVIEW GATE"));
});
