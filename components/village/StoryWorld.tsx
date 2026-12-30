"use client";

/**
 * 이야기가 마을에 보이는 것:
 * - 이웃 6명(3D 펫 모양) — 톡 하면 걸어가서 이야기
 * - 지금 목표 위 반짝이는 새싹 표시
 * - 장을 끝낼 때마다 바뀌는 마을(우체통·새싹꽃 길·횡단보도·비눗방울·벚꽃 …)
 * - 학교 지붕의 새싹 종과 잎 8장
 */

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { castLook, CHARACTERS, VILLAGE_IDS, type VillageId } from "@/lib/cast";
import { localDateKey } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import type { Emote } from "@/lib/emote";
import { errandMet, errandOf, errandToday } from "@/lib/errand";
import { NPC_OFFSET, metPopo, npcBuilding, stepPlace, storyPos, villageFlags } from "@/lib/story";
import { taleNpcVisible, taleOpen } from "@/lib/tale";
import { useSchoolHat, useTalePos } from "./taleState";
import { BANGAH_SPOT, blocked, BUILDING_BY_ID, doorOf, findPath, HOTTEOK_SPOT, KKOKKAL_PARTY, KKOKKAL_SPOT, MAILBOX, off, seeded, type Vec2 } from "@/lib/village";

const SCHOOL = BUILDING_BY_ID.get("school")!;
import Pet3D from "./Pet3D";
import { player, useVillageUi, walkTo } from "./playerState";
import { emoteTexture } from "./PetEmote";
import { useStoryUi } from "./storyUi";
import Still from "./Still";
import { labelTexture, Toon } from "./toon";

const NPC_IDS = VILLAGE_IDS;

/** 2부를 다 끝냈으면 꼬깔이는 꿈 숲 섬에서 파티 중 */
const partyNow = () => useAppStore.getState().taleDone.includes("t6");

/** 이웃이 설 자리: 건물 문 옆(막혀 있으면 조금씩 옮김) */
export function npcSpot(id: VillageId, building: string, party = partyNow()): Vec2 {
  if (id === "kkokkal") return party ? KKOKKAL_PARTY : KKOKKAL_SPOT;
  if (id === "bangah") return BANGAH_SPOT;
  if (id === "hotteok") return HOTTEOK_SPOT;
  const b = BUILDING_BY_ID.get(building);
  if (!b) return [0, 0];
  const d = doorOf(b);
  const [ox, oz] = NPC_OFFSET[id];
  for (const k of [1, 0.7, 1.3, 0.4, 1.6]) {
    const p: Vec2 = [d[0] + ox * k, d[1] + oz * k + (k - 1)];
    if (!blocked(p[0], p[1])) return p;
  }
  return [d[0] + ox, d[1] + 1.2];
}

/** 지금 그 이웃이 서 있는 건물(1부 진행에 따라 바뀐다) */
export function npcBuildingNow(id: VillageId): string {
  const st = useAppStore.getState();
  return npcBuilding(id, storyPos(st.chapterDone, st.storyStep)) ?? "school";
}

/** 이웃 앞까지 걸어가서 이야기 열기 */
export function walkToNpc(id: VillageId, building: string, quick = false) {
  const spot = npcSpot(id, building);
  const front: Vec2 = [spot[0] + (spot[0] > player.pos[0] ? -1.3 : 1.3), spot[1] + 0.9];
  const target = blocked(front[0], front[1]) ? ([spot[0], spot[1] + 1.4] as Vec2) : front;
  useVillageUi.getState().setNear(null);
  walkTo(findPath(player.pos, target), () => {
    // 이웃을 마주 보고, 대화 카메라가 둘을 담을 수 있게 자리를 알려 둔다
    player.ry = Math.atan2(spot[0] - player.pos[0], spot[1] - player.pos[1]);
    useStoryUi.setState({ talkAt: spot });
    useStoryUi.getState().openNpc(id);
  }, { quick });
}

