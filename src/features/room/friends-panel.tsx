import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, Users } from "lucide-react";
import { useState } from "react";
import { describeGame } from "~/features/dock/settings-summary";
import { useGame } from "~/game/game-context";
import { canStart } from "~/game/setup";
import type { Strings } from "~/lib/i18n";
import { useLang } from "~/lib/lang-context";
import {
  type CreateRefusal,
  PlayerNameSchema,
  RoomCodeSchema,
  readRoomCode,
} from "~/room/protocol";
import { openRoom } from "~/room/open-room";
import { enterRoom, loadGuest, saveGuest } from "./guest";
import { ProfilePicker } from "./profile-picker";

const REFUSALS = {
  off: "refusedOff",
  dayFull: "refusedDayFull",
  yoursFull: "refusedYoursFull",
  tooFast: "refusedTooFast",
  failed: "refusedFailed",
} as const satisfies Record<CreateRefusal, keyof Strings>;

interface FriendsPanelProps {
  onBack: () => void;
}

/** From the menu into a room: who you are, then a new room with this game, or a friend's code. */
export function FriendsPanel({ onBack }: FriendsPanelProps) {
  const { settings } = useGame();
  const { lang, t } = useLang();
  const navigate = useNavigate();
  const openNewRoom = useServerFn(openRoom);
  const [guest] = useState(() => loadGuest(lang));
  const [profile, setProfile] = useState(guest.profile);
  const [code, setCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [refused, setRefused] = useState<CreateRefusal | null>(null);

  const named = PlayerNameSchema.safeParse(profile.name).success;
  const game = describeGame(settings, lang, t);

  function goTo(room: string) {
    saveGuest(guest, { ...profile, name: profile.name.trim() });
    enterRoom(room);
    void navigate({ to: "/room/$code", params: { code: room } });
  }

  async function create() {
    setCreating(true);
    setRefused(null);
    // A failed call, with no connection or an unexpected answer, is a refusal like any other.
    const result = await openNewRoom({ data: { settings } }).catch(() => null);
    if (result && "code" in result) {
      goTo(result.code);
      return;
    }

    setCreating(false);
    setRefused(result?.refused ?? "failed");
  }

  return (
    <div className="short:gap-2 flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label={t.back}
          title={t.back}
          className="text-muted-foreground hover:bg-foreground/10 hover:text-foreground grid size-8 place-items-center rounded-full transition"
        >
          <ArrowLeft className="size-4" />
        </button>
        <span className="text-foreground/85 truncate text-sm">
          {game.title}
          <span className="text-muted-foreground ml-2">{game.detail}</span>
        </span>
      </div>

      <ProfilePicker profile={profile} onChange={setProfile} />

      <button
        type="button"
        onClick={() => void create()}
        disabled={!named || creating || !canStart(settings)}
        className="btn-primary short:py-2 flex items-center justify-center gap-2 py-3 text-base"
      >
        <Users className="size-4" />
        {t.createRoom}
      </button>
      {refused && (
        <p role="alert" className="text-warning text-center text-sm">
          {t[REFUSALS[refused]]}
        </p>
      )}

      <form
        className="flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          goTo(code);
        }}
      >
        <input
          value={code}
          onChange={(event) => setCode(readRoomCode(event.target.value))}
          aria-label={t.haveCode}
          placeholder={t.haveCode}
          autoComplete="off"
          spellCheck={false}
          className="short:py-2 border-border bg-field text-foreground placeholder:text-muted-foreground focus:border-good/50 min-w-0 flex-1 rounded-xl border px-4 py-2.5 font-semibold tracking-widest outline-none placeholder:font-normal placeholder:tracking-normal"
        />
        <button
          type="submit"
          disabled={!named || !RoomCodeSchema.safeParse(code).success}
          className="btn-quiet short:py-2 flex items-center gap-2 px-4 py-2.5"
        >
          {t.join}
          <ArrowRight className="size-4" />
        </button>
      </form>
    </div>
  );
}
