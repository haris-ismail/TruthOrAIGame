import GameScreen from '../GameScreen'
import { ThemeProvider } from '../ThemeProvider'

export default function GameScreenExample() {
  return (
    <ThemeProvider defaultTheme="dark">
      <GameScreen />
    </ThemeProvider>
  )
}