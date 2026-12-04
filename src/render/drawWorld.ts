import type { World } from "../game/types";
import type { RenderCtx } from "./context";
import { drawBackground, drawVignette } from "./layers/background";
import { drawWall, drawSlotMarkers } from "./layers/wall";
import { drawMine } from "./layers/mine";
import { drawActors } from "./layers/actors";
import { drawEffects, drawTexts } from "./layers/fx";

export type DrawOptions = { showSlots: boolean; selectedSlot: string | null };

/** Paints one frame. Layer order = back to front. */
export function drawWorld(ctx: RenderCtx, w: World, opts: DrawOptions) {
  drawBackground(ctx);
  drawMine(ctx, w);
  const shake = w.shake > 0 ? w.shake * 10 : 0;
  ctx.canvas.save();
  if (shake) ctx.canvas.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  drawWall(ctx, w);
  drawActors(ctx, w);
  drawEffects(ctx, w);
  if (opts.showSlots) drawSlotMarkers(ctx, w, opts.selectedSlot);
  drawTexts(ctx, w);
  ctx.canvas.restore();
  drawVignette(ctx);
}
