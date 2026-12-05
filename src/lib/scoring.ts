export type OverlapResult = {
  score: number;
  matched: string[];
  missing: string[];
  requiredCount: number;
};

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * A skill counts as mentioned only when the full name appears as its own token.
 * "Java" does not match "JavaScript". Optional skills are not passed in here.
 * The function accepts skill names and skills text only. It has no path for
 * age, gender, race, photos, or school names.
 */
export function mentionsSkill(skillsText: string, skillName: string) {
  const skill = skillName.trim().toLowerCase();
  if (!skill) return false;
  const pattern = new RegExp(`(^|[^a-z0-9+#])${escapeRegExp(skill)}(?=$|[^a-z0-9+#])`, "i");
  return pattern.test(skillsText.toLowerCase());
}

export function skillOverlapScore(requiredSkillNames: string[], skillsText: string): OverlapResult {
  const required = requiredSkillNames.map((name) => name.trim()).filter(Boolean);
  if (required.length === 0) {
    return { score: 0, matched: [], missing: [], requiredCount: 0 };
  }
  const matched: string[] = [];
  const missing: string[] = [];
  for (const name of required) {
    if (mentionsSkill(skillsText, name)) matched.push(name);
    else missing.push(name);
  }
  const score = Math.round((matched.length / required.length) * 100);
  return {
    score: Math.max(0, Math.min(100, score)),
    matched,
    missing,
    requiredCount: required.length,
  };
}

export function explainOverlap(result: OverlapResult) {
  if (result.requiredCount === 0) {
    return "This role has no required skills, so the overlap score is 0.";
  }
  const matched = result.matched.length ? result.matched.join(", ") : "none";
  const missing = result.missing.length ? result.missing.join(", ") : "none";
  return `${result.matched.length} of ${result.requiredCount} required skills are named in the skills text. ${result.matched.length} / ${result.requiredCount} × 100 rounds to ${result.score}. Matched: ${matched}. Missing: ${missing}.`;
}
