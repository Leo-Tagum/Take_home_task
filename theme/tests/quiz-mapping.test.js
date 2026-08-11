// Profession Finder quiz — pure answer→tag mapping (task10.md 10.2).
// Imports assets/quiz-logic.js directly in Node; quiz.js loads the same
// file as a browser global (window.ClearspecQuiz) — see the header comment
// in quiz-logic.js for why the two entry points share one implementation.
import { describe, expect, it } from "vitest";
import { handleizeTag, mapAnswersToTags } from "../assets/quiz-logic.js";

// The 6 personas (design §1) as the quiz's persona blocks emit them.
const PERSONA_TAGS = [
  "persona:beginner",
  "persona:architect",
  "persona:video-editor",
  "persona:student",
  "persona:teacher",
  "persona:gamer",
];

describe("mapAnswersToTags", () => {
  it.each(PERSONA_TAGS)("maps the %s answer straight through to its tag", (personaTag) => {
    expect(mapAnswersToTags({ persona: personaTag })).toEqual([personaTag]);
  });

  it('mobility "both" (and "everywhere I go") both collapse to mobility:portable', () => {
    // quiz.liquid gives "Bit of both" and "Everywhere I go" the same
    // data-value, so both answers arrive at the pure function identically.
    expect(mapAnswersToTags({ mobility: "mobility:portable" })).toEqual(["mobility:portable"]);
  });

  it("an unanswered/unknown budget contributes no budget tag — never a broken filter URL", () => {
    expect(mapAnswersToTags({ persona: "persona:gamer", budget: null })).toEqual(["persona:gamer"]);
    expect(mapAnswersToTags({ persona: "persona:gamer" })).toEqual(["persona:gamer"]);
  });

  it("combines all three answers in question order: persona, mobility, budget", () => {
    expect(
      mapAnswersToTags({
        persona: "persona:architect",
        mobility: "mobility:desktop-ok",
        budget: "budget:high",
      })
    ).toEqual(["persona:architect", "mobility:desktop-ok", "budget:high"]);
  });

  it("no answers at all → empty tag list, not an error", () => {
    expect(mapAnswersToTags({})).toEqual([]);
    expect(mapAnswersToTags(null)).toEqual([]);
    expect(mapAnswersToTags(undefined)).toEqual([]);
  });
});

describe("handleizeTag", () => {
  it("lowercases and hyphenates a persona tag the same way Shopify handleizes it", () => {
    expect(handleizeTag("persona:video-editor")).toBe("persona-video-editor");
  });

  it("collapses runs of non-alphanumeric characters into a single hyphen", () => {
    expect(handleizeTag("Budget: $800 -- $1,500!")).toBe("budget-800-1-500");
  });

  it("trims leading/trailing hyphens and handles empty input", () => {
    expect(handleizeTag("--gamer--")).toBe("gamer");
    expect(handleizeTag("")).toBe("");
    expect(handleizeTag(undefined)).toBe("");
  });
});
