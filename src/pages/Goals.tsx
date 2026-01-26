import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressRing } from "@/components/ui/progress-ring";
import { Target, Plus, Flame, TrendingDown, TrendingUp, Zap, Check, Loader2 } from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { motion } from "framer-motion";
import { toast } from "sonner";

interface Goal {
  id: string;
  goal_type: string;
  target_weight: number | null;
  target_date: string | null;
  start_weight: number | null;
  start_date: string;
  is_active: boolean;
}

const goalTypeLabels: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  fat_loss: { label: "Fat Loss", icon: <TrendingDown className="h-5 w-5" />, color: "text-accent" },
  muscle_gain: { label: "Muscle Gain", icon: <TrendingUp className="h-5 w-5" />, color: "text-primary" },
  maintenance: { label: "Maintenance", icon: <Flame className="h-5 w-5" />, color: "text-warning" },
  endurance: { label: "Endurance", icon: <Zap className="h-5 w-5" />, color: "text-info" },
};

export default function Goals() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [currentWeight, setCurrentWeight] = useState<number | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form state
  const [goalType, setGoalType] = useState("fat_loss");
  const [targetWeight, setTargetWeight] = useState("");
  const [targetDate, setTargetDate] = useState("");

  const fetchData = async () => {
    if (!user) return;

    const [goalsRes, weightRes] = await Promise.all([
      supabase
        .from("goals")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("weight_logs")
        .select("weight")
        .eq("user_id", user.id)
        .order("logged_at", { ascending: false })
        .limit(1)
        .single(),
    ]);

    setGoals((goalsRes.data as Goal[]) || []);
    setCurrentWeight(weightRes.data?.weight ? Number(weightRes.data.weight) : null);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSaving(true);

    // Deactivate other goals
    await supabase
      .from("goals")
      .update({ is_active: false })
      .eq("user_id", user.id);

    const { error } = await supabase.from("goals").insert({
      user_id: user.id,
      goal_type: goalType,
      target_weight: targetWeight ? parseFloat(targetWeight) : null,
      target_date: targetDate || null,
      start_weight: currentWeight,
      is_active: true,
    });

    if (error) {
      toast.error("Failed to create goal");
    } else {
      toast.success("Goal created!");
      setDialogOpen(false);
      setTargetWeight("");
      setTargetDate("");
      fetchData();
    }

    setSaving(false);
  };

  const activeGoal = goals.find((g) => g.is_active);

  const getProgress = (goal: Goal) => {
    if (!goal.target_weight || !goal.start_weight || !currentWeight) return 0;
    const total = Math.abs(goal.target_weight - goal.start_weight);
    const current = Math.abs(currentWeight - goal.start_weight);
    return Math.min(Math.round((current / total) * 100), 100);
  };

  const getDaysRemaining = (goal: Goal) => {
    if (!goal.target_date) return null;
    return differenceInDays(new Date(goal.target_date), new Date());
  };

  return (
    <AppLayout>
      <div className="px-4 py-6 md:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Goals</h1>
            <p className="text-muted-foreground">Set and track your fitness goals</p>
          </div>
          <Button onClick={() => setDialogOpen(true)} className="gradient-primary text-primary-foreground">
            <Plus className="h-4 w-4 mr-2" />
            New Goal
          </Button>
        </div>

        {/* Active Goal */}
        {activeGoal && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="shadow-fitness-lg gradient-primary text-primary-foreground">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-1 rounded-full bg-primary-foreground/20 text-xs font-medium">
                        Active Goal
                      </span>
                    </div>
                    <h2 className="text-2xl font-bold mt-2">
                      {goalTypeLabels[activeGoal.goal_type]?.label || activeGoal.goal_type}
                    </h2>
                    {activeGoal.target_weight && (
                      <p className="opacity-90">
                        Target: {activeGoal.target_weight} kg
                        {currentWeight && ` (Currently: ${currentWeight} kg)`}
                      </p>
                    )}
                    {getDaysRemaining(activeGoal) !== null && (
                      <p className="text-sm opacity-75">
                        {getDaysRemaining(activeGoal)! > 0
                          ? `${getDaysRemaining(activeGoal)} days remaining`
                          : "Target date reached!"}
                      </p>
                    )}
                  </div>
                  <ProgressRing
                    value={getProgress(activeGoal)}
                    max={100}
                    size={100}
                    strokeWidth={8}
                    showPercentage
                    className="text-primary-foreground"
                  />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Goal History */}
        {loading ? (
          <div className="animate-pulse space-y-3">
            <div className="h-24 bg-muted rounded-xl" />
            <div className="h-24 bg-muted rounded-xl" />
          </div>
        ) : goals.length === 0 ? (
          <EmptyState
            icon={Target}
            title="No goals set"
            description="Create your first fitness goal to start tracking your progress"
            action={{ label: "Create Goal", onClick: () => setDialogOpen(true) }}
          />
        ) : (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Goal History</h3>
            <div className="space-y-3">
              {goals
                .filter((g) => !g.is_active)
                .map((goal) => (
                  <Card key={goal.id} className="shadow-fitness">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-xl bg-muted ${goalTypeLabels[goal.goal_type]?.color || ""}`}>
                          {goalTypeLabels[goal.goal_type]?.icon || <Target className="h-5 w-5" />}
                        </div>
                        <div className="flex-1">
                          <p className="font-medium">
                            {goalTypeLabels[goal.goal_type]?.label || goal.goal_type}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Started {format(new Date(goal.start_date), "MMM d, yyyy")}
                            {goal.target_weight && ` • Target: ${goal.target_weight} kg`}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-muted text-xs">
                            <Check className="h-3 w-3" />
                            Completed
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
          </div>
        )}
      </div>

      {/* New Goal Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Goal</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Goal Type</Label>
              <Select value={goalType} onValueChange={setGoalType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fat_loss">Fat Loss</SelectItem>
                  <SelectItem value="muscle_gain">Muscle Gain</SelectItem>
                  <SelectItem value="maintenance">Maintenance</SelectItem>
                  <SelectItem value="endurance">Endurance</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="targetWeight">Target Weight (kg)</Label>
              <Input
                id="targetWeight"
                type="number"
                step="0.1"
                placeholder="75.0"
                value={targetWeight}
                onChange={(e) => setTargetWeight(e.target.value)}
              />
              {currentWeight && (
                <p className="text-xs text-muted-foreground">Current weight: {currentWeight} kg</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="targetDate">Target Date</Label>
              <Input
                id="targetDate"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                min={format(new Date(), "yyyy-MM-dd")}
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" className="flex-1" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="flex-1 gradient-primary text-primary-foreground" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create Goal"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
