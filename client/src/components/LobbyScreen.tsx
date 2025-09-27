import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Users, Plus } from 'lucide-react'

interface LobbyScreenProps {
  onCreateLobby: (playerName: string) => void
  onJoinLobby: (playerName: string, lobbyId: string) => void
}

export default function LobbyScreen({ onCreateLobby, onJoinLobby }: LobbyScreenProps) {
  const [playerName, setPlayerName] = useState('')
  const [lobbyId, setLobbyId] = useState('')
  const [isCreating, setIsCreating] = useState(false)

  const handleCreateLobby = () => {
    if (!playerName.trim()) return
    setIsCreating(true)
    console.log('Creating lobby for:', playerName)
    onCreateLobby(playerName.trim())
  }

  const handleJoinLobby = () => {
    if (!playerName.trim() || !lobbyId.trim()) return
    console.log('Joining lobby:', lobbyId, 'as:', playerName)
    onJoinLobby(playerName.trim(), lobbyId.trim().toUpperCase())
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-chart-2 bg-clip-text text-transparent mb-2">
            Truth or AI
          </h1>
          <p className="text-muted-foreground">
            Can you tell the difference between human truth and AI deception?
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Join the Game
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="playerName">Your Name</Label>
              <Input
                id="playerName"
                placeholder="Enter your name"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && playerName.trim() && handleCreateLobby()}
                data-testid="input-player-name"
              />
            </div>

            <div className="space-y-3">
              <Button 
                className="w-full" 
                size="lg"
                onClick={handleCreateLobby}
                disabled={!playerName.trim() || isCreating}
                data-testid="button-create-lobby"
              >
                <Plus className="h-4 w-4 mr-2" />
                {isCreating ? 'Creating...' : 'Create New Game'}
              </Button>

              <div className="relative">
                <Separator />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="bg-background px-3 text-sm text-muted-foreground">
                    or
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="lobbyId">Lobby Code</Label>
                  <Input
                    id="lobbyId"
                    placeholder="Enter 6-digit code"
                    value={lobbyId}
                    onChange={(e) => setLobbyId(e.target.value.toUpperCase())}
                    onKeyDown={(e) => e.key === 'Enter' && playerName.trim() && lobbyId.trim() && handleJoinLobby()}
                    className="font-mono text-center tracking-widest"
                    maxLength={6}
                    data-testid="input-lobby-code"
                  />
                </div>
                
                <Button 
                  variant="outline" 
                  className="w-full" 
                  size="lg"
                  onClick={handleJoinLobby}
                  disabled={!playerName.trim() || !lobbyId.trim()}
                  data-testid="button-join-lobby"
                >
                  Join Existing Game
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="mt-6 text-center text-sm text-muted-foreground">
          <p>Game works best with 3-8 players</p>
        </div>
      </div>
    </div>
  )
}