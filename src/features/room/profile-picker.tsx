import { Dices } from "lucide-react";
import { useLang } from "~/lib/lang-context";
import { AVATARS } from "~/room/avatars";
import { randomGuestName } from "~/room/guest-names";
import { MAX_NAME_LENGTH, type Profile, readPlayerName } from "~/room/protocol";
import { Avatar } from "./avatar";
import { AVATAR_NAMES } from "./avatar-names";
import { Button } from "~/ui/button";
import { ToggleGroup, ToggleGroupItem } from "~/ui/toggle-group";
import { InputGroup, InputGroupInput } from "~/ui/input-group";

interface ProfilePickerProps {
  profile: Profile;
  onChange: (profile: Profile) => void;
}

/** A guest's name, typed or from the dice, and one of the preset avatars. */
export function ProfilePicker({ profile, onChange }: ProfilePickerProps) {
  const { lang, t } = useLang();

  return (
    <div className="short:gap-2 flex w-full flex-col gap-3">
      <InputGroup className="short:p-1">
        <Avatar name={profile.avatar} className="short:size-8 short:text-lg size-10 text-2xl" />
        <InputGroupInput
          value={profile.name}
          onChange={(event) => onChange({ ...profile, name: readPlayerName(event.target.value) })}
          maxLength={MAX_NAME_LENGTH}
          aria-label={t.yourName}
          placeholder={t.yourName}
        />
        <Button
          onClick={() => onChange({ ...profile, name: randomGuestName(lang, profile.name) })}
          aria-label={t.randomName}
          title={t.randomName}
          variant="outline"
          size="icon"
          className="short:size-8"
        >
          <Dices className="size-5" />
        </Button>
      </InputGroup>

      <ToggleGroup
        label={t.avatar}
        value={profile.avatar}
        onChange={(avatar) => avatar && onChange({ ...profile, avatar })}
        className="grid grid-cols-8 justify-items-center gap-1.5"
      >
        {AVATARS.map((avatar) => (
          <ToggleGroupItem
            key={avatar}
            value={avatar}
            aria-label={AVATAR_NAMES[lang][avatar]}
            className="ring-good ring-offset-card rounded-full opacity-55 ring-offset-2 hover:opacity-100 aria-pressed:opacity-100 aria-pressed:ring-2"
          >
            <Avatar name={avatar} className="short:size-6 short:text-sm size-8 text-lg" />
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
