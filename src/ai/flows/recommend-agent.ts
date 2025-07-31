// RecommendAgent flow definition.
'use server';

/**
 * @fileOverview Recommends agents to shoppers based on their shopping request details.
 *
 * - recommendAgent - A function that handles the agent recommendation process.
 * - RecommendAgentInput - The input type for the recommendAgent function.
 * - RecommendAgentOutput - The return type for the recommendAgent function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const RecommendAgentInputSchema = z.object({
  requestDetails: z
    .string()
    .describe('The details of the shopping request, including the desired item, budget, and any specific preferences.'),
});
export type RecommendAgentInput = z.infer<typeof RecommendAgentInputSchema>;

const RecommendAgentOutputSchema = z.object({
  agentRecommendations: z
    .array(
      z.object({
        agentId: z.string().describe('The unique identifier of the agent.'),
        agentName: z.string().describe('The name of the agent.'),
        suitabilityScore: z
          .number()
          .describe(
            'A score indicating how well the agent matches the shopping request, higher is better.'
          ),
        reasoning: z
          .string()
          .describe(
            'Explanation of why the agent is recommended for this request.'
          ),
      })
    )
    .describe('A list of recommended agents, ordered by suitability score.'),
});
export type RecommendAgentOutput = z.infer<typeof RecommendAgentOutputSchema>;

export async function recommendAgent(input: RecommendAgentInput): Promise<RecommendAgentOutput> {
  return recommendAgentFlow(input);
}

const recommendAgentPrompt = ai.definePrompt({
  name: 'recommendAgentPrompt',
  input: {schema: RecommendAgentInputSchema},
  output: {schema: RecommendAgentOutputSchema},
  prompt: `You are an AI assistant that recommends suitable agents to shoppers based on their shopping request details.

  Analyze the shopping request details and identify the key requirements and preferences.
  Match the request to agents based on their expertise, availability, and past performance.
  Provide a suitability score for each recommended agent, indicating how well they match the request.
  Explain the reasoning behind each recommendation, highlighting the agent's strengths and relevant experience.

  Shopping Request Details: {{{requestDetails}}}

  Output the agent recommendations in the following JSON format:
  {{outputSchema}}`,
});

const recommendAgentFlow = ai.defineFlow(
  {
    name: 'recommendAgentFlow',
    inputSchema: RecommendAgentInputSchema,
    outputSchema: RecommendAgentOutputSchema,
  },
  async input => {
    const {output} = await recommendAgentPrompt(input);
    return output!;
  }
);
