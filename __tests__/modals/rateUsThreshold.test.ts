import { readFileSync } from "fs";
import { join } from "path";

describe("Rate Us PRD threshold", () => {
  it("sends 1–4 star ratings to feedback and only 5 stars to the store review path", () => {
    const source = readFileSync(
      join(__dirname, "../../src/components/AppSheet/AppSheet.tsx"),
      "utf8"
    );
    expect(source).toContain("if (rating < 5)");
    expect(source).not.toContain("if (rating < 4)");
  });
});
