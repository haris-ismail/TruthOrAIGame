import TruthTellerView from '../TruthTellerView'
import { ThemeProvider } from '../ThemeProvider'

export default function TruthTellerViewExample() {
  const handleSubmitStatement = (statement: string) => {
    console.log('Submitted statement:', statement)
  }

  return (
    <ThemeProvider defaultTheme="dark">
      <TruthTellerView
        playerName="Alice"
        roundNumber={1}
        onSubmitStatement={handleSubmitStatement}
      />
    </ThemeProvider>
  )
}