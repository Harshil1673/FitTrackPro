import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { WorkoutCardSkeleton } from "@/components/ui/loading-skeleton";
import { AddWorkoutDialog } from "@/components/dialogs/AddWorkoutDialog";
import { Dumbbell, Plus, Flame, Clock, Zap, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { format, startOfWeek, endOfWeek } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

interface Exercise {
  id: string;
  name: string;
  sets: number | null;
  reps: number | null;
  weight: number | null;
}

interface Workout {
  id: string;
  name: string;
  workout_type: string;
  duration_minutes: number | null;
  calories_burned: number;
  logged_at: string;
  created_at: string;
  exercises?: Exercise[];
}

const workoutTypeColors: Record<string, string> = {
  strength: "bg-purple-500/10 text-purple-600",
  cardio: "bg-red-500/10 text-red-600",
  hiit: "bg-orange-500/10 text-orange-600",
  flexibility: "bg-teal-500/10 text-teal-600",
};

export default function Workouts() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [expandedWorkout, setExpandedWorkout] = useState<string | null>(null);

  const today = format(new Date(), "yyyy-MM-dd");
  const weekStart = format(startOfWeek(new Date()), "yyyy-MM-dd");
  const weekEnd = format(endOfWeek(new Date()), "yyyy-MM-dd");

  const fetchData = async () => {
    if (!user) return;

    const { data } = await supabase
      .from("workouts")
      .select("*, exercises(*)")
      .eq("user_id", user.id)
      .gte("logged_at", weekStart)
      .lte("logged_at", weekEnd)
      .order("logged_at", { ascending: false });

    setWorkouts((data as Workout[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const deleteWorkout = async (id: string) => {
    const { error } = await supabase.from("workouts").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete workout");
    } else {
      setWorkouts(workouts.filter((w) => w.id !== id));
      toast.success("Workout deleted");
    }
  };

  const todaysWorkouts = workouts.filter((w) => w.logged_at === today);
  const totalCaloriesBurned = todaysWorkouts.reduce((sum, w) => sum + w.calories_burned, 0);
  const totalDuration = todaysWorkouts.reduce((sum, w) => sum + (w.duration_minutes || 0), 0);
  const weeklyWorkouts = workouts.length;

  return (
    <AppLayout>
      <div className="px-4 py-6 md:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Workouts</h1>
            <p className="text-muted-foreground">{format(new Date(), "EEEE, MMMM d")}</p>
          </div>
          <Button onClick={() => setDialogOpen(true)} className="gradient-primary text-primary-foreground">
            <Plus className="h-4 w-4 mr-2" />
            Add Workout
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <Card className="shadow-fitness">
            <CardContent className="pt-4 text-center">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10 mb-2">
                <Dumbbell className="h-5 w-5 text-primary" />
              </div>
              <p className="text-2xl font-bold">{todaysWorkouts.length}</p>
              <p className="text-xs text-muted-foreground">Today</p>
            </CardContent>
          </Card>
          <Card className="shadow-fitness">
            <CardContent className="pt-4 text-center">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-accent/10 mb-2">
                <Flame className="h-5 w-5 text-accent" />
              </div>
              <p className="text-2xl font-bold">{totalCaloriesBurned}</p>
              <p className="text-xs text-muted-foreground">Calories</p>
            </CardContent>
          </Card>
          <Card className="shadow-fitness">
            <CardContent className="pt-4 text-center">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-success/10 mb-2">
                <Zap className="h-5 w-5 text-success" />
              </div>
              <p className="text-2xl font-bold">{weeklyWorkouts}</p>
              <p className="text-xs text-muted-foreground">This Week</p>
            </CardContent>
          </Card>
        </div>

        {/* Workouts List */}
        {loading ? (
          <div className="space-y-3">
            <WorkoutCardSkeleton />
            <WorkoutCardSkeleton />
          </div>
        ) : workouts.length === 0 ? (
          <EmptyState
            icon={Dumbbell}
            title="No workouts this week"
            description="Start tracking your training by adding your first workout"
            action={{ label: "Add Workout", onClick: () => setDialogOpen(true) }}
          />
        ) : (
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {workouts.map((workout) => (
                <motion.div
                  key={workout.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-card rounded-xl shadow-fitness overflow-hidden"
                >
                  <div className="p-4 flex items-center gap-4">
                    <div className={`p-3 rounded-xl ${workoutTypeColors[workout.workout_type] || "bg-muted"}`}>
                      <Dumbbell className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{workout.name}</p>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="capitalize">{workout.workout_type}</span>
                        {workout.duration_minutes && (
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {workout.duration_minutes}min
                          </span>
                        )}
                        <span>{format(new Date(workout.logged_at), "MMM d")}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-accent">{workout.calories_burned}</p>
                      <p className="text-xs text-muted-foreground">kcal</p>
                    </div>
                    {workout.exercises && workout.exercises.length > 0 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() =>
                          setExpandedWorkout(expandedWorkout === workout.id ? null : workout.id)
                        }
                      >
                        {expandedWorkout === workout.id ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => deleteWorkout(workout.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  <AnimatePresence>
                    {expandedWorkout === workout.id && workout.exercises && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="border-t border-border"
                      >
                        <div className="p-4 space-y-2">
                          {workout.exercises.map((ex) => (
                            <div
                              key={ex.id}
                              className="flex items-center justify-between text-sm py-2 px-3 rounded-lg bg-muted/50"
                            >
                              <span className="font-medium">{ex.name}</span>
                              <span className="text-muted-foreground">
                                {ex.sets && ex.reps && `${ex.sets}×${ex.reps}`}
                                {ex.weight && ` @ ${ex.weight}kg`}
                              </span>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      <AddWorkoutDialog open={dialogOpen} onOpenChange={setDialogOpen} onSuccess={fetchData} />
    </AppLayout>
  );
}
