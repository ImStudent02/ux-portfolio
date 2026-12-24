import SplitText from '@/components/SplitText'

// Root app component: shows a minimal centered demo of the SplitText component
function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-foreground">
      {/* Animates each character into place on page load */}
      <SplitText
        text="UX Portfolio"
        tag="h1"
        className="text-5xl font-semibold tracking-tight sm:text-7xl"
        delay={45}
        duration={0.9}
        splitType="chars"
        effect="rise"
        trigger="load"
      />
      <p className="mt-4 text-sm text-muted-foreground">
        Vite + React + TypeScript + Tailwind CSS v4 + shadcn/ui + GSAP SplitText ready.
      </p>
    </main>
  )
}

export default App
