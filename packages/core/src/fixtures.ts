import type {SourceInput} from "./types";

export const TESAMORELIN_DRY_RUN_SOURCE: SourceInput = {
  title: "People are asking if tesamorelin is actually FDA-approved for HIV-associated lipodystrophy",
  url: "https://peptidefactchecks.com/manual/tesamorelin-demo",
  body: "A reader asked whether Egrifta WR, also known as tesamorelin, is FDA approved for reducing excess abdominal fat in adults with HIV-associated lipodystrophy.",
  platform: "manual",
  sourceType: "manual_submission",
  author: "Peptide Fact Checks seed",
  metadata: {
    dryRun: true,
    priority: "internal_alpha",
  },
};

export const BPC157_DRY_RUN_SOURCE: SourceInput = {
  title: "Reddit says BPC-157 fixed a shoulder injury in two weeks",
  url: "https://peptidefactchecks.com/manual/bpc-157-demo",
  body: "People are claiming BPC-157 speeds tendon and shoulder injury recovery in humans, but the post is anecdotal and includes injection chatter.",
  platform: "manual",
  sourceType: "manual_submission",
  author: "Peptide Fact Checks seed",
  metadata: {
    dryRun: true,
    priority: "review_required",
  },
};