export default function StoryWorld({ night, reduce }: { night: boolean; reduce: boolean }) {
  const chapterDone = useAppStore((s) => s.chapterDone);
  const storyStep = useAppStore((s) => s.storyStep);
  const pos = useMemo(() => storyPos(chapterDone, storyStep), [chapterDone, storyStep]);
  const flags = useMemo(() => villageFlags(chapterDone), [chapterDone]);
  // 오늘의 부탁: 부탁한 이웃 머리 위에 느낌표(다 하면 초록 체크)
  const today = localDateKey();
  const errand = useMemo(() => errandOf(today, metPopo(chapterDone)), [today, chapterDone]);
  const taleDone = useAppStore((s) => s.taleDone);
  const taleStep = useAppStore((s) => s.taleStep);
  const open = taleOpen(pos.leaves, today);
  // 2부 퀘스트: 이야기를 들려줄 이웃 머리 위 주황 느낌표
  const tp = useTalePos();
  const taleFound = useAppStore((s) => s.taleFound);
  const party = taleDone.includes("t6");
  const taleNpcs = useMemo((): VillageId[] => {
    if (!tp) return [];
    const s = tp.step;
    const ids = s.kind === "talk" ? [s.npc] : s.kind === "deliver" ? s.npcs.filter((_, i) => !taleFound.includes(i)) : [];
    return ids.filter((id) => taleNpcVisible(id, open, taleDone, taleStep));
  }, [tp, taleFound, open, taleDone, taleStep]);
  const errandMark = useAppStore((s): Emote | null => {
    const es = errandToday(s.errand, today);
    if (es.done) return null;
    return errandMet(errand, es, s.nature, s.garden, today) ? "ready" : "find";
  });

  // 목표 표시 자리
  const goal = useMemo((): [number, number, number] | null => {
    const s = pos.step;
    if (!s) return null;
    if (s.type === "talk") {
      const p = npcSpot(s.npc, s.at);
      return [p[0], 2.6, p[1]];
    }
    const b = BUILDING_BY_ID.get(stepPlace(s));
    if (!b) return null;
    const d = doorOf(b);
    return [d[0], 2.2, d[1] - 0.6];
  }, [pos]);

  return (
    <>
      {NPC_IDS.map((id, i) => {
        const at = npcBuilding(id, pos);
        if (!at || !taleNpcVisible(id, open, taleDone, taleStep)) return null;
        const p = npcSpot(id, at, party);
        const focus = pos.step?.type === "talk" && pos.step.npc === id;
        const mark = !focus && errand.who === id ? errandMark : null;
        return <Npc key={id} id={id} at={at} pos={p} phase={i * 0.7} focus={focus} mark={mark} reduce={reduce} />;
      })}
      {goal && <GoalMarker pos={goal} reduce={reduce} />}
      {taleNpcs.map((id) => (
        <TaleMarker key={id} id={id} at={npcBuilding(id, pos) ?? "school"} reduce={reduce} />
      ))}
      <Bell leaves={pos.leaves} night={night} reduce={reduce} />
      {flags.has("mailbox") && <Mailbox />}
      {flags.has("sprout-road") && (
        <Still>
          <SproutRoad />
        </Still>
      )}
      {flags.has("crosswalk") && (
        <Still>
          <Crosswalk />
        </Still>
      )}
      {flags.has("school-door") && <WelcomeMat />}
      {flags.has("class-windows") && <ClassLights night={night} />}
      {flags.has("bubbles") && <Bubbles reduce={reduce} />}
      {flags.has("lunch-steam") && <Steam reduce={reduce} />}
      {(flags.has("cherry-buds") || flags.has("cherry-bloom")) && <CherryTrees bloom={flags.has("cherry-bloom")} reduce={reduce} />}
      {flags.has("banner") && <Banner />}
    </>
  );
}

/* ---------- 이웃 ---------- */

