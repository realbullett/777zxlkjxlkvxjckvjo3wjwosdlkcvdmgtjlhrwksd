import { ChevronDown } from "lucide-react";

// plain steps for people who get stuck linking; the two ways first, then one line per account
const GUIDE: [string, string[]][] = [
  ["Roblox", [
    "Card with your avatar and stats: open the widgets tab, go to Your cards, pick Roblox, type your username (not your display name), press add, then save.",
    "Icon only: open your profile on roblox.com, copy the address, tap the Roblox icon below and paste it.",
  ]],
  ["Fortnite", [
    "Card: widgets tab, Your cards, pick Fortnite, type your Epic display name exactly as it shows in game, press add, then save.",
    "Icon only: tap the Fortnite icon below and paste fortnitetracker.com/profile/all/YourName.",
    "Stats missing? In Fortnite open Settings, then Account and Privacy, and let your stats show on the leaderboard.",
  ]],
  ["Discord", [
    "Profile: in Discord turn on Developer Mode (Settings, Advanced), tap your name, Copy User ID, then paste discord.com/users/ followed by that number.",
    "Server: paste your invite link, like discord.gg/yourserver. There is also a Discord server card under widgets.",
  ]],
  ["Instagram, TikTok, X and Snapchat", [
    "Open your own profile in the app, press Share, choose Copy link, then tap the matching icon below and paste.",
  ]],
  ["YouTube, Twitch and Kick", [
    "Open your channel, copy the address and paste it under the matching icon. For a card, type the handle without the @.",
  ]],
  ["Spotify and Steam", [
    "Open your profile, choose Share or copy the page address, then paste it under the icon.",
  ]],
  ["Valorant, Minecraft and consoles", [
    "Add these as cards under widgets. Valorant needs name#tag, Minecraft your username, PlayStation your online ID and Xbox your gamertag.",
  ]],
  ["Something not listed", [
    "Use the custom link box further down: give it a name and paste any address.",
  ]],
];

export default function LinkGuide() {
  return (
    <details className="sl-surface group mb-6 rounded-[20px] p-5">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-white [&::-webkit-details-marker]:hidden">
        How to link your accounts
        <ChevronDown size={18} className="shrink-0 text-white/55 transition-transform group-open:rotate-180" />
      </summary>
      <p className="mt-3 text-sm leading-relaxed text-white/60">
        There are two ways. An <span className="text-white">icon</span> is a button on your page that opens your profile. A <span className="text-white">card</span> shows your name, picture and sometimes stats; cards are added under widgets and show in the cards layout.
      </p>
      <div className="mt-3 divide-y divide-white/10">
        {GUIDE.map(([name, steps]) => (
          <details key={name} name="link-guide" className="group/item py-1">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-2 text-sm text-white/85 hover:text-white [&::-webkit-details-marker]:hidden">
              {name}
              <ChevronDown size={16} className="shrink-0 text-white/40 transition-transform group-open/item:rotate-180" />
            </summary>
            <ol className="list-decimal space-y-1.5 pb-3 pl-5 text-[13px] leading-relaxed text-white/60">
              {steps.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </details>
        ))}
      </div>
    </details>
  );
}
