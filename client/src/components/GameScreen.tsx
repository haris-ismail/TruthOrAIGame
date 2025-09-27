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

// Session storage utilities
const saveGameSession = (lobby: Lobby | null, player: Player | null, phase: GamePhase) => {
  try {
    if (lobby && player) {
      const sessionData = {
        lobby,
        player,
        phase,
        timestamp: Date.now()
      }
      localStorage.setItem('truthOrAISession', JSON.stringify(sessionData))
      console.log('Session saved:', lobby.id, player.name)
    }
  } catch (error) {
    console.error('Failed to save session:', error)
  }
}

const loadGameSession = () => {
  try {
    const sessionData = localStorage.getItem('truthOrAISession')
    if (sessionData) {
      const parsed = JSON.parse(sessionData)
      // Only restore if session is less than 30 minutes old
      if (Date.now() - parsed.timestamp < 30 * 60 * 1000) {
        console.log('Loading session:', parsed.lobby.id, parsed.player.name)
        return parsed
      }
    }
  } catch (error) {
    console.error('Failed to load session:', error)
  }
  return null
}

const clearGameSession = () => {
  localStorage.removeItem('truthOrAISession')
  console.log('Session cleared')
}

export default function GameScreen() {
  const [gamePhase, setGamePhase] = useState<GamePhase>('lobby-entry')
  const [lobby, setLobby] = useState<Lobby | null>(null)
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null)
  const [currentRound, setCurrentRound] = useState<Round | null>(null)
  const [statements, setStatements] = useState<Statement[]>([])
  const [voteResults, setVoteResults] = useState<VoteResult[]>([])
  const [remainingTime, setRemainingTime] = useState<number>(0)
  const [isConnected, setIsConnected] = useState(false)
  const [sessionRestored, setSessionRestored] = useState(false)
  const { toast } = useToast()

  // Session restoration on component mount
  useEffect(() => {
    const session = loadGameSession()
    if (session && !sessionRestored) {
      console.log('Restoring session for:', session.player.name, 'in lobby:', session.lobby.id)
      setLobby(session.lobby)
      setCurrentPlayer(session.player)
      setGamePhase(session.phase)
      setSessionRestored(true)
      
      // Attempt to reconnect to the lobby
      setTimeout(() => {
        if (session.lobby && session.player) {
          console.log('Attempting to reconnect to lobby:', session.lobby.id)
          socketService.reconnectToLobby(session.lobby.id, session.player.id)
        }
      }, 1000)
    }
  }, [sessionRestored])

  // Socket connection and event listeners (mount only)
  useEffect(() => {
    socketService.connect()
    
    const handleConnected = () => setIsConnected(true)
    const handleDisconnected = () => setIsConnected(false)
    
    const handlePlayerJoined = (player: Player) => {
      console.log('handlePlayerJoined called for player:', player.name, 'ID:', player.id)
      
      // Use function update to avoid stale closure
      setLobby(prevLobby => {
        if (!prevLobby) {
          console.log('No lobby found in handlePlayerJoined')
          return prevLobby
        }
        
        console.log('Current lobby players before join:', prevLobby.players.map(p => `${p.name}(${p.id})`))
        
        // Check if player already exists by ID OR by name (to match server logic)
        const playerExists = prevLobby.players.some(p => p.id === player.id || p.name === player.name)
        
        if (!playerExists) {
          // Remove any existing player with same name (matching server behavior)
          const filteredPlayers = prevLobby.players.filter(p => p.name !== player.name && p.id !== player.id)
          const updatedPlayers = [...filteredPlayers, player]
          console.log('Updated players after join:', updatedPlayers.map(p => `${p.name}(${p.id})`))
          const updatedLobby = { ...prevLobby, players: updatedPlayers }
          
          // Save session with updated lobby
          setCurrentPlayer(prevPlayer => {
            if (prevPlayer) {
              saveGameSession(updatedLobby, prevPlayer, gamePhase)
            }
            return prevPlayer
          })
          
          return updatedLobby
        } else {
          console.log('Player already exists in lobby, skipping duplicate add')
          return prevLobby
        }
      })
      
      toast({
        title: "Player Joined",
        description: `${player.name} joined the lobby`
      })
    }
    
    const handlePlayerLeft = (playerId: string) => {
      setLobby(prevLobby => {
        if (!prevLobby) return prevLobby
        
        const player = prevLobby.players.find(p => p.id === playerId)
        const updatedPlayers = prevLobby.players.filter(p => p.id !== playerId)
        
        if (player) {
          toast({
            title: "Player Left",
            description: `${player.name} left the lobby`
          })
        }
        
        return { ...prevLobby, players: updatedPlayers }
      })
    }
    
    const handlePlayerReady = (playerId: string, isReady: boolean) => {
      console.log(`Player ready event received: ${playerId} = ${isReady}`)
      
      // Use function updates to avoid stale closures
      setLobby(prevLobby => {
        if (!prevLobby) return prevLobby
        
        const updatedPlayers = prevLobby.players.map(player => 
          player.id === playerId ? { ...player, isReady } : player
        )
        return { ...prevLobby, players: updatedPlayers }
      })
      
      // Update current player state if it's us
      setCurrentPlayer(prevPlayer => {
        if (prevPlayer) {
          console.log(`Current player is: ${prevPlayer.name} (${prevPlayer.id})`)
          console.log(`Current player ready state: ${prevPlayer.isReady}`)
          
          if (prevPlayer.id === playerId) {
            console.log(`Updating current player ready state from ${prevPlayer.isReady} to ${isReady}`)
            return { ...prevPlayer, isReady }
          }
        }
        return prevPlayer
      })
    }
    
    const handleLobbyUpdated = (updatedLobby: Lobby) => {
      console.log(`Lobby updated event received with ${updatedLobby.players.length} players`)
      console.log(`Player names in updated lobby:`, updatedLobby.players.map(p => p.name))
      
      // Update current player first to ensure consistency  
      let updatedCurrentPlayer = currentPlayer
      if (currentPlayer) {
        const foundPlayer = updatedLobby.players.find(p => p.id === currentPlayer.id)
        if (foundPlayer) {
          console.log(`Updating current player in lobby update: ${foundPlayer.name} ready=${foundPlayer.isReady}`)
          setCurrentPlayer(foundPlayer)
          updatedCurrentPlayer = foundPlayer
        }
      }
      
      setLobby(updatedLobby)
      
      // Save session whenever lobby updates
      if (updatedCurrentPlayer) {
        saveGameSession(updatedLobby, updatedCurrentPlayer, gamePhase)
      }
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
      console.log('Round started event received:', round)
      setCurrentRound(round)
      setStatements([])
      setVoteResults([])
      
      // Use functional updates to avoid stale closure issues
      setCurrentPlayer(prevPlayer => {
        if (!prevPlayer) {
          console.log('No current player found in handleRoundStarted')
          return prevPlayer
        }
        
        const isCurrentPlayerTruthTeller = round.truthTellerId === prevPlayer.id
        console.log(`Truth teller assignment: ${round.truthTellerId}, current player: ${prevPlayer.id}, is truth teller: ${isCurrentPlayerTruthTeller}`)
        
        return {
          ...prevPlayer,
          isTruthTeller: isCurrentPlayerTruthTeller
        }
      })
      
      setLobby(prevLobby => {
        if (!prevLobby) {
          console.log('No lobby found in handleRoundStarted')
          return prevLobby
        }
        
        // Update all players' isTruthTeller status
        const updatedPlayers = prevLobby.players.map(player => ({
          ...player,
          isTruthTeller: player.id === round.truthTellerId
        }))
        
        console.log(`Updated lobby players with truth teller assignments`)
        return {
          ...prevLobby,
          players: updatedPlayers
        }
      })
      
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
    
    const handleReconnected = (lobby: Lobby, player: Player) => {
      console.log(`Reconnected event received: lobby ${lobby.id} with ${lobby.players.length} players, current player: ${player.name}`)
      
      // Update state from server response
      setLobby(lobby)
      setCurrentPlayer(player) 
      setGamePhase(lobby.gamePhase === 'lobby' ? 'lobby' : 'truth-telling')
      
      // Save session after successful reconnection
      saveGameSession(lobby, player, lobby.gamePhase === 'lobby' ? 'lobby' : 'truth-telling')
      
      // Provide user feedback
      toast({
        title: "Reconnected",
        description: "Successfully reconnected to the lobby"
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
    socketService.on('reconnected', handleReconnected)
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
      socketService.off('reconnected', handleReconnected)
      
      // Only disconnect on component unmount, not on every lobby change
      socketService.disconnect()
    }
  }, [toast]) // Removed lobby dependency to prevent unnecessary reconnections

  const handleBackToMain = () => {
    // Clear session and reset to main page
    clearGameSession()
    setLobby(null)
    setCurrentPlayer(null)
    setCurrentRound(null)
    setStatements([])
    setVoteResults([])
    setRemainingTime(0)
    setGamePhase('lobby-entry')
    setSessionRestored(false)
    
    // Disconnect from socket
    socketService.disconnect()
    
    toast({
      title: "Returned to Main Menu",
      description: "Your session has been cleared"
    })
  }

  const handleCreateLobby = async (playerName: string, settings?: any) => {
    try {
      const result = await socketService.createLobby(playerName, settings, false)
      
      if (result.success && result.lobby) {
        const hostPlayer = result.lobby.players.find(p => p.isHost)
        if (hostPlayer) {
          setLobby(result.lobby)
          setCurrentPlayer(hostPlayer)
          setGamePhase('lobby')
          // Save session after successful lobby creation
          saveGameSession(result.lobby, hostPlayer, 'lobby')
        }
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
        // Save session after successful lobby join
        saveGameSession(result.lobby, result.player, result.lobby.gamePhase === 'active' ? 'truth-telling' : 'lobby')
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
    
    console.log('Host requesting next round for lobby:', lobby.id)
    
    // Call server to start next round
    socketService.startNextRound(lobby.id, currentPlayer.id)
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
        onBackToMain={handleBackToMain}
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