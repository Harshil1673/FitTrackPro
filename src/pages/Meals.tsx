import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { MealCardSkeleton } from "@/components/ui/loading-skeleton";
import { MacroBar } from "@/components/ui/macro-bar";
import { ProgressRing } from "@/components/ui/progress-ring";
import { AddMealDialog } from "@/components/dialogs/AddMealDialog";
import { Utensils, Plus, Coffee, Sun, Moon, Cookie, Trash2 } from "lucide-react";
import { format, startOfDay, endOfDay } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

interface Meal {
  id: string;
  name: string;
  meal_type: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  created_at: string;
}

const mealTypeIcons: Record<string, React.ReactNode> = {
  breakfast: <Coffee className="h-5 w-5" />,
  lunch: <Sun className="h-5 w-5" />,
  dinner: <Moon className="h-5 w-5" />,
  snack: <Cookie className="h-5 w-5" />,
};

const mealTypeColors: Record<string, string> = {
  breakfast: "bg-amber-500/10 text-amber-600",
  lunch: "bg-orange-500/10 text-orange-600",
  dinner: "bg-indigo-500/10 text-indigo-600",
  snack: "bg-pink-500/10 text-pink-600",
};

export default function Meals() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [profile, setProfile] = useState<{
    target_calories: number;
    target_protein: number;
    target_carbs: number;
    target_fat: number;
  } | null>(null);

  const fetchData = async () => {
    if (!user) return;

    setLoading(true);

    const start = startOfDay(new Date()).toISOString();
    const end = endOfDay(new Date()).toISOString();

    const [mealsRes, profileRes] = await Promise.all([
      supabase
        .from("meals")
        .select("*")
        .eq("user_id", user.id)
        .gte("created_at", start)
        .lte("created_at", end)
        .order("created_at", { ascending: false }),

      supabase.from("profiles").select("*").eq("user_id", user.id).single(),
    ]);

    if (mealsRes.error) {
      console.error("Meals fetch error:", mealsRes.error);
      toast.error("Failed to load meals");
    }

    setMeals((mealsRes.data as Meal[]) || []);
    setProfile(profileRes.data || null);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const deleteMeal = async (id: string) => {
    const { error } = await supabase.from("meals").delete().eq("id", id);

    if (error) {
      console.error(error);
      toast.error("Failed to delete meal");
    } else {
      setMeals((prev) => prev.filter((m) => m.id !== id));
      toast.success("Meal deleted");
    }
  };

  const totalCalories = meals.reduce((sum, m) => sum + m.calories, 0);
  const totalProtein = meals.reduce((sum, m) => sum + Number(m.protein), 0);
  const totalCarbs = meals.reduce((sum, m) => sum + Number(m.carbs), 0);
  const totalFat = meals.reduce((sum, m) => sum + Number(m.fat), 0);

  const targetCalories = profile?.target_calories || 2000;
  const targetProtein = profile?.target_protein || 150;
  const targetCarbs = profile?.target_carbs || 200;
  const targetFat = profile?.target_fat || 65;

  const groupedMeals = meals.reduce((acc, meal) => {
    const type = meal.meal_type?.toLowerCase();
    if (!type) return acc;
    if (!acc[type]) acc[type] = [];
    acc[type].push(meal);
    return acc;
  }, {} as Record<string, Meal[]>);

  return (
    <AppLayout>
      <div className="px-4 py-6 md:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Meals</h1>
            <p className="text-muted-foreground">
              {format(new Date(), "EEEE, MMMM d")}
            </p>
          </div>
          <Button
            onClick={() => setDialogOpen(true)}
            className="gradient-primary text-primary-foreground"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Meal
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid md:grid-cols-2 gap-4">
          <Card className="shadow-fitness">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Today's Calories</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <ProgressRing
                value={totalCalories}
                max={targetCalories}
                size={100}
                strokeWidth={10}
                label="kcal"
              />
              <div className="text-right">
                <p className="text-3xl font-bold">{totalCalories}</p>
                <p className="text-sm text-muted-foreground">
                  of {targetCalories} kcal
                </p>
                <p className="text-sm text-primary font-medium">
                  {targetCalories - totalCalories} remaining
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-fitness">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Macros</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <MacroBar
                label="Protein"
                value={Math.round(totalProtein)}
                max={targetProtein}
                variant="protein"
              />
              <MacroBar
                label="Carbs"
                value={Math.round(totalCarbs)}
                max={targetCarbs}
                variant="carbs"
              />
              <MacroBar
                label="Fat"
                value={Math.round(totalFat)}
                max={targetFat}
                variant="fat"
              />
            </CardContent>
          </Card>
        </div>

        {/* Meals List */}
        {loading ? (
          <div className="space-y-3">
            <MealCardSkeleton />
            <MealCardSkeleton />
            <MealCardSkeleton />
          </div>
        ) : meals.length === 0 ? (
          <EmptyState
            icon={Utensils}
            title="No meals logged today"
            description="Start tracking your nutrition by adding your first meal"
            action={{
              label: "Add Meal",
              onClick: () => setDialogOpen(true),
            }}
          />
        ) : (
          <div className="space-y-6">
            {["breakfast", "lunch", "dinner", "snack"].map((type) => {
              const typeMeals = groupedMeals[type];
              if (!typeMeals?.length) return null;

              return (
                <div key={type} className="space-y-3">
                  <h3 className="text-sm font-medium text-muted-foreground capitalize flex items-center gap-2">
                    <span className={`p-1.5 rounded-lg ${mealTypeColors[type]}`}>
                      {mealTypeIcons[type]}
                    </span>
                    {type}
                    <span className="ml-auto text-foreground">
                      {typeMeals.reduce((sum, m) => sum + m.calories, 0)} kcal
                    </span>
                  </h3>

                  <AnimatePresence mode="popLayout">
                    {typeMeals.map((meal) => (
                      <motion.div
                        key={meal.id}
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="bg-card rounded-xl p-4 shadow-fitness flex items-center gap-4"
                      >
                        <div
                          className={`p-2.5 rounded-xl ${
                            mealTypeColors[meal.meal_type?.toLowerCase()]
                          }`}
                        >
                          {mealTypeIcons[meal.meal_type?.toLowerCase()]}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{meal.name}</p>
                          <p className="text-xs text-muted-foreground">
                            P: {meal.protein}g • C: {meal.carbs}g • F: {meal.fat}g
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="font-semibold">{meal.calories}</p>
                          <p className="text-xs text-muted-foreground">kcal</p>
                        </div>

                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => deleteMeal(meal.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <AddMealDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSuccess={fetchData}
      />
    </AppLayout>
  );
}
