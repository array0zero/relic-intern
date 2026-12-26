// MediaPipeの実行ファイルを自サイトから配信するため、node_modulesからコピーする。
import { cpSync, mkdirSync } from 'node:fs'

const from = new URL('../node_modules/@mediapipe/tasks-vision/wasm/', import.meta.url)
const to = new URL('../public/mediapipe/', import.meta.url)
mkdirSync(to, { recursive: true })
for (const name of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) {
  cpSync(new URL(name, from), new URL(name, to))
}
