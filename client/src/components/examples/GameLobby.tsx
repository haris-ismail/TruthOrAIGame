import GameLobby from '../GameLobby'
import { ThemeProvider } from '../ThemeProvider'

const mockPlayers = [
  { id: '1', name: 'Alice', score: 0, isHost: true, isReady: true },
  { id: '2', name: 'Bob', score: 0, isReady: true },
  { id: '3', name: 'Charlie', score: 0, isReady: false },
]

export default function GameLobbyExample() {
  const handleStartGame = () => console.log('Starting game')
  const handleToggleReady = () => console.log('Toggling ready')

  return (
    <ThemeProvider defaultTheme="dark">
      <GameLobby
        lobbyId="ABC123"
        players={mockPlayers}
        isHost={true}
        onStartGame={handleStartGame}
        onToggleReady={handleToggleReady}
        isReady={true}
      />
    </ThemeProvider>
  )
}