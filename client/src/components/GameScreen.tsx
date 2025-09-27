import { useState, useEffect } from 'react'
import GameHeader from './GameHeader'
import LobbyScreen from './LobbyScreen'
import GameLobby from './GameLobby'
import TruthTellerView from './TruthTellerView'
import VotingView from './VotingView'
import ResultsView from './ResultsView'

type GamePhase = 'lobby-entry' | 'lobby' | 'truth-telling' | 'voting' | 'results'

interface Player {
  id: string
  name: string
  score: number
  isHost?: boolean
  isTruthTeller?: boolean
  hasVoted?: boolean
  isReady?: boolean
}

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

export default function GameScreen() {
  const [gamePhase, setGamePhase] = useState<GamePhase>('lobby-entry')
  const [lobbyId, setLobbyId] = useState('')
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null)
  const [players, setPlayers] = useState<Player[]>([])
  const [roundNumber, setRoundNumber] = useState(1)
  const [statements, setStatements] = useState<Statement[]>([])
  const [voteResults, setVoteResults] = useState<VoteResult[]>([])
  const [hasVoted, setHasVoted] = useState(false)

  // Mock data initialization
  useEffect(() => {
    // TODO: Remove mock functionality
    if (gamePhase !== 'lobby-entry') {
      console.log('Game phase changed to:', gamePhase)
    }
  }, [gamePhase])

  const handleCreateLobby = (playerName: string) => {
    // TODO: Remove mock functionality
    const newLobbyId = Math.random().toString(36).substring(2, 8).toUpperCase()
    const newPlayer: Player = {
      id: '1',
      name: playerName,
      score: 0,
      isHost: true,
      isReady: true
    }
    
    setLobbyId(newLobbyId)
    setCurrentPlayer(newPlayer)
    setPlayers([newPlayer])
    setGamePhase('lobby')
  }

  const handleJoinLobby = (playerName: string, lobbyCode: string) => {
    // TODO: Remove mock functionality
    const newPlayer: Player = {
      id: Date.now().toString(),
      name: playerName,
      score: 0,
      isReady: false
    }
    
    setLobbyId(lobbyCode)
    setCurrentPlayer(newPlayer)
    setPlayers(prev => [...prev, newPlayer])
    setGamePhase('lobby')
  }

  const handleStartGame = () => {
    // TODO: Remove mock functionality
    // Randomly select truth teller
    const randomIndex = Math.floor(Math.random() * players.length)
    const updatedPlayers = players.map((player, index) => ({
      ...player,
      isTruthTeller: index === randomIndex,
      hasVoted: false
    }))
    
    setPlayers(updatedPlayers)
    setGamePhase('truth-telling')
    setHasVoted(false)
  }

  const handleToggleReady = () => {
    if (!currentPlayer) return
    
    const updatedPlayer = { ...currentPlayer, isReady: !currentPlayer.isReady }
    setCurrentPlayer(updatedPlayer)
    setPlayers(prev => prev.map(p => 
      p.id === currentPlayer.id ? updatedPlayer : p
    ))
  }

  const handleSubmitStatement = (truthStatement: string) => {
    // TODO: Remove mock functionality
    // Mock AI response
    const aiStatement = "I once trained my pet hamster to paint watercolor landscapes and sold three of his paintings to a local art gallery for $200 each."
    
    const newStatements: Statement[] = [
      { id: 'truth', text: truthStatement, type: 'truth' as const },
      { id: 'ai', text: aiStatement, type: 'ai' as const }
    ].sort(() => Math.random() - 0.5) // Shuffle statements
    
    setStatements(newStatements)
    setGamePhase('voting')
  }

  const handleVote = (statementId: string) => {
    if (!currentPlayer || hasVoted) return
    
    setHasVoted(true)
    
    // Update player voted status
    setPlayers(prev => prev.map(p => 
      p.id === currentPlayer.id ? { ...p, hasVoted: true } : p
    ))

    // TODO: Remove mock functionality - simulate all votes completed after a delay
    setTimeout(() => {
      const truthStatement = statements.find(s => s.type === 'truth')!
      const aiStatement = statements.find(s => s.type === 'ai')!
      
      // Mock vote results
      const mockResults: VoteResult[] = players
        .filter(p => !p.isTruthTeller)
        .map(p => {
          const wasCorrect = Math.random() > 0.4 // 60% get it right
          return {
            playerId: p.id,
            playerName: p.name,
            votedFor: wasCorrect ? truthStatement.id : aiStatement.id,
            wasCorrect,
            pointsEarned: wasCorrect ? 1 : 0
          }
        })
      
      const truthTeller = players.find(p => p.isTruthTeller)!
      const incorrectVotes = mockResults.filter(r => !r.wasCorrect).length
      
      // Update scores
      setPlayers(prev => prev.map(p => {
        if (p.isTruthTeller) {
          return { ...p, score: p.score + incorrectVotes }
        }
        const result = mockResults.find(r => r.playerId === p.id)
        return { ...p, score: p.score + (result?.pointsEarned || 0) }
      }))
      
      setVoteResults(mockResults)
      setGamePhase('results')
    }, 2000)
  }

  const handleNextRound = () => {
    setRoundNumber(prev => prev + 1)
    setStatements([])
    setVoteResults([])
    setHasVoted(false)
    handleStartGame()
  }

  const truthTeller = players.find(p => p.isTruthTeller)
  const votesRemaining = players.filter(p => !p.isTruthTeller && !p.hasVoted).length

  if (gamePhase === 'lobby-entry') {
    return (
      <LobbyScreen 
        onCreateLobby={handleCreateLobby}
        onJoinLobby={handleJoinLobby}
      />
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <GameHeader
        lobbyId={lobbyId}
        playerCount={players.length}
        gamePhase={gamePhase as Exclude<GamePhase, 'lobby-entry'>}
        roundNumber={gamePhase !== 'lobby' ? roundNumber : undefined}
      />

      {gamePhase === 'lobby' && (
        <GameLobby
          lobbyId={lobbyId}
          players={players}
          isHost={currentPlayer?.isHost || false}
          onStartGame={handleStartGame}
          onToggleReady={handleToggleReady}
          isReady={currentPlayer?.isReady || false}
        />
      )}

      {gamePhase === 'truth-telling' && currentPlayer?.isTruthTeller && (
        <TruthTellerView
          playerName={currentPlayer.name}
          roundNumber={roundNumber}
          onSubmitStatement={handleSubmitStatement}
        />
      )}

      {gamePhase === 'truth-telling' && !currentPlayer?.isTruthTeller && (
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="text-2xl font-bold">Waiting for Truth Teller</div>
            <div className="text-muted-foreground">
              {truthTeller?.name} is writing their statement...
            </div>
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          </div>
        </div>
      )}

      {gamePhase === 'voting' && !currentPlayer?.isTruthTeller && (
        <VotingView
          statements={statements}
          players={players}
          roundNumber={roundNumber}
          onVote={handleVote}
          hasVoted={hasVoted}
          votesRemaining={votesRemaining}
        />
      )}

      {gamePhase === 'voting' && currentPlayer?.isTruthTeller && (
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="text-2xl font-bold">Players are Voting</div>
            <div className="text-muted-foreground">
              Waiting for {votesRemaining} more votes...
            </div>
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          </div>
        </div>
      )}

      {gamePhase === 'results' && (
        <ResultsView
          truthStatement={statements.find(s => s.type === 'truth')!}
          aiStatement={statements.find(s => s.type === 'ai')!}
          voteResults={voteResults}
          players={players}
          roundNumber={roundNumber}
          truthTellerName={truthTeller?.name || ''}
          truthTellerPoints={voteResults.filter(r => !r.wasCorrect).length}
          onNextRound={handleNextRound}
          isHost={currentPlayer?.isHost || false}
        />
      )}
    </div>
  )
}