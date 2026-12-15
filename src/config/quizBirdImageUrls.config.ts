import type { QuizBirdId } from "../features/quiz/data/quizQuestions";

/** Remote Config key suffixes use bird persona slugs (not legacy mushroom archetype ids). */
export const QUIZ_BIRD_RC_SLUGS = {
  great_horned_owl: "great_horned_owl",
  barred_owl: "barred_owl",
  american_robin: "american_robin",
  barn_swallow: "barn_swallow",
  bald_eagle: "bald_eagle",
  peregrine_falcon: "peregrine_falcon",
  hermit_thrush: "hermit_thrush",
  snowy_owl: "snowy_owl",
} as const;

export type QuizBirdRcSlug =
  (typeof QUIZ_BIRD_RC_SLUGS)[keyof typeof QUIZ_BIRD_RC_SLUGS];

/** Legacy quiz persona id (stable in quiz data) → bird Remote Config slug. */
export const QUIZ_LEGACY_ID_TO_BIRD_RC_SLUG: Record<QuizBirdId, QuizBirdRcSlug> =
  {
    porcini: QUIZ_BIRD_RC_SLUGS.great_horned_owl,
    reishi: QUIZ_BIRD_RC_SLUGS.barred_owl,
    oyster_mushroom: QUIZ_BIRD_RC_SLUGS.american_robin,
    wild_enoki: QUIZ_BIRD_RC_SLUGS.barn_swallow,
    fly_agaric: QUIZ_BIRD_RC_SLUGS.bald_eagle,
    lions_mane: QUIZ_BIRD_RC_SLUGS.peregrine_falcon,
    morel: QUIZ_BIRD_RC_SLUGS.hermit_thrush,
    winter_chanterelle: QUIZ_BIRD_RC_SLUGS.snowy_owl,
  };

export type QuizBirdRemoteConfigImageKey =
  `quizBirdImage_${QuizBirdRcSlug}`;

export function getQuizBirdRemoteConfigImageKey(
  legacyArchetypeId: string
): QuizBirdRemoteConfigImageKey | undefined {
  const slug =
    QUIZ_LEGACY_ID_TO_BIRD_RC_SLUG[
      legacyArchetypeId as QuizBirdId
    ];
  return slug ? (`quizBirdImage_${slug}` as QuizBirdRemoteConfigImageKey) : undefined;
}

/** Default quiz result images; empty = use bundled bird artwork in quizImageMap. */
export const QUIZ_BIRD_IMAGE_DEFAULTS: Record<QuizBirdRcSlug, string> = {
  great_horned_owl: "",
  barred_owl: "",
  american_robin: "",
  barn_swallow: "",
  bald_eagle: "",
  peregrine_falcon: "",
  hermit_thrush: "",
  snowy_owl: "",
};