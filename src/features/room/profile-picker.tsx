import { Dices } from "lucide-react";
import { useLang } from "~/lib/lang-context";
import { AVATARS } from "~/room/avatars";
import { randomGuestName } from "~/room/guest-names";
import { MAX_NAME_LENGTH, type Profile, readPlayerName } from "~/room/protocol";
import { Avatar } from "./avatar";
import { AVATAR_NAMES } from "./avatar-names";

interface ProfilePickerProps {
  profile: Profile;
  onChange: (profile: Profile) => void;
}

/** A guest's name, typed or from the dice, and one of the preset avatars. */
export function ProfilePicker({ profile, onChange }: ProfilePickerProps) {
  const { lang, t } = useLang();

  return (
    <div className="short:gap-2 flex w-full flex-col gap-3">
      <div className="short:p-1 flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-950/60 p-1.5 transition focus-within:border-emerald-400/50">
        <Avatar name={profile.avatar} className="short:size-8 short:text-lg size-10 text-2xl" />
        <input
          value={profile.name}
          onChange={(event) => onChange({ ...profile, name: readPlayerName(event.target.value) })}
          maxLength={MAX_NAME_LENGTH}
          aria-label={t.yourName}
          placeholder={t.yourName}
          autoComplete="off"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent py-1.5 text-lg text-white outline-none placeholder:text-slate-500"
        />
        <button
          type="button"
          onClick={() => onChange({ ...profile, name: randomGuestName(lang, profile.name) })}
          aria-label={t.randomName}
          title={t.randomName}
          className="btn-quiet short:size-8 grid size-10 shrink-0 place-items-center"
        >
          <Dices className="size-5" />
        </button>
      </div>

      <fieldset className="grid grid-cols-8 justify-items-center gap-1.5">
        <legend className="sr-only">{t.avatar}</legend>
        {AVATARS.map((avatar) => (
          <button
            key={avatar}
            type="button"
            aria-label={AVATAR_NAMES[lang][avatar]}
            aria-pressed={profile.avatar === avatar}
            onClick={() => onChange({ ...profile, avatar })}
            className="rounded-full opacity-55 ring-emerald-400 ring-offset-2 ring-offset-slate-900 transition hover:opacity-100 aria-pressed:opacity-100 aria-pressed:ring-2"
          >
            <Avatar name={avatar} className="short:size-6 short:text-sm size-8 text-lg" />
          </button>
        ))}
      </fieldset>
    </div>
  );
}
