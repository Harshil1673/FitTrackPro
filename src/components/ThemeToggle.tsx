import { Moon, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useTheme } from "@/components/theme-provider"

export function ThemeToggle({ className, isSidebar }: { className?: string; isSidebar?: boolean }) {
  const { theme, setTheme } = useTheme()

  // Determine current effective theme if system is chosen
  const currentTheme = theme === "system" 
    ? (typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
    : theme;

  const toggleTheme = () => {
    setTheme(currentTheme === "dark" ? "light" : "dark")
  }

  return (
    <Button
      variant="ghost"
      className={className || (isSidebar ? "w-full justify-start gap-3 text-muted-foreground hover:text-foreground" : "")}
      size={isSidebar ? "default" : "icon"}
      onClick={toggleTheme}
      title="Toggle theme"
    >
      {currentTheme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      {isSidebar && <span>{currentTheme === "dark" ? "Light Mode" : "Dark Mode"}</span>}
      <span className="sr-only">Toggle theme</span>
    </Button>
  )
}
