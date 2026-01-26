import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { User, Settings, Shield, Download, Moon, Sun, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Profile {
  full_name: string | null;
  height_cm: number | null;
  date_of_birth: string | null;
  gender: string | null;
  units_weight: string;
  units_height: string;
  target_calories: number;
  target_protein: number;
  target_carbs: number;
  target_fat: number;
}

export default function ProfilePage() {
  const { user, signOut } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [profile, setProfile] = useState<Profile>({
    full_name: "",
    height_cm: null,
    date_of_birth: null,
    gender: null,
    units_weight: "kg",
    units_height: "cm",
    target_calories: 2000,
    target_protein: 150,
    target_carbs: 200,
    target_fat: 65,
  });

  useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setDarkMode(isDark);
  }, []);

  useEffect(() => {
    const fetchOrCreateProfile = async () => {
      if (!user) return;

      setLoading(true);

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      // If profile does not exist, auto-create it
      if (!data) {
        const { data: newProfile, error: insertError } = await supabase
          .from("profiles")
          .insert({
            user_id: user.id,
            full_name: user.user_metadata?.full_name || null,
          })
          .select()
          .single();

        if (insertError) {
          console.error(insertError);
          toast.error("Failed to create profile");
        } else if (newProfile) {
          setProfile({
            full_name: newProfile.full_name,
            height_cm: newProfile.height_cm ? Number(newProfile.height_cm) : null,
            date_of_birth: newProfile.date_of_birth,
            gender: newProfile.gender,
            units_weight: newProfile.units_weight || "kg",
            units_height: newProfile.units_height || "cm",
            target_calories: newProfile.target_calories || 2000,
            target_protein: newProfile.target_protein || 150,
            target_carbs: newProfile.target_carbs || 200,
            target_fat: newProfile.target_fat || 65,
          });
        }
      } else {
        setProfile({
          full_name: data.full_name,
          height_cm: data.height_cm ? Number(data.height_cm) : null,
          date_of_birth: data.date_of_birth,
          gender: data.gender,
          units_weight: data.units_weight || "kg",
          units_height: data.units_height || "cm",
          target_calories: data.target_calories || 2000,
          target_protein: data.target_protein || 150,
          target_carbs: data.target_carbs || 200,
          target_fat: data.target_fat || 65,
        });
      }

      setLoading(false);
    };

    fetchOrCreateProfile();
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);

    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: profile.full_name,
        height_cm: profile.height_cm,
        date_of_birth: profile.date_of_birth,
        gender: profile.gender,
        units_weight: profile.units_weight,
        units_height: profile.units_height,
        target_calories: profile.target_calories,
        target_protein: profile.target_protein,
        target_carbs: profile.target_carbs,
        target_fat: profile.target_fat,
      })
      .eq("user_id", user.id);

    if (error) {
      console.error(error);
      toast.error("Failed to save profile");
    } else {
      toast.success("Profile saved!");
    }

    setSaving(false);
  };

  const toggleDarkMode = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    if (newMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  const getInitials = (name: string | null) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="px-4 py-6 md:px-6 lg:px-8 max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Profile</h1>
          <p className="text-muted-foreground">Manage your account and preferences</p>
        </div>

        {/* Profile Card */}
        <Card className="shadow-fitness">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16">
                <AvatarFallback className="gradient-primary text-primary-foreground text-xl font-bold">
                  {getInitials(profile.full_name)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">{profile.full_name || "User"}</h2>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Personal Info */}
        <Card className="shadow-fitness">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <User className="h-5 w-5" />
              Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  value={profile.full_name || ""}
                  onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gender">Gender</Label>
                <Select
                  value={profile.gender || ""}
                  onValueChange={(v) => setProfile({ ...profile, gender: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="dob">Date of Birth</Label>
                <Input
                  id="dob"
                  type="date"
                  value={profile.date_of_birth || ""}
                  onChange={(e) => setProfile({ ...profile, date_of_birth: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="height">Height (cm)</Label>
                <Input
                  id="height"
                  type="number"
                  value={profile.height_cm || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, height_cm: parseFloat(e.target.value) || null })
                  }
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Nutrition Targets */}
        <Card className="shadow-fitness">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Settings className="h-5 w-5" />
              Daily Targets
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { key: "target_calories", label: "Calories" },
                { key: "target_protein", label: "Protein (g)" },
                { key: "target_carbs", label: "Carbs (g)" },
                { key: "target_fat", label: "Fat (g)" },
              ].map((item) => (
                <div className="space-y-2" key={item.key}>
                  <Label>{item.label}</Label>
                  <Input
                    type="number"
                    value={(profile as any)[item.key]}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        [item.key]: parseInt(e.target.value) || (profile as any)[item.key],
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Preferences */}
        <Card className="shadow-fitness">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Settings className="h-5 w-5" />
              Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {darkMode ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
                <div>
                  <p className="font-medium">Dark Mode</p>
                  <p className="text-sm text-muted-foreground">Switch between light and dark themes</p>
                </div>
              </div>
              <Switch checked={darkMode} onCheckedChange={toggleDarkMode} />
            </div>
            <Separator />
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Weight Unit</Label>
                <Select
                  value={profile.units_weight}
                  onValueChange={(v) => setProfile({ ...profile, units_weight: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="kg">Kilograms (kg)</SelectItem>
                    <SelectItem value="lb">Pounds (lb)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Height Unit</Label>
                <Select
                  value={profile.units_height}
                  onValueChange={(v) => setProfile({ ...profile, units_height: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cm">Centimeters (cm)</SelectItem>
                    <SelectItem value="in">Inches (in)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Account */}
        <Card className="shadow-fitness">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Shield className="h-5 w-5" />
              Account
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button variant="outline" className="w-full justify-start" disabled>
              <Download className="h-4 w-4 mr-2" />
              Export Data
            </Button>
            <Button variant="destructive" className="w-full" onClick={signOut}>
              Sign Out
            </Button>
          </CardContent>
        </Card>

        {/* Save Button */}
        <Button
          onClick={handleSave}
          className="w-full gradient-primary text-primary-foreground"
          disabled={saving}
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Changes"}
        </Button>
      </div>
    </AppLayout>
  );
}
