// JSON 导出与 URL Hash 分享编解码（纯前端，零外部依赖）
import { serializeLens, deserializeLens } from "../lens/schema.mjs";

export function toJson(sys) {
  return serializeLens(sys);
}

export function fromJson(text) {
  return deserializeLens(text);
}

/** 将 UTF-8 字符串编码为 URL 安全的 Base64URL */
export function encodeSharePayload(sys) {
  const json = serializeLens(sys);
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** 从 Base64URL 解码回 LensSystem */
export function decodeSharePayload(encoded) {
  if (!encoded) return null;
  const padded = encoded.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((encoded.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const json = new TextDecoder().decode(bytes);
  return deserializeLens(json);
}
