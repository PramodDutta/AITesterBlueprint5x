export const INSUFFICIENT = "Insufficient information to determine.";

export function isValidIssueKey(value) {
  return typeof value === "string" && /^[A-Z][A-Z0-9_]{1,9}-[1-9]\d*$/.test(value.trim());
}

export function toJiraText(value) {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(toJiraText).filter(Boolean).join("\n");
  if (typeof value === "object") {
    const ownText = typeof value.text === "string" ? value.text : "";
    const blockTypes = ["doc", "paragraph", "heading", "listItem", "codeBlock", "blockquote", "panel", "tableRow", "tableCell"];
    const separator = blockTypes.includes(value.type) ? "\n" : "";
    const childText = Array.isArray(value.content) ? value.content.map(toJiraText).filter(Boolean).join(separator) : "";
    return [ownText, childText].filter(Boolean).join("");
  }
  return "";
}

function list(value) {
  if (!Array.isArray(value) || value.length === 0) return [INSUFFICIENT];
  return value.map((item) => String(item || INSUFFICIENT).trim() || INSUFFICIENT);
}

function cell(value) {
  return String(value || INSUFFICIENT).replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

function tableRows(rows, columns) {
  return rows.map((row) => `| ${columns.map((column) => cell(row?.[column])).join(" | ")} |`).join("\n");
}

export function renderTestPlan(issue, content) {
  const key = issue.key;
  const title = issue.summary || INSUFFICIENT;
  const gaps = Array.isArray(content.gaps) && content.gaps.length
    ? content.gaps
    : [{ area: INSUFFICIENT, finding: INSUFFICIENT, question: INSUFFICIENT }];
  const scenarios = Array.isArray(content.scenarios) && content.scenarios.length
    ? content.scenarios
    : [{ id: "TS-1", priority: INSUFFICIENT, type: INSUFFICIENT, scenario: INSUFFICIENT, mapsTo: INSUFFICIENT }];
  const assumptions = list(content.assumptions);
  const risks = list(content.risks);
  const review = content.review || {};

  return `# Test Plan — ${key}: ${title}

> Status: **DRAFT — pending human review.** Not approved until a QA owner signs off.
> Source: ${issue.url}

## 1. Scope & Objectives
- **In scope:** ${cell(content.inScope)}
- **Out of scope:** ${cell(content.outOfScope)}
- **Objective:** ${cell(content.objective)}

## 2. Gaps & Questions for the author
| # | Area | Finding (⚠️/❌) | Question to author |
|---|------|----------------|--------------------|
${gaps.map((item, index) => `| ${index + 1} | ${cell(item.area)} | ${cell(item.finding)} | ${cell(item.question)} |`).join("\n")}

## 3. Test Scenarios
| ID | Priority | Type (pos/neg/boundary) | Scenario | Maps to (AC / gap) |
|----|----------|-------------------------|----------|--------------------|
${tableRows(scenarios, ["id", "priority", "type", "scenario", "mapsTo"])}

## 4. Test Data & Environment
- **Data:** ${cell(content.data)}
- **Environment / flags:** ${cell(content.environment)}
- **Roles / permissions:** ${cell(content.roles)}

## 5. Risks & Assumptions
- **Assumptions made:** ${assumptions.map(cell).join("; ")}
- **Risks:** ${risks.map(cell).join("; ")}

## 6. Entry / Exit criteria
- **Entry:** ${cell(content.entry)}
- **Exit:** ${cell(content.exit)}

## 7. Resource Allocation
${cell(content.resources)}

## 8. Timelines, Sprint Details
${cell(content.timeline)}

---
## HUMAN REVIEW GATE
- **I assumed:** ${cell(review.assumed)}
- **I could not confirm:** ${cell(review.couldNotConfirm)}
- **Open questions blocking sign-off:** ${cell(review.blockers)}
- **Approve, or edit, before I write test cases / automation.**`;
}
