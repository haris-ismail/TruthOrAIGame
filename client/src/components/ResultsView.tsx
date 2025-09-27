import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import PlayerList from './PlayerList'
import { Trophy, Brain, User, ThumbsUp, ThumbsDown, RotateCcw } from 'lucide-react'

interface Statement {
  id: string
  text: string
  type: 'truth' | 'ai'
}

interface VoteResult {
  playerId: string
  playerName: string
  votedFor: string
  wasCorrect: boolean
  pointsEarned: number
}

interface Player {
  id: string
  name: string
  score: number
  isTruthTeller?: boolean
}

interface ResultsViewProps {
  truthStatement: Statement
  aiStatement: Statement
  voteResults: VoteResult[]
  players: Player[]
  roundNumber: number
  truthTellerName: string
  truthTellerPoints: number
  onNextRound: () => void
  isHost: boolean
}

export default function ResultsView({ 
  truthStatement, 
  aiStatement, 
  voteResults, 
  players,
  roundNumber,
  truthTellerName,
  truthTellerPoints,
  onNextRound,
  isHost 
}: ResultsViewProps) {
  const correctVotes = voteResults.filter(v => v.wasCorrect).length
  const incorrectVotes = voteResults.filter(v => !v.wasCorrect).length
  
  const correctPercentage = voteResults.length > 0 
    ? Math.round((correctVotes / voteResults.length) * 100)
    : 0

  const handleNextRound = () => {
    console.log('Starting next round')
    onNextRound()
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-6xl mx-auto p-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="text-center space-y-4">
              <Badge variant="outline" className="mb-2">
                <Trophy className="h-4 w-4 mr-1" />
                Round {roundNumber} - Results
              </Badge>
              <h2 className="text-2xl font-bold">The Truth Revealed!</h2>
              
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-green-500">{correctVotes}</div>
                  <div className="text-sm text-muted-foreground">Correct Guesses</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-red-500">{incorrectVotes}</div>
                  <div className="text-sm text-muted-foreground">Fooled Players</div>
                </div>
              </div>
            </div>

            {/* Statement Reveal */}
            <div className="space-y-4">
              <Card className="border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-green-700 dark:text-green-300">
                    <User className="h-5 w-5" />
                    The TRUTH (by {truthTellerName})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-lg leading-relaxed text-green-900 dark:text-green-100">
                    "{truthStatement.text}"
                  </p>
                </CardContent>
              </Card>

              <Card className="border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-red-700 dark:text-red-300">
                    <Brain className="h-5 w-5" />
                    AI Generated FAKE
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-lg leading-relaxed text-red-900 dark:text-red-100">
                    "{aiStatement.text}"
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Vote Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle>Vote Breakdown</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center p-4 bg-muted/30 rounded-lg">
                  <div className="text-3xl font-bold mb-2">{correctPercentage}%</div>
                  <div className="text-sm text-muted-foreground">
                    of players guessed correctly
                  </div>
                </div>

                <Separator />

                <div className="space-y-3">
                  {voteResults.map((result) => (
                    <div 
                      key={result.playerId}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/20"
                      data-testid={`vote-result-${result.playerId}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2">
                          {result.wasCorrect ? (
                            <ThumbsUp className="h-4 w-4 text-green-500" />
                          ) : (
                            <ThumbsDown className="h-4 w-4 text-red-500" />
                          )}
                          <span className="font-medium">{result.playerName}</span>
                        </div>
                        <Badge 
                          variant={result.wasCorrect ? "default" : "secondary"}
                          className="text-xs"
                        >
                          {result.wasCorrect ? "Correct!" : "Fooled!"}
                        </Badge>
                      </div>
                      
                      <div className="text-sm text-muted-foreground">
                        +{result.pointsEarned} points
                      </div>
                    </div>
                  ))}
                </div>

                <Separator />

                <div className="text-center p-3 bg-primary/10 rounded-lg">
                  <div className="font-medium text-primary">
                    {truthTellerName} (Truth Teller)
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Earned +{truthTellerPoints} points from {incorrectVotes} wrong guesses
                  </div>
                </div>
              </CardContent>
            </Card>

            {isHost && (
              <Card>
                <CardContent className="p-4">
                  <Button 
                    onClick={handleNextRound}
                    className="w-full"
                    size="lg"
                    data-testid="button-next-round"
                  >
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Start Next Round
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>

          <div className="lg:col-span-1">
            <PlayerList 
              players={players}
              currentPhase="results"
              showScores={true}
            />
          </div>
        </div>
      </div>
    </div>
  )
}