function Npc({ id, at, pos, phase, focus, mark, reduce }: { id: VillageId; at: string; pos: Vec2; phase: number; focus: boolean; mark: Emote | null; reduce: boolean }) {
  const c = CHARACTERS[id];
  const school = useSchoolHat();
  const look = useMemo(() => castLook(id, localDateKey(), school), [id, school]);
  const tex = useMemo(() => labelTexture(c.name, focus ? "#FFF3BF" : "#FFFFFF"), [c.name, focus]);
  const g = useRef<THREE.Group>(null);
  const float = id === "ttaeng";
  const markRef = useRef<THREE.Sprite>(null);
  const tapAt = useRef(-1);
  const base = float ? 1.05 : 1.45;
  // 펫과 이야기하는 중: 말할 때처럼 통통 + 머리 위 ♪ 말풍선
  const talking = useStoryUi((s) => s.talk !== null && s.talkWith === id);
  useFrame(({ clock }) => {
    const o = g.current;
    if (!o) return;
    // 누르면 꾹 눌렸다가 통 튀어 오른다
    const k = tapAt.current > 0 ? (performance.now() - tapAt.current) / 520 : 1;
    const sq = k < 1 && !reduce ? Math.sin(k * Math.PI * 2) * (1 - k) * 0.22 : 0;
    o.scale.set(base * (1 + sq * 0.6), base * (1 - sq), base * (1 + sq * 0.6));
    // 펫을 바라본다
    const dx = player.pos[0] - pos[0];
    const dz = player.pos[1] - pos[1];
    const want = Math.atan2(dx, dz);
    let diff = want - o.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    o.rotation.y += diff * 0.08;
    const hop = talking && !reduce ? Math.abs(Math.sin(clock.elapsedTime * 7)) * 0.12 : 0;
    o.position.y = (float ? 1.1 + Math.sin(clock.elapsedTime * 2 + phase) * 0.25 : 0) + hop;
    if (markRef.current) markRef.current.position.y = (float ? 4.3 : 4) + (reduce ? 0 : Math.abs(Math.sin(clock.elapsedTime * 3)) * 0.25);
  });
  const onTap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 12) return;
    e.stopPropagation();
    playSfx("pop");
    tapAt.current = performance.now();
    useVillageUi.getState().markWalked();
    walkToNpc(id, at);
  };
  return (
    <group position={[pos[0], 0, pos[1]]}>
      <group ref={g} position={[0, float ? 1.1 : 0, 0]} scale={base} onClick={onTap}>
        <Pet3D who={id} species={c.species} color={c.color} stage={3} look={look} phase={phase} />
        {/* 넓은 터치 영역 */}
        <mesh position={[0, 0.8, 0]} visible={false}>
          <cylinderGeometry args={[1, 1, 2, 8]} />
          <meshBasicMaterial />
        </mesh>
      </group>
      <sprite position={[0, float ? 3.3 : 3, 0]} scale={[2.4, 0.75, 1]} onClick={onTap}>
        <spriteMaterial map={tex} depthWrite={false} />
      </sprite>
      {(talking || mark) && (
        <sprite ref={markRef} position={[0, float ? 4.3 : 4, 0]} scale={[1.1, 1.1, 1]} onClick={onTap}>
          <spriteMaterial map={emoteTexture(talking ? "note" : mark!)} depthWrite={false} />
        </sprite>
      )}
      {!float && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <circleGeometry args={[0.8, 20]} />
          <meshBasicMaterial color="#000" transparent opacity={0.12} />
        </mesh>
      )}
    </group>
  );
}

/** 지금 목표 위 새싹 표시(통통 튀며 빙글) */
function GoalMarker({ pos, reduce }: { pos: [number, number, number]; reduce: boolean }) {
  const g = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (g.current && !reduce) {
      g.current.position.y = pos[1] + 1 + Math.sin(t * 3) * 0.25;
      g.current.rotation.y = t * 1.5;
    }
    if (ring.current && !reduce) {
      const s = 1 + (t % 1.4) * 0.7;
      ring.current.scale.set(s, s, s);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - (t % 1.4) / 1.4);
    }
  });
  return (
    <>
      <group ref={g} position={[pos[0], pos[1] + 1, pos[2]]}>
        <mesh position={[0, -0.35, 0]}>
          <coneGeometry args={[0.22, 0.6, 12]} />
          <meshToonMaterial color="#FFD43B" emissive="#FFD43B" emissiveIntensity={0.5} />
        </mesh>
        <mesh position={[-0.28, 0.15, 0]} rotation={[0, 0, 0.7]} scale={[1, 0.45, 0.6]}>
          <sphereGeometry args={[0.38, 14, 10]} />
          <meshToonMaterial color="#51CF66" emissive="#51CF66" emissiveIntensity={0.45} />
        </mesh>
        <mesh position={[0.28, 0.15, 0]} rotation={[0, 0, -0.7]} scale={[1, 0.45, 0.6]}>
          <sphereGeometry args={[0.38, 14, 10]} />
          <meshToonMaterial color="#51CF66" emissive="#51CF66" emissiveIntensity={0.45} />
        </mesh>
      </group>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[pos[0], 0.05, pos[2] + 0.3]}>
        <ringGeometry args={[0.7, 0.95, 32]} />
        <meshBasicMaterial color="#FFD43B" transparent opacity={0.5} />
      </mesh>
    </>
  );
}

