import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import PlayerList from './PlayerList'
import { Play, Copy, Check } from 'lucide-react'
import { useState } from 'react'
import type { Lobby, Player } from '@shared/schema'

interface GameLobbyProps {
  lobby: Lobby | null
  currentPlayer: Player | null
  onStartGame: () => void
  onToggleReady: () => void
}

export default function GameLobby({ lobby, currentPlayer, onStartGame, onToggleReady }: GameLobbyProps) {
  const [copied, setCopied] = useState(false)
  const [isToggling, setIsToggling] = useState(false)
  
  if (!lobby || !currentPlayer || !lobby.players) return null
  
  const players = lobby.players
  const lobbyId = lobby.id
  const isHost = currentPlayer.isHost
  const isReady = currentPlayer.isReady
  
  const readyCount = players.filter(p => p.isReady).length
  const canStartGame = players.length >= 3 && readyCount === players.length

  const handleCopyLobbyId = async () => {
    try {
      await navigator.clipboard.writeText(lobbyId)
      setCopied(true)
      console.log('Lobby ID copied:', lobbyId)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.log('Failed to copy lobby ID')
    }
  }

  const handleStartGame = () => {
    console.log('Starting game with players:', players.length)
    onStartGame()
  }

  const handleToggleReady = () => {
    if (isToggling) return // Prevent multiple clicks
    
    console.log('Toggling ready state:', !isReady)
    setIsToggling(true)
    onToggleReady()
    
    // Reset toggle state after delay
    setTimeout(() => {
      setIsToggling(false)
    }, 500)
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-4xl mx-auto p-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Game Info */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardContent className="p-6">
                <div className="text-center space-y-4">
                  <div>
                    <h2 className="text-2xl font-bold mb-2">Waiting for Players</h2>
                    <p className="text-muted-foreground">
                      Share the lobby code with your friends to get started
                    </p>
                  </div>
                  
                  <div className="flex items-center justify-center gap-2">
                    <div className="text-center">
                      <div className="text-sm text-muted-foreground mb-1">Lobby Code</div>
                      <div className="flex items-center gap-2">
                        <Badge 
                          variant="outline" 
                          className="font-mono text-2xl px-4 py-2 cursor-pointer hover-elevate"
                          onClick={handleCopyLobbyId}
                          data-testid="badge-lobby-code"
                        >
                          {lobbyId}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={handleCopyLobbyId}
                          data-testid="button-copy-lobby"
                        >
                          {copied ? (
                            <Check className="h-4 w-4 text-green-500" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        Players Ready: {readyCount}/{players.length}
                      </span>
                      <Badge variant={players.length >= 3 ? "default" : "secondary"}>
                        {players.length >= 3 ? "Ready to Start" : `Need ${3 - players.length} more`}
                      </Badge>
                    </div>

                    <div className="flex gap-3">
                      <Button
                        variant={isReady ? "secondary" : "default"}
                        onClick={handleToggleReady}
                        disabled={isToggling}
                        className="flex-1"
                        data-testid="button-toggle-ready"
                      >
                        {isToggling ? "Updating..." : (isReady ? "Not Ready" : "Ready to Play")}
                      </Button>
                      
                      {isHost && (
                        <Button
                          onClick={handleStartGame}
                          disabled={!canStartGame}
                          className="flex-1"
                          data-testid="button-start-game"
                        >
                          <Play className="h-4 w-4 mr-2" />
                          Start Game
                        </Button>
                      )}
                    </div>

                    {!canStartGame && (
                      <p className="text-xs text-muted-foreground text-center">
                        {players.length < 3 
                          ? "Need at least 3 players to start"
                          : "All players must be ready to start"
                        }
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* How to Play */}
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold mb-3">How to Play</h3>
                <div className="space-y-2 text-sm text-muted-foreground">
                  <p>1. One player becomes the Truth Teller and writes a real statement</p>
                  <p>2. AI generates a convincing fake statement</p>
                  <p>3. Everyone else votes on which statement is real</p>
                  <p>4. Points awarded for correct guesses and successful deception</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Player List */}
          <div className="lg:col-span-1">
            <PlayerList 
              players={players}
              currentPhase="lobby"
              showScores={false}
            />
          </div>
        </div>
      </div>
    </div>
  )
}