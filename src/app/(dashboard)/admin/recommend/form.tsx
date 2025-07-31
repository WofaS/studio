'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { recommendAgent } from '@/ai/flows/recommend-agent';
import type { RecommendAgentOutput } from '@/ai/flows/recommend-agent';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Sparkles, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';


const formSchema = z.object({
  requestDetails: z.string().min(10, {
    message: 'Request details must be at least 10 characters.',
  }),
});

export function AgentRecForm() {
  const { toast } = useToast();
  const [recommendations, setRecommendations] = useState<RecommendAgentOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      requestDetails: '',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    setRecommendations(null);
    try {
      const result = await recommendAgent(values);
      setRecommendations(result);
    } catch (error) {
       toast({
        variant: "destructive",
        title: "Error recommending agents",
        description: "An unexpected error occurred. Please try again.",
      })
      console.error('Error getting recommendations', error);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <Card>
        <CardHeader>
          <CardTitle className="font-headline flex items-center gap-2">
            <Sparkles className="text-primary" />
            <span>AI Agent Recommendation</span>
          </CardTitle>
          <CardDescription>
            Enter the details of a shopping request, and the AI will recommend the most suitable agents.
          </CardDescription>
        </CardHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardContent>
              <FormField
                control={form.control}
                name="requestDetails"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Shopping Request Details</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="e.g., 'Looking for a limited edition sneaker, Nike Air Max 90 Bacon, size 10. Budget is around $300. Need it by next week.'"
                        rows={6}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Be as specific as possible for the best recommendations.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter>
              <Button type="submit" disabled={isLoading}>
                {isLoading && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Get Recommendations
              </Button>
            </CardFooter>
          </form>
        </Form>
      </Card>

      <div className="space-y-4">
        {isLoading && (
            <Card className="flex items-center justify-center p-8">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="text-muted-foreground">Finding the best agents for the job...</p>
                </div>
            </Card>
        )}
        {recommendations && (
          <Card>
            <CardHeader>
              <CardTitle className="font-headline">Top Recommendations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {recommendations.agentRecommendations.map((rec) => (
                <Card key={rec.agentId} className="p-4">
                    <div className="flex justify-between items-start">
                        <div className="font-semibold">{rec.agentName}</div>
                        <Badge variant="outline" className="flex gap-1 items-center">
                            <span>{rec.suitabilityScore.toFixed(1)}</span>
                            <Star className="h-3 w-3 text-yellow-400 fill-yellow-400" />
                        </Badge>
                    </div>
                  <p className="text-sm text-muted-foreground mt-2">{rec.reasoning}</p>
                </Card>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