/** 2부 퀘스트를 줄 이웃 위: 통통 튀는 주황 느낌표 + 퍼지는 고리 */
function TaleMarker({ id, at, reduce }: { id: VillageId; at: string; reduce: boolean }) {
  const p = npcSpot(id, at);
  const g = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (g.current) {
      g.current.position.y = 3.7 + (reduce ? 0 : Math.abs(Math.sin(t * 3)) * 0.35);
      g.current.rotation.y = reduce ? 0 : Math.sin(t * 1.4) * 0.5;
    }
    if (ring.current && !reduce) {
      const s = 1 + (t % 1.4) * 0.8;
      ring.current.scale.set(s, s, s);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - (t % 1.4) / 1.4);
    }
  });
  return (
    <>
      <group ref={g} position={[p[0], 3.7, p[1]]}>
        <mesh>
          <sphereGeometry args={[0.42, 18, 14]} />
          <meshToonMaterial color="#FF922B" emissive="#FF922B" emissiveIntensity={0.45} />
        </mesh>
        <mesh position={[0, 0.07, 0.36]}>
          <capsuleGeometry args={[0.065, 0.2, 4, 8]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
        <mesh position={[0, -0.2, 0.38]}>
          <sphereGeometry args={[0.07, 10, 8]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
      </group>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[p[0], 0.05, p[1] + 0.3]}>
        <ringGeometry args={[0.7, 0.95, 32]} />
        <meshBasicMaterial color="#FF922B" transparent opacity={0.5} />
      </mesh>
    </>
  );
}

/* ---------- 새싹 종 ---------- */

function Bell({ leaves, night, reduce }: { leaves: number; night: boolean; reduce: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (g.current && !reduce) g.current.rotation.z = Math.sin(clock.elapsedTime * 1.6) * (leaves >= 8 ? 0.18 : 0.04);
  });
  return (
    <group position={[0, 10.9, -22]}>
      <group ref={g}>
        <mesh position={[0, -0.2, 0]}>
          <sphereGeometry args={[0.55, 18, 14, 0, Math.PI * 2, 0, Math.PI / 1.6]} />
          <meshToonMaterial color="#FFC93C" emissive="#FFC93C" emissiveIntensity={night ? 0.6 : 0.2} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -0.6, 0]}>
          <sphereGeometry args={[0.14, 10, 8]} />
          <Toon color="#E8590C" />
        </mesh>
      </group>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        const on = i < leaves;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.95, 0.1, Math.sin(a) * 0.95]} rotation={[0, -a, 0.6]} scale={on ? [1, 0.45, 0.7] : [0.6, 0.25, 0.4]}>
            <sphereGeometry args={[0.32, 10, 8]} />
            <meshToonMaterial color={on ? "#51CF66" : "#A68A64"} emissive={on ? "#51CF66" : "#000000"} emissiveIntensity={on ? 0.35 : 0} />
          </mesh>
        );
      })}
    </group>
  );
}

/* ---------- 마을 변화 ---------- */

