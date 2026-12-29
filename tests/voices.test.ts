import { describe, expect, it } from "vitest";
import { CHARACTERS } from "@/lib/cast";
import { chooseVoice, splitSentences, tunePitch, voiceGender, voiceOf, voiceParts, VOICES, type VoiceWho } from "@/lib/voices";

const ALL = Object.keys(VOICES) as VoiceWho[];

describe("인물별 목소리", () => {
  it("모든 등장인물·펫·몽글이·해설·라디오 진행자·반 친구에게 목소리가 있다", () => {
    for (const id of Object.keys(CHARACTERS)) expect(VOICES[id as VoiceWho]).toBeDefined();
    for (const id of ["pet", "mongle", "narrator", "dj", "classmate"] as const) expect(VOICES[id]).toBeDefined();
  });

  it("높낮이·빠르기는 Web Speech 범위 안이고, 알아듣기 쉽게 너무 극단적이지 않다", () => {
    for (const v of Object.values(VOICES)) {
      expect(v.pitch).toBeGreaterThanOrEqual(0.6);
      expect(v.pitch).toBeLessThanOrEqual(1.9);
      expect(v.rate).toBeGreaterThanOrEqual(0.75);
      expect(v.rate).toBeLessThanOrEqual(1.15);
      expect(v.volume).toBeGreaterThan(0);
      expect(v.volume).toBeLessThanOrEqual(1);
      expect(v.gap).toBeGreaterThanOrEqual(150);
      expect(v.gap).toBeLessThanOrEqual(800);
      expect(v.about.length).toBeGreaterThan(0);
      expect(v.about.length).toBeLessThanOrEqual(22);
      expect(v.about).toMatch(/목소리$/);
    }
  });

  it("인물마다 높낮이·빠르기 짝과 첫마디 소리가 서로 다르다", () => {
    expect(new Set(ALL.map((id) => `${VOICES[id].pitch}/${VOICES[id].rate}`)).size).toBe(ALL.length);
    const cues = ALL.map((id) => VOICES[id].cue).filter((c) => c !== "none");
    expect(new Set(cues).size).toBe(cues.length);
  });

  it("목소리가 하나뿐인 기기에서도 인물끼리 충분히 다르게 들린다", () => {
    const eff = ALL.map((id) => ({ id, p: tunePitch(VOICES[id].pitch, id, "한국어"), r: VOICES[id].rate }));
    for (let i = 0; i < eff.length; i++)
      for (let j = i + 1; j < eff.length; j++) {
        const d = Math.abs(eff[i].p - eff[j].p) + Math.abs(eff[i].r - eff[j].r) * 2;
        expect(d, `${eff[i].id}·${eff[j].id}`).toBeGreaterThanOrEqual(0.08);
      }
  });

  it("나이·성별 느낌이 설정에 드러난다", () => {
    // 할아버지는 가장 낮고 느리게, 할머니는 할아버지보다 높고 느리게, 아이는 높고 빠르게, 아기 동물은 아주 높게
    const kids = ALL.filter((id) => VOICES[id].age === "child");
    const elders = ALL.filter((id) => VOICES[id].age === "elder");
    expect(VOICES.nuri.gender).toBe("male");
    expect(VOICES.bangah.gender).toBe("female");
    expect(VOICES.nuri.pitch).toBe(Math.min(...ALL.map((id) => VOICES[id].pitch)));
    expect(VOICES.bangah.pitch).toBeGreaterThan(VOICES.nuri.pitch);
    for (const e of elders) for (const k of kids) expect(VOICES[e].rate).toBeLessThan(VOICES[k].rate);
    for (const k of kids) expect(VOICES[k].pitch).toBeGreaterThan(VOICES.bori.pitch);
    expect(VOICES.pet.age).toBe("baby");
    expect(VOICES.pet.pitch).toBe(Math.max(...ALL.map((id) => VOICES[id].pitch)));
    // 여자·남자 인물이 고루 있다
    expect(ALL.filter((id) => VOICES[id].gender === "female").length).toBeGreaterThanOrEqual(4);
    expect(ALL.filter((id) => VOICES[id].gender === "male").length).toBeGreaterThanOrEqual(4);
  });

  it("사각이는 아이들 가운데 가장 느긋하다(말은 또박또박, 쉼을 길게): 같은 말을 할 때 가장 오래 걸린다", () => {
    const line = "음… 천천히 보면 보여. 이쪽이 맞는 것 같아. 같이 해 볼래?";
    const ms = (id: VoiceWho) => voiceParts(line, id).reduce((n, p) => n + ([...p.text].length * 230) / p.rate + p.gapAfter, 0);
    const kids = ALL.filter((id) => VOICES[id].age === "child" && id !== "sagak");
    for (const k of kids) expect(ms("sagak"), k).toBeGreaterThan(ms(k));
    for (const k of kids) expect(ms("kongi")).toBeLessThanOrEqual(ms(k));
  });

  it("모르는 인물은 이야기꾼 목소리", () => {
    expect(voiceOf("note")).toBe(VOICES.narrator);
    expect(voiceOf(undefined)).toBe(VOICES.narrator);
  });
});

