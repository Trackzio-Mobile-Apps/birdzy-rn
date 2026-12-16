jest.mock("../../../assets", () => ({
  QUIZ_BIRD_LOCAL_IMAGES: { porcini: 101, reishi: 102 },
}));

jest.mock("../../../services/remoteConfig/remoteConfig.service", () => ({
  getRemoteConfigValue: jest.fn(),
}));

import { getRemoteConfigValue } from "../../../services/remoteConfig/remoteConfig.service";
import {
  getQuizArchetypeImageMap,
  getQuizArchetypeImageSources,
  getQuizResultDisplaySource,
} from "./quizImageMap";

const mockGetRemoteConfigValue = getRemoteConfigValue as jest.MockedFunction<
  typeof getRemoteConfigValue
>;

describe("bird quiz artwork", () => {
  beforeEach(() => {
    mockGetRemoteConfigValue.mockReset();
  });

  it("uses curated bird sources for legacy archetype IDs when RC has no URL", () => {
    mockGetRemoteConfigValue.mockReturnValue("");
    expect(getQuizResultDisplaySource("porcini")).toBe(101);
    expect(getQuizArchetypeImageSources()).toEqual({
      porcini: 101,
      reishi: 102,
    });
  });

  it("exposes bird-named RC URLs keyed by legacy archetype id", () => {
    mockGetRemoteConfigValue.mockImplementation((key) => {
      if (key === "quizBirdImage_great_horned_owl") {
        return "https://example.com/great-horned-owl.jpg";
      }
      return "";
    });
    expect(getQuizArchetypeImageMap()).toEqual({
      porcini: "https://example.com/great-horned-owl.jpg",
    });
    expect(getQuizResultDisplaySource("porcini")).toEqual({
      uri: "https://example.com/great-horned-owl.jpg",
    });
    expect(getQuizResultDisplaySource("unknown")).toBeUndefined();
  });
});