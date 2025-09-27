import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Brain, Send, Lightbulb } from 'lucide-react'

interface TruthTellerViewProps {
  playerName: string
  roundNumber: number
  onSubmitStatement: (statement: string) => void
  isSubmitting?: boolean
}

export default function TruthTellerView({ playerName, roundNumber, onSubmitStatement, isSubmitting = false }: TruthTellerViewProps) {
  const [statement, setStatement] = useState('')

  const handleSubmit = () => {
    if (!statement.trim()) return
    console.log('Submitting truth statement:', statement.trim())
    onSubmitStatement(statement.trim())
  }

  const examplePrompts = [
    "I once accidentally walked into the wrong house and had dinner with strangers",
    "My pet goldfish lived for 12 years and learned tricks",
    "I found $500 in a library book and returned it to the librarian",
    "I can solve a Rubik's cube in under 30 seconds",
    "I've never broken a bone despite playing extreme sports"
  ]

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-2xl mx-auto p-4">
        <div className="space-y-6">
          <div className="text-center">
            <Badge variant="outline" className="mb-4">
              <Brain className="h-4 w-4 mr-1" />
              Truth Teller - Round {roundNumber}
            </Badge>
            <h2 className="text-3xl font-bold mb-2">Your Turn, {playerName}!</h2>
            <p className="text-muted-foreground">
              Write a true statement about yourself. Make it interesting but believable!
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-primary" />
                Write Your True Statement
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="truthStatement">Your Statement</Label>
                <Textarea
                  id="truthStatement"
                  placeholder="Enter your true statement here..."
                  value={statement}
                  onChange={(e) => setStatement(e.target.value)}
                  className="min-h-[120px] resize-none"
                  maxLength={280}
                  data-testid="textarea-truth-statement"
                />
                <div className="flex justify-between items-center text-xs text-muted-foreground">
                  <span>Make it believable but interesting!</span>
                  <span>{statement.length}/280</span>
                </div>
              </div>

              <Button
                onClick={handleSubmit}
                disabled={!statement.trim() || isSubmitting}
                className="w-full"
                size="lg"
                data-testid="button-submit-statement"
              >
                <Send className="h-4 w-4 mr-2" />
                {isSubmitting ? 'Generating AI Response...' : 'Submit Statement'}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Need Inspiration?</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground mb-3">
                  Here are some example true statements:
                </p>
                <div className="space-y-2">
                  {examplePrompts.map((prompt, index) => (
                    <div
                      key={index}
                      className="p-3 rounded-lg bg-muted/50 text-sm cursor-pointer hover-elevate"
                      onClick={() => setStatement(prompt)}
                      data-testid={`example-prompt-${index}`}
                    >
                      "{prompt}"
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-3">
                  Click any example to use it, or write your own!
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}