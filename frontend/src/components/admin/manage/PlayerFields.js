import { PLAYER_ROLES } from "./roles";
import FormField, { dateInputValue, inputClass } from "./FormField";

// The profile inputs shared by the new-player form and the player page.
export default function PlayerFields({ game, player = {} }) {
  const roles = PLAYER_ROLES[game] ?? PLAYER_ROLES.BGMI;
  // A role saved earlier stays selectable, also when it is not one of this game's roles.
  const options = player.role && !roles.includes(player.role) ? [player.role, ...roles] : roles;
  return (
    <section className="grid gap-4 rounded-card border border-line bg-white p-5 sm:grid-cols-2">
      <FormField label="IGN (in-game name)">
        <input name="ign" required maxLength={30} defaultValue={player.ign ?? ""} className={inputClass} />
      </FormField>
      <FormField label="Role">
        <select name="role" key={game} defaultValue={player.role ?? roles[1]} className={inputClass}>
          {options.map((role) => (
            <option key={role}>{role}</option>
          ))}
        </select>
      </FormField>
      <FormField label="Real name">
        <input name="realName" defaultValue={player.realName ?? ""} className={inputClass} />
      </FormField>
      <FormField label="Photo link" hint="Optional. https://… or /images/…">
        <input name="photo" defaultValue={player.photo ?? ""} className={inputClass} />
      </FormField>
      <FormField label="Date of birth">
        <input name="dateOfBirth" type="date" defaultValue={dateInputValue(player.dateOfBirth)} className={inputClass} />
      </FormField>
      <FormField label="Hometown">
        <input name="hometown" defaultValue={player.hometown ?? ""} className={inputClass} />
      </FormField>
      <FormField label="Device">
        <input name="device" defaultValue={player.device ?? ""} className={inputClass} />
      </FormField>
      <FormField label="Pro debut">
        <input name="proDebut" type="date" defaultValue={dateInputValue(player.proDebut)} className={inputClass} />
      </FormField>
      <FormField label="Nationality">
        <input name="nationality" maxLength={40} defaultValue={player.nationality ?? ""} className={inputClass} />
      </FormField>
      <FormField label="Jersey number">
        <input name="jersey" inputMode="numeric" maxLength={4} defaultValue={player.jersey ?? ""} className={inputClass} />
      </FormField>
      <FormField label="In-game ID" hint="Only if the player has made it public.">
        <input name="inGameId" inputMode="numeric" maxLength={15} defaultValue={player.inGameId ?? ""} className={inputClass} />
      </FormField>
      <FormField label="Instagram link" hint="https://…">
        <input name="instagram" type="url" defaultValue={player.instagram ?? ""} className={inputClass} />
      </FormField>
      <FormField label="YouTube link" hint="https://…">
        <input name="youtube" type="url" defaultValue={player.youtube ?? ""} className={inputClass} />
      </FormField>
    </section>
  );
}

// Reads the PlayerFields inputs from a submitted form. Empty dates go as null.
export function readPlayerFields(form) {
  const text = (name) => String(form.get(name) ?? "");
  return {
    ign: text("ign"),
    role: text("role"),
    realName: text("realName"),
    photo: text("photo"),
    dateOfBirth: text("dateOfBirth") || null,
    hometown: text("hometown"),
    device: text("device"),
    proDebut: text("proDebut") || null,
    nationality: text("nationality"),
    jersey: text("jersey"),
    inGameId: text("inGameId"),
    instagram: text("instagram"),
    youtube: text("youtube"),
  };
}
