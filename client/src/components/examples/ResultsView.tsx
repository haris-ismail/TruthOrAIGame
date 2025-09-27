import ResultsView from '../ResultsView'
import { ThemeProvider } from '../ThemeProvider'

const truthStatement = { 
  id: 'truth', 
  text: 'I once accidentally walked into the wrong house and had dinner with complete strangers.', 
  type: 'truth' as const 
}

const aiStatement = { 
  id: 'ai', 
  text: 'I trained my pet goldfish to paint watercolors and sold his paintings to an art gallery.', 
  type: 'ai' as const 
}

const mockVoteResults = [
  { playerId: '2', playerName: 'Bob', votedFor: 'truth', wasCorrect: true, pointsEarned: 1 },
  { playerId: '3', playerName: 'Charlie', votedFor: 'ai', wasCorrect: false, pointsEarned: 0 },
  { playerId: '4', playerName: 'Diana', votedFor: 'truth', wasCorrect: true, pointsEarned: 1 },
]

const mockPlayers = [
  { id: '1', name: 'Alice', score: 4, isTruthTeller: true },
  { id: '2', name: 'Bob', score: 6 },
  { id: '3', name: 'Charlie', score: 2 },
  { id: '4', name: 'Diana', score: 5 },
]

export default function ResultsViewExample() {
  const handleNextRound = () => console.log('Starting next round')

  return (
    <ThemeProvider defaultTheme="dark">
      <ResultsView
        truthStatement={truthStatement}
        aiStatement={aiStatement}
        voteResults={mockVoteResults}
        players={mockPlayers}
        roundNumber={2}
        truthTellerName="Alice"
        truthTellerPoints={1}
        onNextRound={handleNextRound}
        isHost={true}
      />
    </ThemeProvider>
  )
}