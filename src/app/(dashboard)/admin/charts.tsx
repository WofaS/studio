
'use client';

import { Bar, BarChart, CartesianGrid, LabelList, Pie, PieChart, ResponsiveContainer, XAxis, YAxis, Legend } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  ChartConfig,
} from '@/components/ui/chart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

// Commission Chart
export function CommissionChart({ data }: { data: { month: string; total: number }[] }) {
  const chartConfig = {
    total: {
      label: "Commission",
      color: "hsl(var(--primary))",
    },
  } satisfies ChartConfig;

  return (
    <div className="h-[250px] w-full">
        <ChartContainer config={chartConfig} className="w-full h-full">
            <BarChart accessibilityLayer data={data} margin={{ top: 20, left: -20, right: 20 }}>
                <CartesianGrid vertical={false} />
                <XAxis
                dataKey="month"
                tickLine={false}
                tickMargin={10}
                axisLine={false}
                />
                <YAxis
                    tickLine={false}
                    axisLine={false}
                    tickMargin={10}
                    tickFormatter={(value) => `GH₵${value}`}
                 />
                <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent indicator="line" />}
                />
                <Bar dataKey="total" fill="var(--color-total)" radius={4}>
                    <LabelList
                        position="top"
                        offset={8}
                        className="fill-foreground text-xs"
                        formatter={(value: number) => `GH₵${value.toFixed(0)}`}
                    />
                </Bar>
            </BarChart>
        </ChartContainer>
    </div>
  );
}

// List Status Chart
export function ListStatusChart({ data }: { data: { status: string; count: number, fill: string }[] }) {
   const chartConfig = data.reduce((acc, { status, fill }) => {
        const colorKey = status.toLowerCase().replace(/\s+/g, '');
        acc[colorKey] = { label: status, color: fill };
        return acc;
    }, {} as ChartConfig);

  return (
    <div className="h-[250px] w-full flex flex-col">
      <ChartContainer
        config={chartConfig}
        className="mx-auto aspect-square h-full"
      >
        <PieChart>
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent hideLabel />}
          />
          <Pie
            data={data}
            dataKey="count"
            nameKey="status"
            innerRadius={60}
            strokeWidth={5}
            labelLine={false}
            label={({
              payload,
              ...props
            }) => {
              return (
                <text
                  cx={props.cx}
                  cy={props.cy}
                  x={props.x}
                  y={props.y}
                  textAnchor={props.textAnchor}
                  dominantBaseline={props.dominantBaseline}
                  fill="hsl(var(--foreground))"
                  className="text-sm font-semibold"
                >
                  {payload.count}
                </text>
              )
            }}
          >
          </Pie>
           <ChartLegend
              content={<ChartLegendContent nameKey="status" />}
              className="-translate-y-[20px]"
            />
        </PieChart>
      </ChartContainer>
    </div>
  );
}

// Top Agents Chart
export function TopAgentsChart({ data }: { data: { name: string; rating: string }[] }) {
    const chartConfig = {
        rating: {
            label: "Avg. Rating",
            color: "hsl(var(--chart-2))",
        },
    } satisfies ChartConfig;

    if (data.length === 0) {
        return (
            <div className="h-[250px] w-full flex items-center justify-center">
                <p className="text-muted-foreground">No agent ratings yet.</p>
            </div>
        )
    }

    return (
        <div className="h-[250px] w-full">
            <ChartContainer config={chartConfig} className="w-full h-full">
                <BarChart accessibilityLayer data={data} layout="vertical" margin={{ left: 10, right: 30 }}>
                    <CartesianGrid horizontal={false} />
                     <YAxis
                        dataKey="name"
                        type="category"
                        tickLine={false}
                        tickMargin={10}
                        axisLine={false}
                        className="text-xs"
                        width={80}
                    />
                    <XAxis dataKey="rating" type="number" hide />
                    <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
                    <Bar dataKey="rating" fill="var(--color-rating)" radius={5}>
                         <LabelList
                            position="right"
                            offset={8}
                            className="fill-foreground font-semibold"
                            fontSize={12}
                         />
                    </Bar>
                </BarChart>
            </ChartContainer>
        </div>
    );
}