describe("말투 리듬", () => {
  it("문장으로 나누고, 말투 리듬대로 높낮이가 바뀐다", () => {
    expect(splitSentences("삐… 삐약. 아, 안녕…")).toEqual(["삐…", "삐약.", "아, 안녕…"]);
    const tori = voiceParts("깡총! 나는 토리야. 같이 가자!", "tori");
    expect(tori).toHaveLength(3);
    expect(tori[0].pitch).not.toBe(tori[1].pitch);
    const nabi = voiceParts("어서 와. 맛있게 먹어~", "nabi");
    expect(nabi[1].pitch).toBeGreaterThan(nabi[0].pitch);
  });

  it("대사 글자는 그대로(말끝 습관을 덧붙이지 않는다)", () => {
    const text = "어서 오렴. 할머니한테 걱정이 하나 생겼단다.";
    for (const id of ALL) expect(voiceParts(text, id).map((p) => p.text).join(" ")).toBe(text);
  });

  it("다해와 매콤이는 큰소리치다가 말줄임표 뒤에서 기가 죽는다", () => {
    const [loud, small] = voiceParts("하나도 안 매워! …물 좀.", "maekom");
    expect(small.volume).toBeLessThan(loud.volume);
    expect(small.pitch).toBeGreaterThan(loud.pitch);
    const d = voiceParts("뚝딱! …어? 이게 아닌데.", "dahae");
    expect(d[1].volume).toBeLessThan(d[0].volume);
  });

  it("질문은 끝을 올린다", () => {
    for (const id of ALL) {
      const [plain] = voiceParts("같이 가자.", id);
      const [ask] = voiceParts("같이 갈까?", id);
      expect(ask.pitch, id).toBeGreaterThan(plain.pitch);
    }
  });

  it("문장 사이 쉼: 마지막 문장 뒤는 0, 할아버지는 아이보다 넉넉히 쉰다", () => {
    const g = voiceParts("멈추고, 보고, 건너자. 서두를 것 없단다.", "nuri");
    const k = voiceParts("멈추고, 보고, 건너자. 서두를 것 없단다.", "kkokkal");
    expect(g[g.length - 1].gapAfter).toBe(0);
    expect(g[0].gapAfter).toBeGreaterThan(k[0].gapAfter);
    expect(voiceParts("나… 해 볼 수 있을까?", "popo")[0].gapAfter).toBeGreaterThan(VOICES.popo.gap);
  });

  it("어떤 대사도 조각의 높낮이·빠르기가 범위 안", () => {
    const lines = ["어흥! …놀랐어? 미안. 반가워서 그랬어.", "포항항! 큰일 났어, 큰일!", "땡! 같이 가자~", "나… 해 볼 수 있을까?", "오늘 반찬은 뭘까~?"];
    for (const id of ALL)
      for (const l of lines)
        for (const p of voiceParts(l, id)) {
          expect(p.pitch).toBeGreaterThan(0);
          expect(p.pitch).toBeLessThanOrEqual(2);
          expect(p.rate).toBeGreaterThanOrEqual(0.5);
          expect(p.rate).toBeLessThanOrEqual(1.5);
        }
  });
});

