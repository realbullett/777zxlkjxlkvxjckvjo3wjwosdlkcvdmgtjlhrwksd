import assert from "node:assert";
import { toRow } from "./presence.mjs";
const row = toRow(
  { nick: "boss", user: { id: "1", username: "u", avatar: "a", primary_guild: { tag: "SIRE", badge: "b", identity_guild_id: "9" } } },
  { status: "dnd", activities: [{ type: 4, state: "hi", emoji: { name: "x" } }, { type: 0, name: "Roblox" }] },
);
assert.deepStrictEqual([row.display_name, row.status, row.custom_status, row.activity_name, row.clan_tag], ["boss", "dnd", "hi", "Roblox", "SIRE"]);
assert.strictEqual(toRow({ user: { id: "2" } }).status, "offline");
console.log("presence bot checks ok");
