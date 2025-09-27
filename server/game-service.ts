import { 
  type Lobby, 
  type Player, 
  type Round, 
  type Statement, 
  type VoteResult,
  type HostSettings 
} from "@shared/schema";
import { storage } from "./storage";
import { aiService } from "./ai-service";
import { nanoid } from "nanoid";

export class GameService {
  private timers: Map<string, NodeJS.Timeout> = new Map();

  /**
   * Select next Truth Teller with rotation logic
   */
  async selectTruthTeller(lobbyId: string): Promise<Player | null> {
    const lobby = await storage.getLobby(lobbyId);
    if (!lobby) return null;

    const eligiblePlayers = lobby.players.filter(p => p.isConnected);
    
    if (eligiblePlayers.length === 0) return null;

    // If repeat is not allowed, filter out players who were recently Truth Tellers
    let candidates = eligiblePlayers;
    if (!lobby.settings.allowTruthTellerRepeat) {
      const availablePlayers = eligiblePlayers.filter(p => 
        !lobby.truthTellerHistory.includes(p.id)
      );
      
      // If all players have been Truth Tellers, reset the history
      if (availablePlayers.length === 0) {
        await storage.updateLobby(lobbyId, { truthTellerHistory: [] });
        candidates = eligiblePlayers;
      } else {
        candidates = availablePlayers;
      }
    }

    // Select random Truth Teller from candidates
    const selected = candidates[Math.floor(Math.random() * candidates.length)];
    
    // Update Truth Teller history
    const updatedHistory = [...lobby.truthTellerHistory, selected.id];
    await storage.updateLobby(lobbyId, { truthTellerHistory: updatedHistory });
    
    return selected;
  }

  /**
   * Start a new round in the lobby
   */
  async startRound(lobbyId: string): Promise<Round | null> {
    const lobby = await storage.getLobby(lobbyId);
    if (!lobby) return null;

    const truthTeller = await this.selectTruthTeller(lobbyId);
    if (!truthTeller) return null;

    // Reset all player states for the new round
    for (const player of lobby.players) {
      await storage.updatePlayer(lobbyId, player.id, {
        isTruthTeller: player.id === truthTeller.id,
        hasVoted: false,
        votedFor: undefined
      });
    }

    const roundNumber = lobby.currentRound + 1;
    const round: Round = {
      number: roundNumber,
      truthTellerId: truthTeller.id,
      phase: 'truth-telling',
      startTime: new Date(),
      votes: {},
      results: []
    };

    await storage.startRound(lobbyId, round);

    // Set timer for Truth Teller submission
    this.setTruthTellingTimer(lobbyId, roundNumber, lobby.settings.truthTellingTimeLimit);

    return round;
  }

  /**
   * Handle Truth Teller statement submission
   */
  async submitTruthStatement(lobbyId: string, playerId: string, statement: string): Promise<boolean> {
    const lobby = await storage.getLobby(lobbyId);
    const currentRound = await storage.getCurrentRound(lobbyId);
    
    if (!lobby || !currentRound || currentRound.truthTellerId !== playerId) {
      return false;
    }

    // Clear truth telling timer
    this.clearTimer(`truth-${lobbyId}-${currentRound.number}`);

    // Create truth statement
    const truthStatement: Statement = {
      id: `truth_${nanoid()}`,
      text: statement,
      type: 'truth',
      authorId: playerId
    };

    // Generate AI fake statement with error handling
    let aiResult;
    try {
      console.log(`Generating AI statement for lobby ${lobbyId}, round ${currentRound.number}`);
      aiResult = await aiService.generateOptimalFakeStatement(statement, lobby.settings);
      console.log(`AI statement generated successfully: ${aiResult.statement.text.substring(0, 50)}...`);
    } catch (error) {
      console.error(`AI generation failed for lobby ${lobbyId}, using emergency fallback:`, error);
      
      // Emergency fallback - create a simple fake statement
      aiResult = {
        statement: {
          id: `ai_emergency_${Date.now()}`,
          text: "I once accidentally became a local celebrity when my sneeze was so loud it set off car alarms in the entire parking lot.",
          type: 'ai' as const,
          believabilityScore: 0.5
        },
        believabilityScore: 0.5
      };
    }
    
    // Update round with statements
    await storage.updateRound(lobbyId, currentRound.number, {
      truthStatement,
      aiStatement: aiResult.statement,
      phase: 'voting',
      votingDeadline: new Date(Date.now() + lobby.settings.votingTimeLimit * 1000)
    });

    // Set voting timer
    this.setVotingTimer(lobbyId, currentRound.number, lobby.settings.votingTimeLimit);

    return true;
  }

