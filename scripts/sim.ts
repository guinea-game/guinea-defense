// Headless balance check: `npx tsx scripts/sim.ts`
// Runs the real engine with two bots — one that never spends gold, one that greedily
// buys the cheapest available upgrade — and prints how far each gets.
import { createWorld, defaultSave } from "../src/game/engine/world";
import { FIXED_DT, advanceWave, step } from "../src/game/engine/step";
import * as eco from "../src/game/engine/economy";
import type { SlotUnitKind, World } from "../src/game/types";

function greedy(w: World) {
  for (let guard = 0; guard < 20; guard++) {
    const s = w.save;
    const options: { cost: number; act: () => boolean }[] = [];
    const empty = w.layout.slots.find((sl) => !s.slots[sl.id]);
    const kinds: SlotUnitKind[] = ["archer", "cannoneer", "mage"];
    if (empty) {
      const kind = kinds[Object.keys(s.slots).length % 3];
      options.push({ cost: eco.summonCost(s, kind), act: () => eco.summonToSlot(w, empty.id, kind) });
    }
    for (const id of Object.keys(s.slots)) {
      const c = eco.slotUpgradeCost(s, id);
      if (c !== null) options.push({ cost: c * 1.3, act: () => eco.upgradeSlot(w, id) });
    }
    const fc = eco.addFloorCost(s);
    if (fc !== null) options.push({ cost: fc * 0.7, act: () => eco.addFloor(w) });
    for (const k of ["gate", "tower"] as const) {
      const c = eco.facilityUpgradeCost(s, k);
      if (c !== null) options.push({ cost: c * 1.1, act: () => eco.upgradeFacility(w, k) });
    }
    const kc = eco.knightCost(s);
    if (kc !== null) options.push({ cost: kc, act: () => eco.buyKnight(w) });
    const bc = eco.bannerCost(s);
    if (bc !== null) options.push({ cost: bc, act: () => eco.buildBanner(w) });
    options.sort((a, b) => a.cost - b.cost);
    const best = options[0];
    if (!best || !best.act()) return;
  }
}

function run(label: string, spend: boolean, minutes: number) {
  const w = createWorld(defaultSave());
  let defeats = 0;
  let maxWave = 0;
  const log: string[] = [];
  const steps = Math.round((minutes * 60) / FIXED_DT);
  for (let i = 0; i < steps; i++) {
    step(w, FIXED_DT);
    if (w.phase === "cleared") advanceWave(w); // the sim has no player to press 다음 웨이브
    for (const e of w.events) {
      if (e.type === "defeated") {
        defeats++;
        log.push(`  ✗ wave ${e.wave} lost → checkpoint ${e.checkpoint}`);
      }
      if (e.type === "waveCleared" && e.wave % 5 === 0) log.push(`  ✓ boss wave ${e.wave} cleared (gold ${Math.round(w.save.gold)})`);
    }
    w.events.length = 0;
    maxWave = Math.max(maxWave, w.wave);
    if (spend && i % 30 === 0) greedy(w);
  }
  const s = w.save.wall;
  console.log(`\n[${label}] ${minutes}min → reached wave ${maxWave}, best cleared ${w.save.bestWave}, defeats ${defeats}`);
  console.log(`  wall tier ${s.tier} floors ${s.floors} fac ${JSON.stringify(s.facilities)} banner ${JSON.stringify(s.banner)} units ${Object.keys(w.save.slots).length} knights ${w.save.knights.count}`);
  console.log(log.slice(0, 14).join("\n"));
}

run("no spending", false, 8);
run("greedy", true, 25);
