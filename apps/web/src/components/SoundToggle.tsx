import { useSettingsStore } from '../stores/settingsStore';

export function SoundToggle() {
  const enabled = useSettingsStore((s) => s.soundEnabled);
  const toggle = useSettingsStore((s) => s.toggleSound);
  return (
    <button
      type="button"
      className="icon-button"
      aria-pressed={enabled}
      aria-label={enabled ? 'Mute sound' : 'Unmute sound'}
      title={enabled ? 'Mute sound (M)' : 'Unmute sound (M)'}
      onClick={toggle}
    >
      {enabled ? '♪' : '✕♪'}
    </button>
  );
}
