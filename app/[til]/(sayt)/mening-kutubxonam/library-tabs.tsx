"use client"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

type Tab = { value: string; label: string; count: number; content: React.ReactNode }

/** "O'qilmoqda / O'qildi / Rejada" tablari. Birinchi bo'sh bo'lmagan tab ochiq turadi. */
export function LibraryTabs({ tabs }: { tabs: Tab[] }) {
  const first = tabs.find((t) => t.count > 0)?.value ?? tabs[0]?.value

  return (
    <Tabs defaultValue={first} className="gap-6">
      <TabsList className="h-11! w-full sm:w-fit">
        {tabs.map((t) => (
          <TabsTrigger key={t.value} value={t.value} className="px-3 text-sm sm:px-4">
            {t.label}
            <span className="rounded-full bg-muted px-1.5 text-xs text-muted-foreground tabular-nums">{t.count}</span>
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((t) => (
        <TabsContent key={t.value} value={t.value}>
          {t.content}
        </TabsContent>
      ))}
    </Tabs>
  )
}
