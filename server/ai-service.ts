import OpenAI from "openai";
import type { Statement, HostSettings } from "@shared/schema";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY 
});

export interface AIGenerationOptions {
  difficulty: 'easy' | 'medium' | 'hard';
  targetLength?: number;
  tone?: string;
  style?: string;
}

export class AIService {
  
  /**
   * Generate a fake statement based on a real truth statement
   * Uses advanced prompt engineering to match tone, length, and believability
   */
  async generateFakeStatement(
    truthStatement: string, 
    options: AIGenerationOptions = { difficulty: 'medium' }
  ): Promise<{ statement: Statement, believabilityScore: number }> {
    try {
      const prompt = this.buildPrompt(truthStatement, options);
      
      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: "You are an expert at creating believable fictional statements that match the style and tone of real personal anecdotes. You must respond in JSON format."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" }
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      
      const statement: Statement = {
        id: `ai_${Date.now()}`,
        text: result.fake_statement,
        type: 'ai',
        believabilityScore: result.believability_score,
        aiPromptUsed: prompt
      };

      return {
        statement,
        believabilityScore: result.believability_score || 0.7
      };

    } catch (error) {
      console.error('AI generation failed, using fallback statement:', error);
      // Fallback to a simple fake statement
      const fallback = this.generateFallbackStatement(truthStatement);
      console.log(`Using fallback statement: ${fallback.statement.text.substring(0, 50)}...`);
      return fallback;
    }
  }

  /**
   * Build sophisticated prompt based on difficulty and analysis of truth statement
   */
  private buildPrompt(truthStatement: string, options: AIGenerationOptions): string {
    const difficultyInstructions = {
      easy: "Make it somewhat obviously fake with unrealistic details or outcomes.",
      medium: "Make it believable but with subtle inconsistencies that careful readers might notice.",
      hard: "Make it extremely believable and realistic, matching the exact tone and plausibility of the original."
    };

    const basePrompt = `
Analyze this REAL personal statement: "${truthStatement}"

Your task is to create a FAKE statement that:
1. Matches the exact length (within 10% of ${truthStatement.length} characters)
2. Uses similar tone, writing style, and vocabulary
3. Follows the same narrative structure (first person, past tense, etc.)
4. ${difficultyInstructions[options.difficulty]}
5. Feels like it could be from the same person
6. Uses similar sentence structure and pacing

Key analysis points:
- Identify the tone (casual, formal, humorous, serious)
- Note specific vocabulary choices and sentence length
- Observe the level of detail provided
- Consider the type of experience being described

Respond with JSON in this exact format:
{
  "fake_statement": "Your fake statement here",
  "believability_score": 0.85,
  "tone_analysis": "Casual, humorous, self-deprecating",
  "length_match": true,
  "style_notes": "Uses colloquial language, short sentences"
}

The believability_score should be between 0.0 and 1.0 where 1.0 is perfectly believable.
    `;

    return basePrompt.trim();
  }

  /**
   * Fallback statement generator for when AI fails
   */
  private generateFallbackStatement(truthStatement: string): { statement: Statement, believabilityScore: number } {
    const fallbacks = [
      "I once trained my pet goldfish to paint watercolor landscapes and sold three of his paintings to a local art gallery for $200 each.",
      "I accidentally became the mayor of a small town for three weeks because I filled out the wrong paperwork at city hall.",
      "I discovered that my neighbor's cat has been using my WiFi password 'FluffyTuna123' to livestream on Twitch.",
      "I won a hot dog eating contest by accident when I was just trying to eat lunch at a county fair.",
      "I taught myself to juggle during a 6-hour flight delay and now perform at children's birthday parties on weekends."
    ];

    const randomFallback = fallbacks[Math.floor(Math.random() * fallbacks.length)];

    return {
      statement: {
        id: `ai_fallback_${Date.now()}`,
        text: randomFallback,
        type: 'ai',
        believabilityScore: 0.5
      },
      believabilityScore: 0.5
    };
  }

  /**
   * Analyze a statement's believability and writing style
   */
  async analyzeStatement(statement: string): Promise<{
    believabilityScore: number;
    toneAnalysis: string;
    lengthCategory: 'short' | 'medium' | 'long';
    complexityScore: number;
  }> {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: "Analyze personal statements for believability, tone, and writing characteristics. Respond in JSON format."
          },
          {
            role: "user",
            content: `
Analyze this personal statement: "${statement}"

Provide analysis in JSON format:
{
  "believability_score": 0.85,
  "tone_analysis": "casual, humorous",
  "length_category": "medium",
  "complexity_score": 0.6,
  "key_characteristics": ["first_person", "past_tense", "specific_details"]
}

believability_score: 0.0-1.0 (how realistic/believable)
length_category: short (<50 chars), medium (50-150), long (>150)
complexity_score: 0.0-1.0 (sentence structure and vocabulary complexity)
            `
          }
        ],
        response_format: { type: "json_object" }
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      
      return {
        believabilityScore: result.believability_score || 0.7,
        toneAnalysis: result.tone_analysis || "neutral",
        lengthCategory: result.length_category || "medium",
        complexityScore: result.complexity_score || 0.5
      };

    } catch (error) {
      console.error('Statement analysis failed:', error);
      return {
        believabilityScore: 0.7,
        toneAnalysis: "neutral",
        lengthCategory: statement.length < 50 ? 'short' : statement.length > 150 ? 'long' : 'medium',
        complexityScore: 0.5
      };
    }
  }

  /**
   * Generate multiple fake statements and pick the best one
   */
  async generateOptimalFakeStatement(
    truthStatement: string,
    settings: HostSettings
  ): Promise<{ statement: Statement, believabilityScore: number }> {
    const options: AIGenerationOptions = {
      difficulty: settings.aiDifficulty,
      targetLength: truthStatement.length
    };

    // For hard difficulty, generate multiple candidates and pick the best
    if (settings.aiDifficulty === 'hard') {
      const candidates = await Promise.allSettled([
        this.generateFakeStatement(truthStatement, options),
        this.generateFakeStatement(truthStatement, options),
        this.generateFakeStatement(truthStatement, options)
      ]);

      const validCandidates = candidates
        .filter((result): result is PromiseFulfilledResult<{ statement: Statement, believabilityScore: number }> => 
          result.status === 'fulfilled'
        )
        .map(result => result.value);

      if (validCandidates.length > 0) {
        // Pick the candidate with the highest believability score
        return validCandidates.reduce((best, current) => 
          current.believabilityScore > best.believabilityScore ? current : best
        );
      }
    }

    // Single generation for easy/medium or fallback
    return this.generateFakeStatement(truthStatement, options);
  }
}

export const aiService = new AIService();