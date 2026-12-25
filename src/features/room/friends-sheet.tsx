import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Users } from "lucide-react";
import { useState } from "react";
import { describeGame } from "~/features/dock/settings-summary";
import { useGame } from "~/game/game-context";
import { canStart } from "~/game/setup";
import type { MessageKey } from "~/lib/i18n";
import { useLang } from "~/lib/lang-context";
import {
  type CreateRefusal,
  PlayerNameSchema,
  RoomCodeSchema,
  readRoomCode,
} from "~/room/protocol";
import { openRoom } from "~/room/open-room";
import { Sheet } from "~/ui/sheet";
import { enterRoom, loadGuest, saveGuest } from "./guest";
import { ProfilePicker } from "./profile-picker";
import { Button } from "~/ui/button";
import { InputGroup, InputGroupInput } from "~/ui/input-group";

const REFUSALS = {
  off: "refusedOff",
  dayFull: "refusedDayFull",
  yoursFull: "refusedYoursFull",
  tooFast: "refusedTooFast",
  failed: "refusedFailed",
} as const satisfies Record<CreateRefusal, MessageKey>;

interface FriendsSheetProps {
  open: boolean;
  onClose: () => void;
}

/** From the menu into a room. */
export function FriendsSheet({ open, onClose }: FriendsSheetProps) {
  const { t } = useLang();

  return (
    <Sheet open={open} onClose={onClose} title={t("withFriends")} closeLabel={t("close")}>
      <FriendsForm />
    </Sheet>
  );
}

/** Who you are, then a new room with this game, or a friend's code. */
function FriendsForm() {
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
      <span className="text-foreground/85 truncate text-sm">
        {game.title}
        <span className="text-muted-foreground ml-2">{game.detail}</span>
      </span>

      <ProfilePicker profile={profile} onChange={setProfile} />

      <Button
        onClick={() => void create()}
        disabled={!named || creating || !canStart(settings)}
        size="lg"
      >
        <Users />
        {t("createRoom")}
      </Button>
      {refused && (
        <p role="alert" className="text-warning text-center text-sm">
          {t(REFUSALS[refused])}
        </p>
      )}

      <form
        className="flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          goTo(code);
        }}
      >
        <InputGroup className="flex-1 px-4 py-1">
          <InputGroupInput
            value={code}
            onChange={(event) => setCode(readRoomCode(event.target.value))}
            aria-label={t("haveCode")}
            placeholder={t("haveCode")}
            className="short:py-1 text-base font-semibold tracking-widest placeholder:font-normal placeholder:tracking-normal"
          />
        </InputGroup>
        <Button
          type="submit"
          disabled={!named || !RoomCodeSchema.safeParse(code).success}
          variant="outline"
        >
          {t("join")}
          <ArrowRight />
        </Button>
      </form>
    </div>
  );
}
