import { ThemeProvider } from '../ThemeProvider'

export default function ThemeProviderExample() {
  return (
    <ThemeProvider defaultTheme="dark">
      <div className="p-8 space-y-4">
        <h3 className="text-xl font-bold">Theme Provider Active</h3>
        <p className="text-muted-foreground">Dark mode is enabled by default for the gaming experience.</p>
      </div>
    </ThemeProvider>
  )
}