  /**
   * Handle player vote
   */
  async submitVote(lobbyId: string, playerId: string, statementId: string): Promise<boolean> {
    const lobby = await storage.getLobby(lobbyId);
    const currentRound = await storage.getCurrentRound(lobbyId);
    
    if (!lobby || !currentRound || currentRound.phase !== 'voting') {
      return false;
    }

    const player = lobby.players.find(p => p.id === playerId);
    if (!player || player.isTruthTeller || player.hasVoted) {
      return false;
    }

    // Update player vote status
    await storage.updatePlayer(lobbyId, playerId, { 
      hasVoted: true, 
      votedFor: statementId 
    });

    // Update round votes
    const updatedVotes = { ...currentRound.votes, [playerId]: statementId };
    await storage.updateRound(lobbyId, currentRound.number, { votes: updatedVotes });

    // Check if all eligible players have voted
    const eligibleVoters = lobby.players.filter(p => !p.isTruthTeller);
    const totalVotes = Object.keys(updatedVotes).length;

    console.log(`Vote submitted in lobby ${lobbyId}: ${totalVotes}/${eligibleVoters.length} eligible voters`)
    console.log(`Eligible voters:`, eligibleVoters.map(p => p.name))
    console.log(`Votes received from:`, Object.keys(updatedVotes))

    if (totalVotes >= eligibleVoters.length) {
      console.log(`All votes received! Processing results for lobby ${lobbyId}`)
      // All votes are in, proceed to results
      await this.processRoundResults(lobbyId, currentRound.number);
    }

    return true;
  }

  /**
   * Process round results and update scores
   */
  async processRoundResults(lobbyId: string, roundNumber: number): Promise<VoteResult[]> {
    const lobby = await storage.getLobby(lobbyId);
    const round = lobby?.rounds.find(r => r.number === roundNumber);
    
    if (!lobby || !round || !round.truthStatement || !round.aiStatement) {
      return [];
    }

    // Clear voting timer
    this.clearTimer(`voting-${lobbyId}-${roundNumber}`);

    const results: VoteResult[] = [];
    let truthTellerPoints = 0;

    // Process each vote
    for (const [playerId, votedStatementId] of Object.entries(round.votes)) {
      const player = lobby.players.find(p => p.id === playerId);
      if (!player) continue;

      const wasCorrect = votedStatementId === round.truthStatement.id;
      const pointsEarned = wasCorrect ? 1 : 0;

      if (!wasCorrect) {
        truthTellerPoints++;
      }

      // Update player score
      await storage.updatePlayer(lobbyId, playerId, {
        score: player.score + pointsEarned
      });

      results.push({
        playerId,
        playerName: player.name,
        votedFor: votedStatementId,
        wasCorrect,
        pointsEarned
      });
    }

    // Update Truth Teller score
    const truthTeller = lobby.players.find(p => p.id === round.truthTellerId);
    if (truthTeller) {
      await storage.updatePlayer(lobbyId, truthTeller.id, {
        score: truthTeller.score + truthTellerPoints
      });
    }

    // Update round with results
    await storage.updateRound(lobbyId, roundNumber, {
      phase: 'results',
      results,
      endTime: new Date()
    });

    return results;
  }

  /**
   * Check if game should end and handle end conditions
   */
  async checkGameEnd(lobbyId: string): Promise<boolean> {
    const lobby = await storage.getLobby(lobbyId);
    if (!lobby) return false;

    if (lobby.currentRound >= lobby.settings.roundCount) {
      await storage.updateLobby(lobbyId, { gamePhase: 'finished' });
      return true;
    }

    return false;
  }

