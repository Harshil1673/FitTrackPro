import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface Exercise {
  name: string;
  sets: string;
  reps: string;
  weight: string;
}

interface AddWorkoutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function AddWorkoutDialog({ open, onOpenChange, onSuccess }: AddWorkoutDialogProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [workoutType, setWorkoutType] = useState("strength");
  const [duration, setDuration] = useState("");
  const [caloriesBurned, setCaloriesBurned] = useState("");
  const [exercises, setExercises] = useState<Exercise[]>([
    { name: "", sets: "", reps: "", weight: "" },
  ]);

  const addExercise = () => {
    setExercises([...exercises, { name: "", sets: "", reps: "", weight: "" }]);
  };

  const removeExercise = (index: number) => {
    setExercises(exercises.filter((_, i) => i !== index));
  };

  const updateExercise = (index: number, field: keyof Exercise, value: string) => {
    const updated = [...exercises];
    updated[index][field] = value;
    setExercises(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);

    // Create workout
    const { data: workout, error: workoutError } = await supabase
      .from("workouts")
      .insert({
        user_id: user.id,
        name,
        workout_type: workoutType,
        duration_minutes: parseInt(duration) || null,
        calories_burned: parseInt(caloriesBurned) || 0,
      })
      .select()
      .single();

    if (workoutError) {
      toast.error("Failed to add workout");
      setLoading(false);
      return;
    }

    // Add exercises
    const validExercises = exercises.filter((ex) => ex.name.trim());
    if (validExercises.length > 0) {
      const { error: exercisesError } = await supabase.from("exercises").insert(
        validExercises.map((ex, index) => ({
          workout_id: workout.id,
          name: ex.name,
          sets: parseInt(ex.sets) || null,
          reps: parseInt(ex.reps) || null,
          weight: parseFloat(ex.weight) || null,
          order_index: index,
        }))
      );

      if (exercisesError) {
        console.error("Failed to add exercises:", exercisesError);
      }
    }

    toast.success("Workout logged!");
    onOpenChange(false);
    resetForm();
    onSuccess?.();
    setLoading(false);
  };

  const resetForm = () => {
    setName("");
    setWorkoutType("strength");
    setDuration("");
    setCaloriesBurned("");
    setExercises([{ name: "", sets: "", reps: "", weight: "" }]);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Workout</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Workout Name</Label>
            <Input
              id="name"
              placeholder="e.g., Morning Strength Training"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={workoutType} onValueChange={setWorkoutType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="strength">Strength</SelectItem>
                  <SelectItem value="cardio">Cardio</SelectItem>
                  <SelectItem value="hiit">HIIT</SelectItem>
                  <SelectItem value="flexibility">Flexibility</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="duration">Duration (min)</Label>
              <Input
                id="duration"
                type="number"
                placeholder="45"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="calories">Calories Burned</Label>
            <Input
              id="calories"
              type="number"
              placeholder="300"
              value={caloriesBurned}
              onChange={(e) => setCaloriesBurned(e.target.value)}
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Exercises</Label>
              <Button type="button" variant="ghost" size="sm" onClick={addExercise}>
                <Plus className="h-4 w-4 mr-1" />
                Add
              </Button>
            </div>
            {exercises.map((exercise, index) => (
              <div key={index} className="p-3 rounded-lg bg-muted/50 space-y-3">
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="Exercise name"
                    value={exercise.name}
                    onChange={(e) => updateExercise(index, "name", e.target.value)}
                    className="flex-1"
                  />
                  {exercises.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeExercise(index)}
                    >
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Input
                    type="number"
                    placeholder="Sets"
                    value={exercise.sets}
                    onChange={(e) => updateExercise(index, "sets", e.target.value)}
                  />
                  <Input
                    type="number"
                    placeholder="Reps"
                    value={exercise.reps}
                    onChange={(e) => updateExercise(index, "reps", e.target.value)}
                  />
                  <Input
                    type="number"
                    step="0.5"
                    placeholder="Weight"
                    value={exercise.weight}
                    onChange={(e) => updateExercise(index, "weight", e.target.value)}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1 gradient-primary text-primary-foreground" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add Workout"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
