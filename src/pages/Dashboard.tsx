import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { StatCard } from "@/components/ui/stat-card";
import { ProgressRing } from "@/components/ui/progress-ring";
import { MacroBar } from "@/components/ui/macro-bar";
import { FloatingActionButton } from "@/components/ui/floating-action-button";
import { StatCardSkeleton, MacroBarSkeleton } from "@/components/ui/loading-skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Flame,
  Dumbbell,
  Scale,
  TrendingUp,
  Utensils,
  ChevronRight,
} from "lucide-react";
import { format, startOfDay, endOfDay } from "date-fns";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import { AddMealDialog } from "@/components/dialogs/AddMealDialog";
import { AddWorkoutDialog } from "@/components/dialogs/AddWorkoutDialog";
import { LogWeightDialog } from "@/components/dialogs/LogWeightDialog";

interface DashboardData {
  caloriesConsumed: number;
  targetCalories: number;
  protein: number;
  carbs: number;
  fat: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
  workoutsToday: number;
  caloriesBurned: number;
  weightTrend: { date: string; weight: number }[];
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DashboardData>({
    caloriesConsumed: 0,
    targetCalories: 2000,
    protein: 0,
    carbs: 0,
    fat: 0,
    targetProtein: 150,
    targetCarbs: 200,
    targetFat: 65,
    workoutsToday: 0,
    caloriesBurned: 0,
    weightTrend: [],
  });

  const [mealDialogOpen, setMealDialogOpen] = useState(false);
  const [workoutDialogOpen, setWorkoutDialogOpen] = useState(false);
  const [weightDialogOpen, setWeightDialogOpen] = useState(false);

