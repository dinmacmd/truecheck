// Copies the on-device barcode decoder (zxing-wasm, MIT) into public/ so it's served from our own site, not a CDN.
// Runs after npm install, so it always matches the installed package version.
import { copyFileSync, mkdirSync } from "node:fs";
mkdirSync("public/zxing", { recursive: true });
copyFileSync("node_modules/zxing-wasm/dist/reader/zxing_reader.wasm", "public/zxing/zxing_reader.wasm");
