import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"
import { motion } from "framer-motion"
import { useEffect, useState } from "react"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import { SPRING } from "@/hooks/useGestureSpring"

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const reduced = useReducedMotion()

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <Button variant="ghost" size="icon" className="glass-button h-8 w-8 rounded-full pointer-events-none opacity-50">
        <Sun className="h-4 w-4" />
      </Button>
    )
  }

  const isDark = theme === "dark" || theme === "system" // Defaults to dark typically based on CSS

  return (
    <motion.div
      whileTap={reduced ? undefined : { scale: 0.85, transition: { type: "spring", ...SPRING.tap } }}
      className="inline-flex"
    >
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setTheme(isDark ? "light" : "dark")}
        className="glass-button relative h-8 w-8 rounded-full overflow-hidden focus-visible:ring-1 focus-visible:ring-primary/50"
        title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      >
        <span className="sr-only">Toggle theme</span>
        <motion.div
          initial={false}
          animate={{
            y: isDark ? 0 : 30,
            opacity: isDark ? 1 : 0,
            scale: isDark ? 1 : 0.5,
          }}
          transition={{ type: "spring", stiffness: 400, damping: 25 }}
          className="absolute inset-0 flex items-center justify-center text-primary"
        >
          <Moon className="h-4 w-4" />
        </motion.div>
        
        <motion.div
          initial={false}
          animate={{
            y: isDark ? -30 : 0,
            opacity: isDark ? 0 : 1,
            scale: isDark ? 0.5 : 1,
          }}
          transition={{ type: "spring", stiffness: 400, damping: 25 }}
          className="absolute inset-0 flex items-center justify-center text-amber-500"
        >
          <Sun className="h-4 w-4" />
        </motion.div>
      </Button>
    </motion.div>
  )
}
