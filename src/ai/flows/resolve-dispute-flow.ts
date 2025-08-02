// resolve-dispute-flow.ts
'use server';
/**
 * @fileOverview An AI flow to assist admins in resolving disputes.
 *
 * - resolveDisputeSuggestion - A function that analyzes a dispute and suggests a resolution.
 * - ResolveDisputeInput - The input type for the function.
 * - ResolveDisputeOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ResolveDisputeInputSchema = z.object({
  disputeReason: z.string().describe('The initial reason the dispute was raised.'),
  conversation: z.array(z.object({
    sender: z.string().describe("The role of the sender (e.g., 'Shopper', 'Agent', 'Admin')."),
    message: z.string().describe("The content of the message.")
  })).describe('The full conversation history of the dispute.')
});
export type ResolveDisputeInput = z.infer<typeof ResolveDisputeInputSchema>;

const ResolveDisputeOutputSchema = z.object({
  summary: z.string().describe('A brief, neutral summary of the dispute.'),
  suggestedRuling: z.enum(['shopper', 'agent', 'unclear']).describe("Your suggested ruling. If the evidence is balanced or insufficient, choose 'unclear'."),
  reasoning: z.string().describe('A detailed explanation for your suggested ruling, citing specific messages or facts from the conversation.'),
});
export type ResolveDisputeOutput = z.infer<typeof ResolveDisputeOutputSchema>;

export async function resolveDisputeSuggestion(input: ResolveDisputeInput): Promise<ResolveDisputeOutput> {
  return resolveDisputeFlow(input);
}

const resolveDisputePrompt = ai.definePrompt({
  name: 'resolveDisputePrompt',
  input: { schema: ResolveDisputeInputSchema },
  output: { schema: ResolveDisputeOutputSchema },
  prompt: `You are an expert, impartial dispute resolution assistant for an online marketplace called DiBuy. Your task is to analyze a dispute between a Shopper and an Agent and provide a recommendation to an Admin.

You must remain neutral and base your recommendation solely on the information provided.

Dispute Details:
Initial Reason for Dispute: {{{disputeReason}}}

Conversation History:
{{#each conversation}}
- {{sender}}: "{{message}}"
{{/each}}

Please analyze the entire conversation and the initial reason. Provide a concise summary of the core issue, suggest who the ruling should favor (the 'shopper' or the 'agent'), and give a clear justification for your reasoning. If the evidence is not clear enough to make a decision, you must select 'unclear' and explain why.`,
});

const resolveDisputeFlow = ai.defineFlow(
  {
    name: 'resolveDisputeFlow',
    inputSchema: ResolveDisputeInputSchema,
    outputSchema: ResolveDisputeOutputSchema,
  },
  async (input) => {
    const { output } = await resolveDisputePrompt(input);
    return output!;
  }
);
