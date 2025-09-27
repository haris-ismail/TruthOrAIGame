import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Users, Moon, Sun } from 'lucide-react'
import { useTheme } from './ThemeProvider'

interface GameHeaderProps {
  lobbyId?: string
  playerCount: number
  gamePhase: 'lobby' | 'truth-telling' | 'voting' | 'results'
  roundNumber?: number
  remainingTime?: number
  isConnected?: boolean
  onBackToMain?: () => void
}

export default function GameHeader({ lobbyId, playerCount, gamePhase, roundNumber, remainingTime, isConnected, onBackToMain }: GameHeaderProps) {
  const { theme, setTheme } = useTheme()

  const getPhaseText = () => {
    switch (gamePhase) {
      case 'lobby': return 'Waiting for Players'
      case 'truth-telling': return 'Truth Teller Writing...'
      case 'voting': return 'Voting in Progress'
      case 'results': return 'Results'
      default: return 'Game Active'
    }
  }

  const getPhaseColor = () => {
    switch (gamePhase) {
      case 'lobby': return 'secondary'
      case 'truth-telling': return 'default'
      case 'voting': return 'default' 
      case 'results': return 'default'
      default: return 'secondary'
    }
  }

  return (
    <Card className="border-b">
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-chart-2 bg-clip-text text-transparent">
              Truth or AI
            </h1>
            {roundNumber && (
              <Badge variant="outline" className="text-sm">
                Round {roundNumber}
              </Badge>
            )}
          </div>
          
          <div className="flex items-center gap-3">
            <Badge variant={getPhaseColor() as any} className="px-3 py-1">
              {getPhaseText()}
            </Badge>
            
            <div className="flex items-center gap-1 text-muted-foreground">
              <Users className="h-4 w-4" />
              <span className="text-sm font-medium">{playerCount}</span>
            </div>
            
            {remainingTime && remainingTime > 0 && (
              <Badge variant="destructive" className="px-2 py-1">
                {Math.floor(remainingTime / 60)}:{String(remainingTime % 60).padStart(2, '0')}
              </Badge>
            )}
            
            {isConnected !== undefined && (
              <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} title={isConnected ? 'Connected' : 'Disconnected'} />
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {lobbyId && (
            <div className="text-center">
              <div className="text-xs text-muted-foreground mb-1">Lobby Code</div>
              <Badge variant="outline" className="font-mono text-base px-3 py-1">
                {lobbyId}
              </Badge>
            </div>
          )}
          
          {onBackToMain && (
            <Button
              variant="outline"
              size="sm"
              onClick={onBackToMain}
              data-testid="button-back-to-main"
            >
              Back to Main Menu
            </Button>
          )}
          
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            data-testid="button-theme-toggle"
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </Card>
  )
}