import LobbyScreen from '../LobbyScreen'
import { ThemeProvider } from '../ThemeProvider'

export default function LobbyScreenExample() {
  const handleCreateLobby = (playerName: string) => {
    console.log('Creating lobby for:', playerName)
  }

  const handleJoinLobby = (playerName: string, lobbyId: string) => {
    console.log('Joining lobby:', lobbyId, 'as:', playerName)
  }

  return (
    <ThemeProvider defaultTheme="dark">
      <LobbyScreen 
        onCreateLobby={handleCreateLobby}
        onJoinLobby={handleJoinLobby}
      />
    </ThemeProvider>
  )
}