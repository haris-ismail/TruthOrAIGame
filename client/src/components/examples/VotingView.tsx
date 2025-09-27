import VotingView from '../VotingView'
import { ThemeProvider } from '../ThemeProvider'

const mockStatements = [
  { 
    id: 'statement1', 
    text: 'I once accidentally walked into the wrong house and had dinner with complete strangers who thought I was their expected guest.', 
    type: 'truth' as const 
  },
  { 
    id: 'statement2', 
    text: 'I trained my pet goldfish to paint abstract watercolors and sold three of his paintings to a local art gallery for $200 each.', 
    type: 'ai' as const 
  }
]

const mockPlayers = [
  { id: '1', name: 'Alice', score: 3, isTruthTeller: true },
  { id: '2', name: 'Bob', score: 5, hasVoted: true },
  { id: '3', name: 'Charlie', score: 2, hasVoted: false },
  { id: '4', name: 'Diana', score: 4, hasVoted: true },
]

export default function VotingViewExample() {
  const handleVote = (statementId: string) => {
    console.log('Voted for:', statementId)
  }

  return (
    <ThemeProvider defaultTheme="dark">
      <VotingView
        statements={mockStatements}
        players={mockPlayers}
        roundNumber={2}
        onVote={handleVote}
        hasVoted={false}
        votesRemaining={1}
      />
    </ThemeProvider>
  )
}