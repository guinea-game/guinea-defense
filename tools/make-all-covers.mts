// Regenerates every stage's railing cut-outs from src/game/config/wallStages.ts.
//   npx tsx tools/make-all-covers.mts
// Output: assets/defense/wall/<tier>/stages/stage<N>-cover<F>.webp (F = floor index).
import { execFileSync } from "node:child_process";
import { STAGED_WALLS } from "../src/game/config/wallStages.ts";

const TIER_DIR: Record<string, string> = { 0: "wood" };
for (const [tier, set] of Object.entries(STAGED_WALLS)) {
  if (!set) continue;
  const dir = `assets/defense/wall/${TIER_DIR[tier]}/stages`;
  set.stages.forEach((st, s) => {
    st.floors.forEach((f, i) => {
      execFileSync("node", ["tools/make-covers.mjs", `${dir}/stage${s + 1}.webp`, `${dir}/stage${s + 1}-cover${i}.webp`, f.cover.join(","), "50"], { stdio: "inherit" });
    });
  });
}
