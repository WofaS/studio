
'use server';
/**
 * @fileOverview Suggests a reply to a support ticket.
 *
 * - suggestReply - A function that suggests a reply to a support ticket.
 * - SuggestReplyInput - The input type for the suggestReply function.
 * - SuggestReplyOutput - The return type for the suggestReply function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestReplyInputSchema = z.object({
  subject: z.string().describe('The subject of the support ticket.'),
  message: z.string().describe('The original message from the user.'),
});
export type SuggestReplyInput = z.infer<typeof SuggestReplyInputSchema>;

const SuggestReplyOutputSchema = z.object({
  suggestedReply: z
    .string()
    .describe('A helpful and empathetic reply to the support ticket.'),
});
export type SuggestReplyOutput = z.infer<typeof SuggestReplyOutputSchema>;

export async function suggestReply(
  input: SuggestReplyInput
): Promise<SuggestReplyOutput> {
  return suggestReplyFlow(input);
}

const suggestReplyPrompt = ai.definePrompt({
  name: 'suggestReplyPrompt',
  input: {schema: SuggestReplyInputSchema},
  output: {schema: SuggestReplyOutputSchema},
  prompt: `You are a helpful customer support assistant for an app called DiBuy. Your goal is to draft an empathetic and clear response to a user's support ticket.

The user's ticket subject is: {{{subject}}}
The user's message is:
"{{{message}}}"

Please draft a response that acknowledges the user's issue and provides a clear next step or solution. Be polite and professional.`,
});

const suggestReplyFlow = ai.defineFlow(
  {
    name: 'suggestReplyFlow',
    inputSchema: SuggestReplyInputSchema,
    outputSchema: SuggestReplyOutputSchema,
  },
  async input => {
    const {output} = await suggestReplyPrompt(input);
    return output!;
  }
);