function Mailbox() {
  return (
    <group position={[MAILBOX[0] - 0.2, 0, MAILBOX[1] + 0.4]}>
      <mesh castShadow position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 1.2, 8]} />
        <Toon color="#868E96" />
      </mesh>
      <mesh castShadow position={[0, 1.35, 0]}>
        <boxGeometry args={[0.7, 0.6, 0.5]} />
        <Toon color="#FA5252" />
      </mesh>
      <mesh position={[0, 1.66, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.25, 0.25, 0.7, 12, 1, false, 0, Math.PI]} />
        <Toon color="#FA5252" />
      </mesh>
    </group>
  );
}

function SproutRoad() {
  const pts = useMemo(() => {
    const out: [number, number][] = [];
    for (let z = 2; z >= -15; z -= 1.6) {
      out.push([-1.9, z], [1.9, z]);
    }
    return out.filter(([x, z]) => Math.hypot(x, z + 6) > 3.2);
  }, []);
  return (
    <>
      {pts.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.5, 5]} />
            <Toon color="#40C057" />
          </mesh>
          <mesh position={[0, 0.55, 0]}>
            <sphereGeometry args={[0.18, 8, 6]} />
            <Toon color="#FFD43B" />
          </mesh>
        </group>
      ))}
    </>
  );
}

function Crosswalk() {
  return (
    <group position={[0, 0.03, doorOf(SCHOOL)[1] + 2.8]}>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-2.5 + i * 1, 0, 0]}>
          <planeGeometry args={[0.55, 2.2]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      ))}
      <group position={[3.6, 0, -0.6]}>
        <mesh castShadow position={[0, 1.2, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 2.4, 8]} />
          <Toon color="#495057" />
        </mesh>
        <mesh castShadow position={[0, 2.5, 0]}>
          <boxGeometry args={[0.45, 0.9, 0.3]} />
          <Toon color="#343A40" />
        </mesh>
        <mesh position={[0, 2.72, 0.16]}>
          <sphereGeometry args={[0.13, 10, 8]} />
          <meshBasicMaterial color="#5C2B2B" />
        </mesh>
        <mesh position={[0, 2.32, 0.16]}>
          <sphereGeometry args={[0.13, 10, 8]} />
          <meshBasicMaterial color="#51CF66" />
        </mesh>
      </group>
    </group>
  );
}

function WelcomeMat() {
  return (
    <group position={[0, 0.04, -17.3]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.6, 1.2]} />
        <meshBasicMaterial color="#FF8FA3" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <planeGeometry args={[2.2, 0.8]} />
        <meshBasicMaterial color="#FFE3E3" />
      </mesh>
    </group>
  );
}

function ClassLights({ night }: { night: boolean }) {
  // 학교 창문 앞 작은 그림(별·하트·꽃) 붙이기
  const tex = useMemo(() => ["⭐", "💗", "🌼", "🐣"].map((t) => labelTexture(t, "#FFF9DB")), []);
  return (
    <group position={[0, 0, -22]}>
      {[-4.6, -2.6, 2.6, 4.6].map((x, i) => (
        <mesh key={x} position={[x, 3.3, 3.56]}>
          <planeGeometry args={[0.6, 0.2]} />
          <meshBasicMaterial map={tex[i]} transparent opacity={night ? 0.9 : 1} />
        </mesh>
      ))}
    </group>
  );
}

function Bubbles({ reduce }: { reduce: boolean }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const seeds = useMemo(() => {
    const r = seeded(5);
    return Array.from({ length: 10 }, () => ({ a: r() * Math.PI * 2, s: 0.5 + r() * 0.6, o: r() * 4, size: 0.12 + r() * 0.18 }));
  }, []);
  useFrame(({ clock }) => {
    seeds.forEach((b, i) => {
      const m = refs.current[i];
      if (!m) return;
      const t = reduce ? b.o : (clock.elapsedTime * b.s + b.o) % 4;
      m.position.set(Math.cos(b.a + t * 0.3) * (1 + t * 0.4), 1.4 + t * 1.2, -6 + Math.sin(b.a + t * 0.3) * (1 + t * 0.4));
      (m.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - t / 4);
    });
  });
  return (
    <>
      {seeds.map((b, i) => (
        <mesh key={i} ref={(el) => void (refs.current[i] = el)}>
          <sphereGeometry args={[b.size, 12, 10]} />
          <meshBasicMaterial color="#D0EBFF" transparent opacity={0.5} />
        </mesh>
      ))}
    </>
  );
}

