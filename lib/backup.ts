import { sanitizePersisted, type PersistedState } from "./store";

export const BACKUP_APP = "tomorrow-first-grade";
const MAX_BYTES = 1_000_000;

/** 내보내기 파일 내용: 이 기기의 기록 그대로(이름·사진·학교 정보는 원래 저장하지 않는다) */
export function makeBackup(state: PersistedState, exportedAt: string): string {
  return JSON.stringify({ app: BACKUP_APP, version: 1, exportedAt, state }, null, 2);
}

export type ParsedBackup = { ok: true; state: PersistedState } | { ok: false; reason: string };

/** 불러오기: 크기·모양을 확인하고 칸마다 검증. 하나라도 이상하면 그 칸은 기본값 */
export function parseBackup(text: string): ParsedBackup {
  if (text.length > MAX_BYTES) return { ok: false, reason: "파일이 너무 커요. 이 앱에서 저장한 파일인지 확인해 주세요." };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: "기록 파일을 읽을 수 없어요. 이 앱에서 저장한 .json 파일을 골라 주세요." };
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return { ok: false, reason: "기록 파일 모양이 아니에요." };
  const obj = raw as Record<string, unknown>;
  // 이 앱 내보내기 파일, 또는 localStorage 값을 그대로 복사한 것({ state, version })
  const body = obj.app === BACKUP_APP || "state" in obj ? obj.state : undefined;
  if (typeof body !== "object" || body === null) return { ok: false, reason: "이 앱의 기록 파일이 아니에요." };
  return { ok: true, state: sanitizePersisted(body) };
}
