"use client";

import useDashboard from "@/hooks/useDashboard";
import AddStepForm from "@/components/dashboard/AddStepForm";
import ProgressRing from "@/components/dashboard/ProgressRing";
import WeekDots from "@/components/dashboard/WeekDots";

export default function PreviewTest() {
  const d = useDashboard();

  if (d.loading) return <p>Loading…</p>;
  if (d.error) return <p>Error: {String(d.error)}</p>;

  const done = d.tasks.filter((t) => t.status === "done").length;

  return (
    <div
      style={{
        maxWidth: 480,
        margin: "2rem auto",
        display: "grid",
        gap: "1.5rem",
      }}
    >
      <ProgressRing done={done} total={d.tasks.length} />
      <WeekDots weekly={d.weekly} />
      <AddStepForm onAdd={d.addTask} />
      <ul>
        {d.tasks.map((t) => (
          <li key={t.id}>
            {t.time || "anytime"} — {t.title} ({t.category},{" "}
            {t.isEssential ? "essential" : "optional"}) — {t.status}{" "}
            <button onClick={() => d.markDone(t.id)}>Done</button>
          </li>
        ))}
      </ul>
    </div>
  );
}