'use server';

/**
 * @fileOverview Assesses a player's profile for potential bad behavior when reviewing request-to-join.
 *
 * - assessPlayerReputation - A function that assesses the player reputation.
 * - AssessPlayerReputationInput - The input type for the assessPlayerReputation function.
 * - AssessPlayerReputationOutput - The return type for the assessPlayerReputation function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AssessPlayerReputationInputSchema = z.object({
  playerProfileDetails: z
    .string()
    .describe(
      'Details of the player profile, including in-game ID, reputation score and verification badges.'
    ),
});
export type AssessPlayerReputationInput = z.infer<typeof AssessPlayerReputationInputSchema>;

const AssessPlayerReputationOutputSchema = z.object({
  riskAssessment: z
    .string()
    .describe(
      'An assessment of the risk associated with the player, considering their reputation and verification status.'
    ),
  recommendation: z
    .string()
    .describe(
      'A recommendation on whether to accept or reject the player request, based on the risk assessment.'
    ),
});
export type AssessPlayerReputationOutput = z.infer<typeof AssessPlayerReputationOutputSchema>;

export async function assessPlayerReputation(input: AssessPlayerReputationInput): Promise<AssessPlayerReputationOutput> {
  return assessPlayerReputationFlow(input);
}

const assessPlayerReputationPrompt = ai.definePrompt({
  name: 'assessPlayerReputationPrompt',
  input: {schema: AssessPlayerReputationInputSchema},
  output: {schema: AssessPlayerReputationOutputSchema},
  prompt: `You are an AI assistant that assesses player profiles for potential bad behavior in online gaming.
  You will receive player profile details, including their in-game ID, reputation score and verification badges.
  Based on these details, you will assess the risk associated with the player and provide a recommendation on whether to accept or reject the player's request to join a match.

  Player Profile Details: {{{playerProfileDetails}}}

  Respond with a risk assessment and a recommendation.`,
});

const assessPlayerReputationFlow = ai.defineFlow(
  {
    name: 'assessPlayerReputationFlow',
    inputSchema: AssessPlayerReputationInputSchema,
    outputSchema: AssessPlayerReputationOutputSchema,
  },
  async input => {
    const {output} = await assessPlayerReputationPrompt(input);
    return output!;
  }
);