describe("기기 목소리 고르기", () => {
  const voices = [
    { name: "Microsoft SunHi Online (Natural) - Korean (Korea)", lang: "ko-KR" },
    { name: "Microsoft InJoon Online (Natural) - Korean (Korea)", lang: "ko-KR" },
    { name: "Microsoft Hyunsu Online (Natural) - Korean (Korea)", lang: "ko-KR" },
    { name: "Yuna", lang: "ko-KR" },
    { name: "Google 한국의", lang: "ko-KR" },
    { name: "Samantha", lang: "en-US" },
  ];

  it("이름 힌트로 성별을 짐작한다(female 속 male에 속지 않음)", () => {
    expect(voiceGender("Microsoft SunHi Online")).toBe("female");
    expect(voiceGender("Microsoft InJoon Online")).toBe("male");
    expect(voiceGender("Korean Female")).toBe("female");
    expect(voiceGender("Korean Male")).toBe("male");
    expect(voiceGender("Google 한국의")).toBe("female");
    expect(voiceGender("Minsu")).toBe("male");
    expect(voiceGender("한국어")).toBe("unknown");
  });

  it("여자 인물은 여성 목소리, 남자 인물은 남성 목소리를 고른다", () => {
    for (const id of ALL) {
      const v = VOICES[id];
      const got = chooseVoice(voices, id);
      expect(got?.lang).toBe("ko-KR");
      if (v.gender !== "any") expect(voiceGender(got!.name), id).toBe(v.gender);
    }
  });

  it("같은 성별 인물끼리 목소리를 나눠 쓴다", () => {
    expect(chooseVoice(voices, "nuri")?.name).not.toBe(chooseVoice(voices, "tori")?.name);
    expect(chooseVoice(voices, "bangah")?.name).not.toBe(chooseVoice(voices, "nabi")?.name);
  });

  it("아이폰·안드로이드·삼성 목소리 이름도 알아본다", () => {
    for (const n of ["Grandma (한국어(대한민국))", "Flo (한국어(대한민국))", "ko-kr-x-ism-local", "ko-KR-SMTf00"]) expect(voiceGender(n), n).toBe("female");
    for (const n of ["Grandpa (한국어(대한민국))", "Rocko (한국어(대한민국))", "ko-kr-x-kod-network", "ko-KR-SMTm00"]) expect(voiceGender(n), n).toBe("male");
  });

  it("할머니·할아버지 목소리는 어르신에게만 맡기고, 여럿이면 나눠 맡는다", () => {
    const apple = ["Yuna", "Yuna (Enhanced)", "Eddy", "Flo", "Grandma", "Grandpa", "Reed", "Rocko", "Sandy", "Shelley"].map((n) => ({ name: n, lang: "ko-KR" }));
    for (const id of ALL) {
      const got = chooseVoice(apple, id)!.name;
      if (VOICES[id].age === "elder") expect(got, id).toMatch(/^Grand/);
      else expect(got, id).not.toMatch(/^Grand/);
    }
    expect(chooseVoice(apple, "narrator")?.name).toBe("Yuna (Enhanced)");
    expect(new Set(ALL.map((id) => chooseVoice(apple, id)!.name)).size).toBeGreaterThanOrEqual(8);
    expect(chooseVoice(apple, "dahae")?.name).not.toBe(chooseVoice(apple, "banjjak")?.name);
  });

  it("바라는 성별이 없으면 다른 한국어 목소리, 한국어가 없으면 undefined", () => {
    expect(chooseVoice([{ name: "Microsoft SunHi", lang: "ko-KR" }], "nuri")?.name).toBe("Microsoft SunHi");
    expect(chooseVoice([{ name: "Samantha", lang: "en-US" }], "tori")).toBeUndefined();
    expect(chooseVoice([{ name: "한국어", lang: "ko_KR" }], "hotteok")?.name).toBe("한국어");
  });

  it("어른 남자 인물이 여성 목소리로 읽으면 더 낮게, 아이 목소리는 그대로", () => {
    expect(tunePitch(VOICES.nuri.pitch, "nuri", "Microsoft SunHi")).toBeLessThan(VOICES.nuri.pitch);
    expect(tunePitch(VOICES.nuri.pitch, "nuri", "Microsoft InJoon")).toBe(VOICES.nuri.pitch);
    expect(tunePitch(VOICES.nabi.pitch, "nabi", "Microsoft InJoon")).toBeGreaterThan(VOICES.nabi.pitch);
    expect(tunePitch(VOICES.kkokkal.pitch, "kkokkal", "Microsoft SunHi")).toBe(VOICES.kkokkal.pitch);
  });
});
