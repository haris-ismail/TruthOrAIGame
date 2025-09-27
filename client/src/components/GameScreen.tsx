import { useState, useEffect } from 'react'
import GameHeader from './GameHeader'
import LobbyScreen from './LobbyScreen'
import GameLobby from './GameLobby'
import TruthTellerView from './TruthTellerView'
import VotingView from './VotingView'
import ResultsView from './ResultsView'
import { socketService } from '@/lib/socket'
import { useToast } from '@/hooks/use-toast'
import type { Lobby, Player, Statement, VoteResult, Round } from '@shared/schema'

type GamePhase = 'lobby-entry' | 'lobby' | 'truth-telling' | 'voting' | 'results'

export default function GameScreen() {
  const [gamePhase, setGamePhase] = useState<GamePhase>('lobby-entry')
  const [lobby, setLobby] = useState<Lobby | null>(null)
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null)
  const [currentRound, setCurrentRound] = useState<Round | null>(null)
  const [statements, setStatements] = useState<Statement[]>([])
  const [voteResults, setVoteResults] = useState<VoteResult[]>([])
  const [remainingTime, setRemainingTime] = useState<number>(0)
  const [isConnected, setIsConnected] = useState(false)
  const { toast } = useToast()

  // Socket connection and event listeners
  useEffect(() => {
    socketService.connect()
    
    const handleConnected = () => setIsConnected(true)
    const handleDisconnected = () => setIsConnected(false)
    
    const handlePlayerJoined = (player: Player) => {
      if (lobby) {
        const updatedPlayers = [...lobby.players, player]
        setLobby({ ...lobby, players: updatedPlayers })
      }
      toast({
        title: "Player Joined",
        description: `${player.name} joined the lobby`
      })
    }
    
    const handlePlayerLeft = (playerId: string) => {
      if (lobby) {
        const player = lobby.players.find(p => p.id === playerId)
        const updatedPlayers = lobby.players.filter(p => p.id !== playerId)
        setLobby({ ...lobby, players: updatedPlayers })
        
        if (player) {
          toast({
            title: "Player Left",
            description: `${player.name} left the lobby`
          })
        }
      }
    }
    
    const handlePlayerReady = (playerId: string, isReady: boolean) => {
      console.log(`Player ready event received: ${playerId} = ${isReady}`)
      if (currentPlayer) {
        console.log(`Current player is: ${currentPlayer.name} (${currentPlayer.id})`)
        console.log(`Current player ready state: ${currentPlayer.isReady}`)
      }
      
      if (lobby) {
        const updatedPlayers = lobby.players.map(player => 
          player.id === playerId ? { ...player, isReady } : player
        )
        setLobby({ ...lobby, players: updatedPlayers })
        
        // Update current player state if it's us
        if (currentPlayer && currentPlayer.id === playerId) {
          console.log(`Updating current player ready state from ${currentPlayer.isReady} to ${isReady}`)
          setCurrentPlayer({ ...currentPlayer, isReady })
        }
      }
    }
    
    const handleLobbyUpdated = (updatedLobby: Lobby) => {
      console.log(`Lobby updated event received with ${updatedLobby.players.length} players`)
      
      // Update current player first to ensure consistency
      if (currentPlayer) {
        const updatedCurrentPlayer = updatedLobby.players.find(p => p.id === currentPlayer.id)
        if (updatedCurrentPlayer) {
          console.log(`Updating current player in lobby update: ${updatedCurrentPlayer.name} ready=${updatedCurrentPlayer.isReady}`)
          setCurrentPlayer(updatedCurrentPlayer)
        }
      }
      
      setLobby(updatedLobby)
    }
    
    const handleGameStarted = (updatedLobby: Lobby) => {
      setLobby(updatedLobby)
      setGamePhase('truth-telling')
      toast({
        title: "Game Started!",
        description: "The game has begun. Good luck!"
      })
    }
    
    const handleRoundStarted = (round: Round) => {
      setCurrentRound(round)
      setStatements([])
      setVoteResults([])
      
      if (round.phase === 'truth-telling') {
        setGamePhase('truth-telling')
      }
    }
    
    const handleStatementsReady = (truthStatement: Statement, aiStatement: Statement) => {
      setStatements([truthStatement, aiStatement])
      setGamePhase('voting')
    }
    
    const handleRoundResults = (results: VoteResult[], truthTeller: Player) => {
      setVoteResults(results)
      setGamePhase('results')
      
      // Update player scores in lobby
      if (lobby) {
        const updatedPlayers = lobby.players.map(player => {
          const result = results.find(r => r.playerId === player.id)
          return result ? { ...player, score: player.score + result.pointsEarned } : player
        })
        setLobby({ ...lobby, players: updatedPlayers })
      }
    }
    
    const handleGameEnded = (finalScores: Player[]) => {
      if (lobby) {
        setLobby({ ...lobby, players: finalScores, gamePhase: 'finished' })
      }
      toast({
        title: "Game Ended!",
        description: "Thanks for playing!"
      })
    }
    
    const handleTimeUpdate = (time: number) => {
      setRemainingTime(time)
    }
    
    const handleError = (message: string) => {
      toast({
        title: "Error",
        description: message,
        variant: "destructive"
      })
    }
    
    // Register event listeners
    console.log('Registering Socket.IO event listeners...')
    socketService.on('connected', handleConnected)
    socketService.on('disconnected', handleDisconnected)
    socketService.on('playerJoined', handlePlayerJoined)
    socketService.on('playerLeft', handlePlayerLeft)
    socketService.on('playerReady', handlePlayerReady)
    socketService.on('lobbyUpdated', handleLobbyUpdated)
    socketService.on('gameStarted', handleGameStarted)
    socketService.on('roundStarted', handleRoundStarted)
    socketService.on('statementsReady', handleStatementsReady)
    socketService.on('roundResults', handleRoundResults)
    socketService.on('gameEnded', handleGameEnded)
    socketService.on('timeUpdate', handleTimeUpdate)
    socketService.on('error', handleError)
    console.log('Socket.IO event listeners registered.')
    
    return () => {
      // Clean up event listeners
      socketService.off('connected', handleConnected)
      socketService.off('disconnected', handleDisconnected)
      socketService.off('playerJoined', handlePlayerJoined)
      socketService.off('playerLeft', handlePlayerLeft)
      socketService.off('playerReady', handlePlayerReady)
      socketService.off('lobbyUpdated', handleLobbyUpdated)
      socketService.off('gameStarted', handleGameStarted)
      socketService.off('roundStarted', handleRoundStarted)
      socketService.off('statementsReady', handleStatementsReady)
      socketService.off('roundResults', handleRoundResults)
      socketService.off('gameEnded', handleGameEnded)
      socketService.off('timeUpdate', handleTimeUpdate)
      socketService.off('error', handleError)
      
      socketService.disconnect()
    }
  }, [lobby, toast])

  const handleCreateLobby = async (playerName: string, settings?: any) => {
    try {
      const result = await socketService.createLobby(playerName, settings, false)
      
      if (result.success && result.lobby) {
        setLobby(result.lobby)
        const hostPlayer = result.lobby.players.find(p => p.isHost)
        if (hostPlayer) {
          setCurrentPlayer(hostPlayer)
        }
        setGamePhase('lobby')
      } else {
        toast({
          title: "Failed to create lobby",
          description: result.error || "Unknown error",
          variant: "destructive"
        })
      }
    } catch (error) {
      console.error('Error creating lobby:', error)
      toast({
        title: "Failed to create lobby",
        description: "Please try again",
        variant: "destructive"
      })
    }
  }

  const handleJoinLobby = async (playerName: string, lobbyCode: string) => {
    try {
      const result = await socketService.joinLobby(playerName, lobbyCode)
      
      if (result.success && result.lobby && result.player) {
        setLobby(result.lobby)
        setCurrentPlayer(result.player)
        setGamePhase(result.lobby.gamePhase === 'active' ? 'truth-telling' : 'lobby')
      } else {
        toast({
          title: "Failed to join lobby",
          description: result.error || "Unknown error",
          variant: "destructive"
        })
      }
    } catch (error) {
      console.error('Error joining lobby:', error)
      toast({
        title: "Failed to join lobby",
        description: "Please try again",
        variant: "destructive"
      })
    }
  }

  const handleStartGame = () => {
    if (!lobby || !currentPlayer?.isHost) return
    
    socketService.startGame(lobby.id, currentPlayer.id)
  }

  const handleToggleReady = () => {
    if (!lobby || !currentPlayer) return
    
    socketService.toggleReady(lobby.id, currentPlayer.id)
  }

  const handleSubmitStatement = (statement: string) => {
    if (!lobby || !currentPlayer) return
    
    socketService.submitStatement(lobby.id, currentPlayer.id, statement)
  }

  const handleVote = (statementId: string) => {
    if (!lobby || !currentPlayer || currentPlayer.hasVoted) return
    
    socketService.vote(lobby.id, currentPlayer.id, statementId)
    
    // Vote handling is now done via socket events
    
    // Vote handling is now managed by socket events
  }

  const handleNextRound = () => {
    if (!lobby || !currentPlayer?.isHost) return
    
    // Start new round (handled by server)
    const nextRoundNumber = (currentRound?.number || 0) + 1
    if (nextRoundNumber <= lobby.settings.roundCount) {
      setStatements([])
      setVoteResults([])
      setGamePhase('truth-telling')
    }
  }

  const truthTeller = lobby?.players.find(p => p.isTruthTeller)
  const votesRemaining = lobby?.players.filter(p => !p.isTruthTeller && !p.hasVoted).length || 0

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
        lobbyId={lobby?.id || ''}
        playerCount={lobby?.players.length || 0}
        gamePhase={gamePhase as Exclude<GamePhase, 'lobby-entry'>}
        roundNumber={gamePhase !== 'lobby' ? currentRound?.number : undefined}
        remainingTime={remainingTime}
        isConnected={isConnected}
      />

      {gamePhase === 'lobby' && (
        <GameLobby
          lobby={lobby}
          currentPlayer={currentPlayer}
          onToggleReady={handleToggleReady}
          onStartGame={handleStartGame}
        />
      )}

      {gamePhase === 'truth-telling' && currentPlayer?.isTruthTeller && (
        <TruthTellerView
          playerName={currentPlayer.name}
          roundNumber={currentRound?.number || 1}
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
          players={lobby?.players || []}
          roundNumber={currentRound?.number || 1}
          onVote={handleVote}
          hasVoted={currentPlayer?.hasVoted || false}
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
          players={lobby?.players || []}
          roundNumber={currentRound?.number || 1}
          truthTellerName={truthTeller?.name || ''}
          truthTellerPoints={voteResults.filter(r => !r.wasCorrect).length}
          onNextRound={handleNextRound}
          isHost={currentPlayer?.isHost || false}
        />
      )}
    </div>
  )
}