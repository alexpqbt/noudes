import { randomInt } from "crypto";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

export default function randomCharacters(length = 5) {
  return Array.from({ length }, () => CHARS[randomInt(CHARS.length)]).join("");
}
