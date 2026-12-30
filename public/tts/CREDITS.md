# 읽어 주는 목소리 출처

## 풀잎TTS (PulipTTS)
- 만든 곳: https://github.com/heavyrain39/PulipTTS (Apache License 2.0 — `LICENSE-PulipTTS.txt`, `NOTICE-PulipTTS.txt`)
- 쓴 파일: `model.int8.onnx.gz.bin`(원본 `docs/assets/model.int8.onnx.gz`, 이름만 바꿈), `vendor/korean-g2p.js`(원본 그대로)
- `worker.mjs`는 원본 데모의 `docs/js/worker.js`를 참고해 이 앱에 맞게 새로 썼습니다.
- 풀잎·서리·바람 캐릭터 그림은 Apache-2.0에 들어 있지 않아 쓰지 않습니다.
- 목소리는 글로 설계한 합성 목소리입니다. 진짜 사람의 녹음이나 복제가 아닙니다.

## ONNX Runtime Web 1.20.1
- https://github.com/microsoft/onnxruntime (MIT License)
- 쓴 파일: `ort.wasm.gz.bin`(압축만 함), `vendor/ort.wasm.min.mjs`, `vendor/ort-wasm-simd-threaded.mjs`(소스맵 주석만 지움)

MIT License — Copyright (c) Microsoft Corporation

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
