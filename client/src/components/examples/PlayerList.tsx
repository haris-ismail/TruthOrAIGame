import PlayerList from '../PlayerList'

const mockPlayers = [
  { id: '1', name: 'Alice', score: 5, isHost: true, isReady: true },
  { id: '2', name: 'Bob', score: 3, isTruthTeller: true, isReady: true },
  { id: '3', name: 'Charlie', score: 7, hasVoted: true, isReady: true },
  { id: '4', name: 'Diana', score: 2, hasVoted: false, isReady: false },
]

export default function PlayerListExample() {
  return (
    <div className="max-w-sm">
      <PlayerList
        players={mockPlayers}
        currentPhase="voting"
        showScores={true}
      />
    </div>
  )
}