/** 마을 놀이터를 직접 조종하는 한 프레임: 소리·한마디·단추까지 이어 준다(규칙은 lib/yard.ts) */
import { swingLevel } from "@/lib/minigames-village";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { speakAs } from "@/lib/tts";
import { blocked, dist, findPath, type Vec2 } from "@/lib/village";
import { flyFromSwing, idleYard, inYard, popJet, resetYard, stepYard, toVillage, toYard, yardBusy, yardOn, YARD_WAY, type YardEvent } from "@/lib/yard";
import { endTravel, player, useYardUi, walkTo } from "./playerState";
import { beginPlay, praisePlay, rides } from "./playUi";

/** 구름 종이 마지막으로 울린 때(그림이 흔들린다) */
export const bellRung = { at: -9999 };
let quiet = 0;
function cry(text: string) {
  const now = performance.now();
  if (now - quiet < 2600) return;
  quiet = now;
  speakAs("pet", text);
}
function react(list: YardEvent[]) {
  for (const e of list) {
    if (e === "jump") playSfx("jump");
    else if (e === "bounce" || e === "high") {
      playSfx(e === "high" ? "boing" : "bounce");
      beginPlay("bounce");
      if (e === "high" && player.yard.power > 12) cry("하늘까지 간다!");
      if (player.yard.power >= 15) praisePlay("bounce", undefined, false);
    } else if (e === "slide") {
      playSfx("slide");
      beginPlay("slide", false);
    } else if (e === "bigslide") {
      playSfx("slide");
      cry("출발! 크아앙!");
      beginPlay("bigslide", false);
    } else if (e === "bigwhee") praisePlay("bigslide");
    else if (e === "mush") {
      playSfx("boing");
      beginPlay("mush", false);
    } else if (e === "mushtop") {
      playSfx("boing");
      praisePlay("mush");
    } else if (e === "jet") {
      playSfx("sparkle");
      beginPlay("jets", false);
    } else if (e === "bell") {
      playSfx("bell");
      bellRung.at = performance.now();
      praisePlay("bell", undefined, false);
    } else if (e === "whee") praisePlay("slide");
    else if (e === "fling") {
      playSfx("whoosh");
      cry("어질어질~ 히히!");
      praisePlay("spin", undefined, false);
    }
  }
}

/** 놀이터 안이면 여기서 움직이고 true. 땅에서 길을 따라갈 때는 마을 걷기에 맡긴다 */
export function yardFrame(kx: number, kz: number, dt: number): boolean {
  const y = player.yard;
  if (yardBusy(y) && dist(toVillage(y.b), player.pos) > 0.3) resetYard(y);
  const inside = inYard(player.pos);
  if (!inside && !yardBusy(y)) {
    idleYard(y, dt);
    useYardUi.getState().set(null);
    return false;
  }
  const on = yardOn(y);
  useYardUi.getState().set(on === "pong" ? "high" : on === "disc" ? "spin" : "jump");
  const busy = yardBusy(y);
  if (!busy) [y.b.x, y.b.z] = toYard(player.pos);
  const pressed = y.t - y.press < 0.05;
  let dir: Vec2 = [kx, kz];
  if (kx || kz) {
    player.path = [];
    player.onArrive = null;
    y.slow = 0;
  } else if (player.path.length && (busy || blocked(...player.pos))) {
    // 기구 위에서 다른 곳을 톡: 그쪽으로 내려와서 다시 길을 찾는다
    y.auto = [];
    const goal = player.path[player.path.length - 1];
    if (!busy && !blocked(...player.pos)) player.path = findPath(player.pos, goal);
    const d = dist(goal, player.pos) || 1;
    dir = [(goal[0] - player.pos[0]) / d, (goal[1] - player.pos[1]) / d];
    if (y.b.ground && (y.slow += dt) > 0.9) {
      y.slow = 0;
      y.press = y.t;
    }
  } else if (player.path.length || !(busy || pressed)) {
    // 땅에서는 마을 걷기 그대로
    idleYard(y, dt);
    if (popJet(y)) {
      react(["jet"]);
      return true;
    }
    y.b.y = 0;
    return false;
  }
  react(stepYard(y, dir, dt));
  player.pos = toVillage(y.b);
  if (player.path.length && !yardBusy(y) && !blocked(...player.pos)) {
    player.path = findPath(player.pos, player.path[player.path.length - 1]);
    y.slow = 0;
  }
  return true;
}

/** 기구를 톡: 앞까지 걸어간 뒤 스스로 올라탄다(도중에 끌면 바로 내 마음대로) */
export function climbOn(kind: keyof typeof YARD_WAY) {
  if (player.act) return;
  const { from, way } = YARD_WAY[kind];
  const stand = toVillage({ x: from[0], z: from[1] });
  playSfx("tick");
  beginPlay(kind);
  const go = () => {
    if (dist(player.pos, stand) > 1.2) return;
    resetYard(player.yard);
    [player.yard.b.x, player.yard.b.z] = toYard(player.pos);
    player.yard.auto = way.map((p) => [...p] as Vec2);
  };
  if (dist(player.pos, stand) < 0.5) go();
  else walkTo(findPath(player.pos, stand), go);
}

/** 그네에서 휙 뛰어내리기 */
export function leapOff(at: { x: number; y: number; z: number }) {
  const level = swingLevel(rides.swing);
  if (level < 0.2) return;
  useAppStore.getState().tryPlay("swing");
  flyFromSwing(player.yard, at, level);
  player.pos = toVillage(player.yard.b);
  endTravel();
  playSfx("whoosh");
  if (level > 0.5) cry("날아간다아!");
}
