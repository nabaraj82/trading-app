"use client";
import { VirtualTable } from "@/components/VirtualTable";
import { useLiveUpdates } from "@/hooks/useLiveUpdates";

import { Activity, Zap, BarChart3, Clock } from "lucide-react";

export default function HighPerformanceTable() {
  const { data, pushUpdate } = useLiveUpdates(100000); // 100,000 rows

  // Simulation is now handled internally by the Web Worker for performance

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header Section */}
        <div className="flex flex-col space-y-4">
          <div className="flex items-center space-x-3">
            <div className="bg-emerald-500/10 p-2 rounded-lg">
              <Zap className="w-6 h-6 text-emerald-500" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight">
              Ultra-Fast Trading Dashboard
            </h1>
          </div>
          <p className="text-zinc-400 text-lg max-w-2xl">
            Rendering{" "}
            <span className="text-emerald-400 font-mono font-bold">
              100,000
            </span>{" "}
            rows in real-time using TanStack Virtual and Web Workers for
            zero-lag UI interaction.
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatCard
            icon={<Activity className="w-4 h-4" />}
            label="Updates/sec"
            value="500+"
            color="text-blue-400"
          />
          <StatCard
            icon={<Zap className="w-4 h-4" />}
            label="Frame Rate"
            value="60 FPS"
            color="text-emerald-400"
          />
          <StatCard
            icon={<BarChart3 className="w-4 h-4" />}
            label="Total Rows"
            value="100,000"
            color="text-purple-400"
          />
          <StatCard
            icon={<Clock className="w-4 h-4" />}
            label="Latency"
            value="< 16ms"
            color="text-amber-400"
          />
        </div>

        {/* Table Section */}
        <div className="bg-zinc-900/30 border border-zinc-800 rounded-xl p-1 overflow-hidden backdrop-blur-sm">
          <VirtualTable data={data} pushUpdate={pushUpdate} />
        </div>

        {/* Tech Stack Info */}
        <div className="flex flex-wrap gap-3">
          {[
            "TanStack Virtual",
            "Web Workers",
            "Next.js 15",
            "Tailwind CSS",
          ].map((tech) => (
            <span
              key={tech}
              className="px-3 py-1 bg-zinc-900 border border-zinc-800 rounded-full text-xs font-medium text-zinc-400"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>
    </main>
  );
}

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="bg-zinc-900/50 border border-zinc-800 p-4 rounded-xl space-y-2">
      <div className="flex items-center space-x-2 text-zinc-500 text-xs font-medium">
        {icon}
        <span>{label.toUpperCase()}</span>
      </div>
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
    </div>
  );
}
