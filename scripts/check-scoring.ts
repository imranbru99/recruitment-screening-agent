import { mentionsSkill, skillOverlapScore } from "../src/lib/scoring";

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(message);
    process.exitCode = 1;
  }
}

const four = skillOverlapScore(
  ["TypeScript", "React", "PostgreSQL", "Node.js"],
  "TypeScript, React, and Node.js",
);
assert(four.score === 75, `expected 75, got ${four.score}`);
assert(four.missing.join(",") === "PostgreSQL", "PostgreSQL should be the only miss");

const twoOfThree = skillOverlapScore(["SQL", "Python", "dbt"], "SQL and Python");
assert(twoOfThree.score === 67, `expected 67, got ${twoOfThree.score}`);

assert(skillOverlapScore(["Boolean search"], "boolean").score === 0, "a partial phrase must score 0");
assert(skillOverlapScore([], "TypeScript").score === 0, "no required skills scores 0");
assert(mentionsSkill("JavaScript", "Java") === false, "Java must not match JavaScript");
assert(mentionsSkill("Java and JavaScript", "Java") === true, "Java as its own word should match");
assert(mentionsSkill("Built APIs with Node.js", "Node.js") === true, "Node.js should match");
assert(mentionsSkill("nodejs", "Node.js") === false, "nodejs is not Node.js");

if (process.exitCode) {
  console.error("Scoring checks failed.");
} else {
  console.log("Scoring checks passed.");
}
