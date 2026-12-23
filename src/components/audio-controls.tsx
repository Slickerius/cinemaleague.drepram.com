import { MusicNotesIcon, SpeakerHighIcon, SpeakerLowIcon, SpeakerXIcon } from "@phosphor-icons/react";

export const MAX_VOLUME = 10;

export function MusicSwitch({ playing, label, disabled, onToggle }: { playing: boolean; label: string; disabled: boolean; onToggle: () => void }) {
  return (
    <button className="music-switch" type="button" data-audio-toggle="music" aria-label={label} aria-pressed={playing} title={label} disabled={disabled} onClick={onToggle}>
      <MusicNotesIcon className="icon" weight="fill" aria-hidden="true" />
      <span className="switch" aria-hidden="true"><i /></span>
    </button>
  );
}

export function VolumeControl({ volume, onChange, onToggleMute }: { volume: number; onChange: (volume: number) => void; onToggleMute: () => void }) {
  const Speaker = volume === 0 ? SpeakerXIcon : volume > MAX_VOLUME / 2 ? SpeakerHighIcon : SpeakerLowIcon;
  const label = volume === 0 ? "Unmute" : "Mute";
  return (
    <div className="volume-control">
      <button className="mute-button" type="button" aria-label={label} title={label} onClick={onToggleMute}><Speaker className="icon" weight="fill" aria-hidden="true" /></button>
      <input
        className="volume-slider"
        type="range"
        min={0}
        max={MAX_VOLUME}
        value={volume}
        aria-label="Volume"
        aria-valuetext={volume === 0 ? "Muted" : `${volume} of ${MAX_VOLUME}`}
        style={{ "--fill": `${volume / MAX_VOLUME * 100}%` } as React.CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}
