import GameHeader from '../GameHeader'
import { ThemeProvider } from '../ThemeProvider'

export default function GameHeaderExample() {
  return (
    <ThemeProvider defaultTheme="dark">
      <div className="space-y-4">
        <GameHeader
          lobbyId="ABC123"
          playerCount={5}
          gamePhase="voting"
          roundNumber={2}
        />
      </div>
    </ThemeProvider>
  )
}