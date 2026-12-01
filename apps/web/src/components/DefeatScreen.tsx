import { ResultScreen } from './ResultScreen';

interface Props {
  onPlayAgain: () => void;
  onMenu: () => void;
}

export function DefeatScreen(props: Props) {
  return (
    <ResultScreen
      {...props}
      tone="defeat"
      title="Defeat"
      message="The enemy broke through and the kingdom has fallen."
    />
  );
}
