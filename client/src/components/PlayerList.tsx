import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Crown, Brain, Vote, Users } from 'lucide-react'

interface Player {
  id: string
  name: string
  score: number
  isHost?: boolean
  isTruthTeller?: boolean
  hasVoted?: boolean
  isReady?: boolean
}

interface PlayerListProps {
  players: Player[]
  currentPhase: 'lobby' | 'truth-telling' | 'voting' | 'results'
  showScores?: boolean
}

export default function PlayerList({ players, currentPhase, showScores = true }: PlayerListProps) {
  const sortedPlayers = [...players].sort((a, b) => {
    if (showScores) return b.score - a.score
    if (a.isHost && !b.isHost) return -1
    if (!a.isHost && b.isHost) return 1
    return a.name.localeCompare(b.name)
  })

  const getPlayerStatus = (player: Player) => {
    if (currentPhase === 'lobby') {
      return player.isReady ? 'Ready' : 'Not Ready'
    }
    if (currentPhase === 'truth-telling' && player.isTruthTeller) {
      return 'Writing...'
    }
    if (currentPhase === 'voting' && !player.isTruthTeller) {
      return player.hasVoted ? 'Voted' : 'Voting...'
    }
    return ''
  }

  const getPlayerStatusColor = (player: Player) => {
    if (currentPhase === 'lobby') {
      return player.isReady ? 'default' : 'secondary'
    }
    if (currentPhase === 'voting' && !player.isTruthTeller) {
      return player.hasVoted ? 'default' : 'secondary'
    }
    return 'default'
  }

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold">Players ({players.length})</h3>
        {showScores && currentPhase !== 'lobby' && (
          <Badge variant="outline">Leaderboard</Badge>
        )}
      </div>
      
      <div className="space-y-3">
        {sortedPlayers.map((player, index) => (
          <div 
            key={player.id} 
            className="flex items-center justify-between p-3 rounded-lg hover-elevate border"
            data-testid={`player-${player.id}`}
          >
            <div className="flex items-center gap-3">
              <div className="relative">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="text-sm font-medium">
                    {player.name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                {player.isHost && (
                  <Crown className="h-3 w-3 text-primary absolute -top-1 -right-1" />
                )}
                {player.isTruthTeller && currentPhase === 'truth-telling' && (
                  <Brain className="h-3 w-3 text-chart-2 absolute -top-1 -right-1" />
                )}
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm truncate">{player.name}</span>
                  {player.isTruthTeller && currentPhase !== 'lobby' && (
                    <Badge variant="outline" className="text-xs px-2 py-0">
                      Truth Teller
                    </Badge>
                  )}
                </div>
                
                {showScores && currentPhase !== 'lobby' && (
                  <div className="text-xs text-muted-foreground">
                    {player.score} points
                    {index < 3 && sortedPlayers.length > 3 && (
                      <span className="ml-1">
                        {index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {currentPhase === 'voting' && !player.isTruthTeller && player.hasVoted && (
                <Vote className="h-4 w-4 text-primary" />
              )}
              
              {getPlayerStatus(player) && (
                <Badge 
                  variant={getPlayerStatusColor(player) as any}
                  className="text-xs"
                >
                  {getPlayerStatus(player)}
                </Badge>
              )}
            </div>
          </div>
        ))}
      </div>
      
      {players.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <Users className="h-8 w-8 mx-auto mb-2" />
          <p className="text-sm">No players yet</p>
        </div>
      )}
    </Card>
  )
}