  /**
   * Handle mid-round player joins
   */
  async handleMidRoundJoin(lobbyId: string, playerId: string): Promise<boolean> {
    const lobby = await storage.getLobby(lobbyId);
    if (!lobby || lobby.gamePhase !== 'active') return false;

    if (!lobby.settings.allowMidRoundJoins) return false;

    const currentRound = await storage.getCurrentRound(lobbyId);
    if (!currentRound) return false;

    // Player joins as spectator for current round
    await storage.updatePlayer(lobbyId, playerId, {
      isTruthTeller: false,
      hasVoted: false,
      isReady: true
    });

    return true;
  }

  /**
   * Set timer for Truth Teller submission phase
   */
  private setTruthTellingTimer(lobbyId: string, roundNumber: number, timeLimit: number) {
    const timerId = `truth-${lobbyId}-${roundNumber}`;
    
    this.clearTimer(timerId);
    
    const timer = setTimeout(async () => {
      console.log(`Truth telling time expired for lobby ${lobbyId}, round ${roundNumber}`);
      
      // Auto-generate a simple truth statement and proceed
      const defaultStatement = "I once had an interesting experience that I'd rather not share details about.";
      await this.submitTruthStatement(lobbyId, '', defaultStatement);
      
    }, timeLimit * 1000);

    this.timers.set(timerId, timer);
  }

  /**
   * Set timer for voting phase
   */
  private setVotingTimer(lobbyId: string, roundNumber: number, timeLimit: number) {
    const timerId = `voting-${lobbyId}-${roundNumber}`;
    
    this.clearTimer(timerId);
    
    const timer = setTimeout(async () => {
      console.log(`Voting time expired for lobby ${lobbyId}, round ${roundNumber}`);
      
      // Process results with current votes
      await this.processRoundResults(lobbyId, roundNumber);
      
    }, timeLimit * 1000);

    this.timers.set(timerId, timer);
  }

  /**
   * Clear a specific timer
   */
  private clearTimer(timerId: string) {
    const timer = this.timers.get(timerId);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(timerId);
    }
  }

  /**
   * Clear all timers for a lobby (cleanup)
   */
  clearLobbyTimers(lobbyId: string) {
    const timerIds = Array.from(this.timers.keys()).filter(id => id.includes(lobbyId));
    timerIds.forEach(id => this.clearTimer(id));
  }

  /**
   * Get remaining time for current phase
   */
  async getRemainingTime(lobbyId: string): Promise<number> {
    const lobby = await storage.getLobby(lobbyId);
    const currentRound = await storage.getCurrentRound(lobbyId);
    
    if (!lobby || !currentRound) return 0;

    const now = Date.now();
    
    if (currentRound.phase === 'truth-telling') {
      const elapsed = now - currentRound.startTime.getTime();
      return Math.max(0, lobby.settings.truthTellingTimeLimit - Math.floor(elapsed / 1000));
    }
    
    if (currentRound.phase === 'voting' && currentRound.votingDeadline) {
      return Math.max(0, Math.floor((currentRound.votingDeadline.getTime() - now) / 1000));
    }
    
    return 0;
  }

  /**
   * Handle player reconnection
   */
  async handleReconnection(lobbyId: string, playerId: string, socketId: string): Promise<boolean> {
    const player = await storage.getPlayer(lobbyId, playerId);
    if (!player) return false;

    await storage.updatePlayer(lobbyId, playerId, {
      socketId,
      isConnected: true,
      lastSeen: new Date()
    });

    return true;
  }

  /**
   * Handle player disconnection
   */
  async handleDisconnection(socketId: string): Promise<{ lobby: Lobby, player: Player } | null> {
    const result = await storage.getPlayerBySocketId(socketId);
    if (!result) return null;

    await storage.updatePlayer(result.lobby.id, result.player.id, {
      isConnected: false,
      lastSeen: new Date()
    });

    return result;
  }

  /**
   * Get game statistics
   */
  getGameStats() {
    return {
      ...storage.getStats(),
      activeTimers: this.timers.size
    };
  }
}

export const gameService = new GameService();