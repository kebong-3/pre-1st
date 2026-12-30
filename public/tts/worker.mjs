/* 풀잎TTS 목소리를 이 기기 안에서 만드는 일꾼(화면과 따로 돌아서 놀이가 끊기지 않는다).
 * PulipTTS(Apache-2.0) 데모의 worker.js를 참고해 새로 썼다. 출처는 CREDITS.md */
import * as ort from "./vendor/ort.wasm.min.mjs";
import "./vendor/korean-g2p.js";

const CACHE = "pulip-voice-v1";
const RATE = 24000;
/** 인물마다 소리 크기가 달라지지 않게 맞추는 크기(RMS)와 넘지 않을 꼭대기 */
const LOUD = 0.14;
const PEAK = 0.92;

let session = null;
/** 이 번호보다 작은 부탁은 이미 멈춘 말이다 */
let from = 0;
let chain = Promise.resolve();

async function bytesOf(name) {
  const url = new URL(name, import.meta.url).href;
  const cache = await caches.open(CACHE).catch(() => null);
  let res = await cache?.match(url).catch(() => null);
  if (!res) {
    res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await cache?.put(url, res.clone()).catch(() => undefined);
  }
  const raw = new Uint8Array(await res.arrayBuffer());
  // 서버가 이미 풀어서 준 경우도 있어 앞 두 바이트를 본다
  if (raw[0] !== 0x1f || raw[1] !== 0x8b) return raw;
  const s = new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

async function init() {
  const cache = await caches.open(CACHE).catch(() => null);
  const kept = await cache?.keys().catch(() => []);
  // 지난번에 받아 둔 게 있으면 금방 준비된다고 먼저 알린다
  if (kept && kept.length >= 2) postMessage({ type: "soon" });
  const [wasm, model] = await Promise.all([bytesOf("ort.wasm.gz.bin"), bytesOf("model.int8.onnx.gz.bin")]);
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = { mjs: new URL("vendor/ort-wasm-simd-threaded.mjs", import.meta.url).href };
  ort.env.wasm.wasmBinary = wasm.buffer;
  session = await ort.InferenceSession.create(model, { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
  // 첫마디가 늦지 않게 한 번 소리 없이 말해 본다
  await synth({ text: "안녕!", voice: 0, speed: 1, pitch: 0, range: 1 });
  postMessage({ type: "ready" });
}

/** 앞뒤 고요를 잘라 내고, 끝을 부드럽게 줄이고, 크기를 맞춘다 */
function tidy(x) {
  let a = 0;
  let b = x.length - 1;
  while (a < x.length && Math.abs(x[a]) < 0.008) a++;
  if (a >= x.length) return new Float32Array(0);
  while (b > a && Math.abs(x[b]) < 0.008) b--;
  const out = x.slice(Math.max(0, a - 480), Math.min(x.length, b + 1320));
  const n = Math.min(192, out.length);
  for (let i = 0; i < n; i++) out[out.length - 1 - i] *= i / n;
  let sum = 0;
  let count = 0;
  let peak = 0;
  for (const v of out) {
    const m = Math.abs(v);
    if (m > peak) peak = m;
    if (m > 0.01) {
      sum += v * v;
      count++;
    }
  }
  const g = Math.min(PEAK / (peak || 1), LOUD / (Math.sqrt(sum / (count || 1)) || 1), 4);
  for (let i = 0; i < out.length; i++) out[i] *= g;
  return out;
}

async function synth({ text, voice, speed, pitch, range }) {
  const { ids, stress } = globalThis.PulipG2P.phonemize(text);
  if (ids.length <= 2) return new Float32Array(0);
  const i64 = (a) => BigInt64Array.from(a, BigInt);
  const f32 = (v) => new ort.Tensor("float32", Float32Array.of(v), [1]);
  const out = await session.run({
    tokens: new ort.Tensor("int64", i64(ids), [1, ids.length]),
    stress: new ort.Tensor("int64", i64(stress), [1, ids.length]),
    voice: new ort.Tensor("int64", i64([voice]), [1]),
    speed: f32(speed),
    pitch_shift: f32(pitch * 0.057762265),
    pitch_range: f32(range),
  });
  return tidy(Float32Array.from(out.audio.data));
}

async function say(req) {
  await new Promise((r) => setTimeout(r)); // 그사이 멈추라는 말이 왔으면 만들지 않는다
  if (req.turn < from) return;
  const t = performance.now();
  try {
    const pcm = await synth(req);
    postMessage({ type: "pcm", id: req.id, pcm, ms: performance.now() - t, rate: RATE }, [pcm.buffer]);
  } catch (e) {
    postMessage({ type: "fail", id: req.id, message: String(e?.message || e) });
  }
}

onmessage = ({ data }) => {
  if (data.type === "init") init().catch((e) => postMessage({ type: "error", message: String(e?.message || e) }));
  else if (data.type === "from") from = data.turn;
  else if (data.type === "say") chain = chain.then(() => say(data));
};