  const fetchDashboardData = async () => {
    if (!user) return;

    setLoading(true);

    const start = startOfDay(new Date()).toISOString();
    const end = endOfDay(new Date()).toISOString();

    try {
      // Profile
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      // Meals (timezone safe)
      const { data: meals } = await supabase
        .from("meals")
        .select("*")
        .eq("user_id", user.id)
        .gte("created_at", start)
        .lte("created_at", end);

      // Workouts (timezone safe)
      const { data: workouts } = await supabase
        .from("workouts")
        .select("*")
        .eq("user_id", user.id)
        .gte("created_at", start)
        .lte("created_at", end);

      // Weight logs (trend)
      const { data: weightLogs } = await supabase
        .from("weight_logs")
        .select("*")
        .eq("user_id", user.id)
        .order("logged_at", { ascending: true })
        .limit(7);

      const totalCalories =
        meals?.reduce((sum, m) => sum + (m.calories || 0), 0) || 0;
      const totalProtein =
        meals?.reduce((sum, m) => sum + Number(m.protein || 0), 0) || 0;
      const totalCarbs =
        meals?.reduce((sum, m) => sum + Number(m.carbs || 0), 0) || 0;
      const totalFat =
        meals?.reduce((sum, m) => sum + Number(m.fat || 0), 0) || 0;

      const totalBurned =
        workouts?.reduce((sum, w) => sum + (w.calories_burned || 0), 0) || 0;

      setData({
        caloriesConsumed: totalCalories,
        targetCalories: profile?.target_calories || 2000,
        protein: Math.round(totalProtein),
        carbs: Math.round(totalCarbs),
        fat: Math.round(totalFat),
        targetProtein: profile?.target_protein || 150,
        targetCarbs: profile?.target_carbs || 200,
        targetFat: profile?.target_fat || 65,
        workoutsToday: workouts?.length || 0,
        caloriesBurned: totalBurned,
        weightTrend:
          weightLogs?.map((w) => ({
            date: format(new Date(w.logged_at), "MMM d"),
            weight: Number(w.weight),
          })) || [],
      });
    } catch (error) {
      console.error("Dashboard fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  const remainingCalories =
    data.targetCalories - data.caloriesConsumed + data.caloriesBurned;

  const fabActions = [
    {
      icon: <Utensils className="h-5 w-5" />,
      label: "Add Meal",
      onClick: () => setMealDialogOpen(true),
    },
    {
      icon: <Dumbbell className="h-5 w-5" />,
      label: "Add Workout",
      onClick: () => setWorkoutDialogOpen(true),
    },
    {
      icon: <Scale className="h-5 w-5" />,
      label: "Log Weight",
      onClick: () => setWeightDialogOpen(true),
    },
  ];

  return (
    <AppLayout>
      <div className="px-4 py-6 md:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="space-y-1">
          <h1 className="text-2xl md:text-3xl font-bold">
            Good{" "}
            {new Date().getHours() < 12
              ? "morning"
              : new Date().getHours() < 18
              ? "afternoon"
              : "evening"}
            !
          </h1>
          <p className="text-muted-foreground">
            {format(new Date(), "EEEE, MMMM d")}
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {loading ? (
            <>
              <StatCardSkeleton />
              <StatCardSkeleton />
              <StatCardSkeleton />
              <StatCardSkeleton />
            </>
          ) : (
            <>
              <StatCard
                title="Calories Consumed"
                value={data.caloriesConsumed.toLocaleString()}
                subtitle={`of ${data.targetCalories.toLocaleString()} kcal`}
                icon={Flame}
                variant="primary"
              />
              <StatCard
                title="Remaining"
                value={remainingCalories.toLocaleString()}
                subtitle="kcal left today"
                icon={TrendingUp}
              />
              <StatCard
                title="Workouts Today"
                value={data.workoutsToday}
                subtitle={`${data.caloriesBurned} kcal burned`}
                icon={Dumbbell}
              />
              <StatCard
                title="Current Weight"
                value={
                  data.weightTrend.length > 0
                    ? `${data.weightTrend[data.weightTrend.length - 1].weight}`
                    : "---"
                }
                subtitle="kg"
                icon={Scale}
              />
            </>
          )}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Progress */}
          <Card className="lg:col-span-1 shadow-fitness">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Today's Progress</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center py-4">
              <ProgressRing
                value={data.caloriesConsumed}
                max={data.targetCalories}
                size={160}
                strokeWidth={14}
                label="kcal"
                sublabel="consumed"
              />
            </CardContent>
          </Card>

          {/* Macros */}
          <Card className="lg:col-span-1 shadow-fitness">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Macronutrients</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 py-4">
              {loading ? (
                <>
                  <MacroBarSkeleton />
                  <MacroBarSkeleton />
                  <MacroBarSkeleton />
                </>
              ) : (
                <>
                  <MacroBar label="Protein" value={data.protein} max={data.targetProtein} variant="protein" />
                  <MacroBar label="Carbs" value={data.carbs} max={data.targetCarbs} variant="carbs" />
                  <MacroBar label="Fat" value={data.fat} max={data.targetFat} variant="fat" />
                </>
              )}
            </CardContent>
          </Card>

          {/* Weight Trend */}
          <Card className="lg:col-span-1 shadow-fitness">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Weight Trend</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => navigate("/progress")}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="py-4">
              {data.weightTrend.length > 0 ? (
                <ResponsiveContainer width="100%" height={180}>
                  <LineChart data={data.weightTrend}>
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="weight" stroke="hsl(var(--primary))" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex flex-col items-center justify-center h-[180px] text-center">
                  <Scale className="h-8 w-8 text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">No weight data yet</p>
                  <Button variant="link" size="sm" onClick={() => setWeightDialogOpen(true)}>
                    Log your first weight
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="hidden md:block">
        <FloatingActionButton actions={fabActions} />
      </div>

      {/* Dialogs */}
      <AddMealDialog open={mealDialogOpen} onOpenChange={setMealDialogOpen} onSuccess={fetchDashboardData} />
      <AddWorkoutDialog open={workoutDialogOpen} onOpenChange={setWorkoutDialogOpen} onSuccess={fetchDashboardData} />
      <LogWeightDialog open={weightDialogOpen} onOpenChange={setWeightDialogOpen} onSuccess={fetchDashboardData} />
    </AppLayout>
  );
}
