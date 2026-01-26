import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LogWeightDialog } from "@/components/dialogs/LogWeightDialog";
import { Scale, TrendingUp, TrendingDown, Flame, Dumbbell, Plus } from "lucide-react";
import { format, subDays, startOfWeek, endOfWeek, eachDayOfInterval } from "date-fns";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  CartesianGrid,
} from "recharts";

interface WeightLog {
  id: string;
  weight: number;
  logged_at: string;
  notes: string | null;
}

export default function Progress() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([]);
  const [calorieData, setCalorieData] = useState<{ date: string; calories: number }[]>([]);
  const [workoutData, setWorkoutData] = useState<{ date: string; count: number }[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [period, setPeriod] = useState<"week" | "month">("week");

  const fetchData = async () => {
    if (!user) return;

    const daysBack = period === "week" ? 7 : 30;
    const startDate = format(subDays(new Date(), daysBack), "yyyy-MM-dd");

    const [weightsRes, mealsRes, workoutsRes] = await Promise.all([
      supabase
        .from("weight_logs")
        .select("*")
        .eq("user_id", user.id)
        .gte("logged_at", startDate)
        .order("logged_at", { ascending: true }),
      supabase
        .from("meals")
        .select("logged_at, calories")
        .eq("user_id", user.id)
        .gte("logged_at", startDate),
      supabase
        .from("workouts")
        .select("logged_at")
        .eq("user_id", user.id)
        .gte("logged_at", startDate),
    ]);

    setWeightLogs((weightsRes.data as WeightLog[]) || []);

    // Aggregate calories by day
    const caloriesByDay: Record<string, number> = {};
    mealsRes.data?.forEach((m: { logged_at: string; calories: number }) => {
      const day = m.logged_at;
      caloriesByDay[day] = (caloriesByDay[day] || 0) + m.calories;
    });
    const calorieArray = Object.entries(caloriesByDay)
      .map(([date, calories]) => ({
        date: format(new Date(date), "MMM d"),
        calories,
      }))
      .slice(-daysBack);
    setCalorieData(calorieArray);

    // Aggregate workouts by day
    const workoutsByDay: Record<string, number> = {};
    workoutsRes.data?.forEach((w: { logged_at: string }) => {
      const day = w.logged_at;
      workoutsByDay[day] = (workoutsByDay[day] || 0) + 1;
    });
    const workoutArray = Object.entries(workoutsByDay)
      .map(([date, count]) => ({
        date: format(new Date(date), "MMM d"),
        count,
      }))
      .slice(-daysBack);
    setWorkoutData(workoutArray);

    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [user, period]);

  const weightChartData = weightLogs.map((w) => ({
    date: format(new Date(w.logged_at), "MMM d"),
    weight: Number(w.weight),
  }));

  const latestWeight = weightLogs.length > 0 ? weightLogs[weightLogs.length - 1].weight : null;
  const previousWeight = weightLogs.length > 1 ? weightLogs[weightLogs.length - 2].weight : null;
  const weightChange = latestWeight && previousWeight ? latestWeight - previousWeight : null;

  return (
    <AppLayout>
      <div className="px-4 py-6 md:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Progress</h1>
            <p className="text-muted-foreground">Track your fitness journey</p>
          </div>
          <Button onClick={() => setDialogOpen(true)} className="gradient-primary text-primary-foreground">
            <Plus className="h-4 w-4 mr-2" />
            Log Weight
          </Button>
        </div>

        {/* Period Tabs */}
        <Tabs value={period} onValueChange={(v) => setPeriod(v as "week" | "month")}>
          <TabsList>
            <TabsTrigger value="week">Week</TabsTrigger>
            <TabsTrigger value="month">Month</TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Weight Summary */}
        <div className="grid md:grid-cols-3 gap-4">
          <Card className="shadow-fitness">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-primary/10">
                  <Scale className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Current Weight</p>
                  <p className="text-2xl font-bold">{latestWeight ? `${latestWeight} kg` : "---"}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-fitness">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-xl ${weightChange && weightChange < 0 ? "bg-success/10" : "bg-accent/10"}`}>
                  {weightChange && weightChange < 0 ? (
                    <TrendingDown className="h-5 w-5 text-success" />
                  ) : (
                    <TrendingUp className="h-5 w-5 text-accent" />
                  )}
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Change</p>
                  <p className="text-2xl font-bold">
                    {weightChange !== null ? `${weightChange > 0 ? "+" : ""}${weightChange.toFixed(1)} kg` : "---"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-fitness">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-info/10">
                  <Dumbbell className="h-5 w-5 text-info" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Workouts</p>
                  <p className="text-2xl font-bold">{workoutData.reduce((sum, d) => sum + d.count, 0)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Weight Chart */}
        <Card className="shadow-fitness">
          <CardHeader>
            <CardTitle className="text-lg">Weight Trend</CardTitle>
          </CardHeader>
          <CardContent>
            {weightChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={weightChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                  <YAxis domain={["dataMin - 1", "dataMax + 1"]} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} width={45} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="weight"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    dot={{ fill: "hsl(var(--primary))", strokeWidth: 0, r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-[250px] text-muted-foreground">
                <Scale className="h-8 w-8 mb-2" />
                <p>No weight data yet</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Calorie & Workout Charts */}
        <div className="grid md:grid-cols-2 gap-4">
          <Card className="shadow-fitness">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Flame className="h-5 w-5 text-accent" />
                Calorie Intake
              </CardTitle>
            </CardHeader>
            <CardContent>
              {calorieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={calorieData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={40} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Bar dataKey="calories" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex flex-col items-center justify-center h-[200px] text-muted-foreground">
                  <Flame className="h-8 w-8 mb-2" />
                  <p>No calorie data</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-fitness">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Dumbbell className="h-5 w-5 text-primary" />
                Workout Frequency
              </CardTitle>
            </CardHeader>
            <CardContent>
              {workoutData.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={workoutData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={30} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex flex-col items-center justify-center h-[200px] text-muted-foreground">
                  <Dumbbell className="h-8 w-8 mb-2" />
                  <p>No workout data</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <LogWeightDialog open={dialogOpen} onOpenChange={setDialogOpen} onSuccess={fetchData} />
    </AppLayout>
  );
}
