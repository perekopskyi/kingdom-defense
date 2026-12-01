import { ResultScreen } from './ResultScreen';

interface Props {
  onPlayAgain: () => void;
  onMenu: () => void;
}

export function VictoryScreen(props: Props) {
  return (
    <ResultScreen
      {...props}
      tone="victory"
      title="Victory!"
      message="The kingdom stands. Every wave has been repelled."
    />
  );
}
