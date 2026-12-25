import { Dices } from "lucide-react";
import { useLang } from "~/lib/lang-context";
import { AVATARS } from "~/room/avatars";
import { randomGuestName } from "~/room/guest-names";
import { MAX_NAME_LENGTH, type Profile, readPlayerName } from "~/room/protocol";
import { Avatar } from "./avatar";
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
        <Avatar name={profile.avatar} className="short:size-8 size-11" />
        <InputGroupInput
          value={profile.name}
          onChange={(event) => onChange({ ...profile, name: readPlayerName(event.target.value) })}
          maxLength={MAX_NAME_LENGTH}
          aria-label={t("yourName")}
          placeholder={t("yourName")}
        />
        <Button
          onClick={() => onChange({ ...profile, name: randomGuestName(lang, profile.name) })}
          aria-label={t("randomName")}
          title={t("randomName")}
          variant="ghost"
          size="icon"
          className="short:size-8"
        >
          <Dices className="size-5" />
        </Button>
      </InputGroup>

      <ToggleGroup
        label={t("avatar")}
        value={profile.avatar}
        onChange={(avatar) => avatar && onChange({ ...profile, avatar })}
        className="grid grid-cols-8 gap-2"
      >
        {AVATARS.map((avatar) => (
          <ToggleGroupItem
            key={avatar}
            value={avatar}
            aria-label={t(`avatars.${avatar}`)}
            className="ring-good ring-offset-popover rounded-full ring-offset-2 transition hover:scale-110 aria-pressed:ring-3"
          >
            <Avatar name={avatar} className="aspect-square size-full" />
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