function Steam({ reduce }: { reduce: boolean }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    refs.current.forEach((m, i) => {
      if (!m) return;
      const t = reduce ? i * 0.6 : (clock.elapsedTime * 0.5 + i * 0.6) % 1.8;
      m.position.set(SCHOOL.pos[0] + 4.5 + Math.sin(t * 3) * 0.2, 8 + t * 1.4, SCHOOL.pos[1] - 1);
      m.scale.setScalar(0.5 + t * 0.5);
      (m.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - t / 1.8);
    });
  });
  return (
    <>
      <mesh castShadow position={[SCHOOL.pos[0] + 4.5, 7, SCHOOL.pos[1] - 1]}>
        <cylinderGeometry args={[0.35, 0.4, 2.2, 10]} />
        <Toon color="#CED4DA" />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(el) => void (refs.current[i] = el)}>
          <sphereGeometry args={[0.5, 10, 8]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.5} />
        </mesh>
      ))}
    </>
  );
}

const CHERRY: Vec2[] = [off(SCHOOL.pos, -8.5, 3), off(SCHOOL.pos, 8.5, 3), off(SCHOOL.pos, -9.5, 7), off(SCHOOL.pos, 9.5, 7)];

function CherryTrees({ bloom, reduce }: { bloom: boolean; reduce: boolean }) {
  const petals = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (petals.current && bloom && !reduce) petals.current.children.forEach((m, i) => {
      const t = (clock.elapsedTime * 0.35 + i * 0.13) % 1;
      const base = CHERRY[i % CHERRY.length];
      m.position.set(base[0] + Math.sin(i * 7 + t * 6) * 1.6, 4 - t * 4, base[1] + Math.cos(i * 3 + t * 5) * 1.6);
      m.rotation.z = t * 6;
    });
  });
  return (
    <>
      {CHERRY.map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 0, z]}>
          <mesh castShadow position={[0, 1, 0]}>
            <cylinderGeometry args={[0.18, 0.26, 2, 8]} />
            <Toon color="#8B5E3C" />
          </mesh>
          <mesh castShadow position={[0, 2.6, 0]}>
            <sphereGeometry args={[1.5, 14, 12]} />
            <Toon color={bloom ? "#FFC9DE" : "#8CE99A"} />
          </mesh>
          {!bloom &&
            [0, 1, 2, 3, 4, 5].map((i) => (
              <mesh key={i} position={[Math.cos(i) * 1.3, 2.6 + Math.sin(i * 2) * 0.8, Math.sin(i) * 1.3]}>
                <sphereGeometry args={[0.16, 8, 6]} />
                <Toon color="#FF8FB1" />
              </mesh>
            ))}
        </group>
      ))}
      {bloom && (
        <group ref={petals}>
          {Array.from({ length: 24 }, (_, i) => (
            <mesh key={i}>
              <circleGeometry args={[0.1, 6]} />
              <meshBasicMaterial color="#FFB3CF" side={THREE.DoubleSide} />
            </mesh>
          ))}
        </group>
      )}
    </>
  );
}

function Banner() {
  const tex = useMemo(() => labelTexture("🌸 입학을 축하합니다 🌸", "#FFF0F6", "#D6336C"), []);
  return (
    <group position={[0, 0, -16]}>
      {[-3.4, 3.4].map((x) => (
        <mesh key={x} castShadow position={[x, 1.8, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 3.6, 8]} />
          <Toon color="#F783AC" />
        </mesh>
      ))}
      <mesh position={[0, 3.2, 0]}>
        <planeGeometry args={[6.4, 1.3]} />
        <meshBasicMaterial map={tex} side={THREE.DoubleSide} />
      </mesh>
      {[-3.4, 3.4].map((x, i) => (
        <mesh key={`b${x}`} position={[x, 3.9, 0]}>
          <sphereGeometry args={[0.35, 12, 10]} />
          <Toon color={i ? "#74C0FC" : "#FFD43B"} />
        </mesh>
      ))}
    </group>
  );
}
