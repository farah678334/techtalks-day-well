"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  addInstruction,
  deleteInstruction,
  getInstructions,
  updateInstruction,
} from "@/services/instructions";
import {
  deleteTaskCompletion,
  getTaskCompletions,
  saveTaskCompletion,
} from "@/services/taskCompletions";
import { getDailyCheckins, saveDailyCheckin } from "@/services/dailyCheckins";
import { getProfile } from "@/services/profile";
import { getWeeklyProgress } from "@/services/progress";

// Today as YYYY-MM-DD in the user's own time zone.
function todayString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

// 0 = Sunday ... 6 = Saturday, for a YYYY-MM-DD text.
function weekdayOf(dateText) {
  const [y, m, d] = dateText.split("-").map(Number);
  return new Date(y, m - 1, d).getDay();
}

// A step shows today if it is set for this exact date,
// or if it repeats on today's weekday.
function isForToday(task, today) {
  if (task.scheduledDate) return task.scheduledDate === today;
  return task.repeatDays.includes(weekdayOf(today));
}

function errorMessage(error) {
  return error instanceof Error ? error.message : "Please try again.";
}

// Works for the object from getInstructions() and for the raw row
// that POST/PATCH /api/instructions returns.
function toTask(x, status = "pending") {
  return {
    id: x.id,
    title: x.title,
    category: x.category || "Personal",
    time: String(x.time ?? x.scheduled_time ?? "").slice(0, 5),
    isEssential: Boolean(x.essential ?? x.is_essential ?? false),
    repeatDays: x.repeatDays ?? x.repeat_days ?? ALL_DAYS,
    scheduledDate: x.scheduledDate ?? x.scheduled_date ?? null,
    status,
  };
}

// The screen contract for the Dashboard.
// Hanin builds the screen from what this hook returns and never calls the API.
//
// {
//   loading, error,          // boolean, string | null (load problem: show a Try again button)
//   actionError,             // string | null (a click failed: show a small message)
//   clearActionError(),
//   firstName,               // string
//   energy,                  // 1 | 2 | 3 | null   (1 Drained, 2 Steady, 3 Energized)
//   tasks,                   // only the steps for TODAY:
//                            // [{ id, title, category, time: "HH:MM" | "", isEssential,
//                            //    repeatDays: [0..6] (0 = Sunday), scheduledDate: "YYYY-MM-DD" | null,
//                            //    status }]
//                            //   status: "pending" | "done" | "skipped"
//   weekly,                  // result of getWeeklyProgress(), or null
//   setEnergy(level),
//   addTask({ title, category, time, isEssential, repeatDays, scheduledDate }),
//   markDone(id), markSkipped(id), markPending(id),
//   editTask(id, { title, category, time, isEssential, repeatDays, scheduledDate }),
//     repeatDays: list of 0..6 (Every day = [0,1,2,3,4,5,6]); scheduledDate: "YYYY-MM-DD" or null
//   removeTask(id),
//   reload(),
// }
export default function useDashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [firstName, setFirstName] = useState("");
  const [energy, setEnergyState] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [weekly, setWeekly] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const tasksRef = useRef([]);
  const today = todayString();

  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const [instructions, completions, checkins, profile] =
          await Promise.all([
            getInstructions(),
            getTaskCompletions(today),
            getDailyCheckins(today),
            getProfile().catch(() => ({ first_name: "" })),
          ]);

        if (!active) return;

        const statusById = new Map(
          completions.map((c) => [
            c.instruction_id,
            c.status === "Done" ? "done" : "skipped",
          ])
        );

        setTasks(
          instructions
            .filter((x) => x.type !== "tracker")
            .map((x) => toTask(x, statusById.get(x.id) ?? "pending"))
            .filter((t) => isForToday(t, today))
        );
        setEnergyState(checkins[0]?.energy_level ?? null);
        setFirstName(profile.first_name);
      } catch (loadError) {
        if (active) setError(errorMessage(loadError));
      } finally {
        if (active) setLoading(false);
      }

      // The weekly chart must never block the rest of the page.
      try {
        const week = await getWeeklyProgress();
        if (active) setWeekly(week);
      } catch {
        if (active) setWeekly(null);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [attempt, today]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const clearActionError = useCallback(() => setActionError(null), []);

  const refreshWeekly = useCallback(async () => {
    try {
      setWeekly(await getWeeklyProgress());
    } catch {
      // Keep the old chart if the refresh fails.
    }
  }, []);

  // Show the change at once, call the API, and undo the change if it fails.
  const optimistic = useCallback(async (change, save, failMessage) => {
    const before = tasksRef.current;
    setActionError(null);
    setTasks(change(before));
    try {
      await save();
      return true;
    } catch (saveError) {
      setTasks(before);
      setActionError(`${failMessage} ${errorMessage(saveError)}`);
      return false;
    }
  }, []);

  const setStatus = useCallback(
    async (id, status) => {
      const apiStatus = status === "done" ? "Done" : "Skipped";
      const ok = await optimistic(
        (list) => list.map((t) => (t.id === id ? { ...t, status } : t)),
        () =>
          status === "pending"
            ? deleteTaskCompletion(id, today)
            : saveTaskCompletion(id, today, apiStatus),
        "Your change was not saved."
      );
      if (ok) refreshWeekly();
    },
    [optimistic, refreshWeekly, today]
  );

  const markDone = useCallback((id) => setStatus(id, "done"), [setStatus]);
  const markSkipped = useCallback((id) => setStatus(id, "skipped"), [setStatus]);
  const markPending = useCallback((id) => setStatus(id, "pending"), [setStatus]);

  const setEnergy = useCallback(
    async (level) => {
      const before = energy;
      setActionError(null);
      setEnergyState(level);
      try {
        await saveDailyCheckin({ checkin_date: today, energy_level: level });
      } catch (saveError) {
        setEnergyState(before);
        setActionError(
          `Your energy was not saved. ${errorMessage(saveError)}`
        );
      }
    },
    [energy, today]
  );

  const addTask = useCallback(
    async ({
      title,
      category = "Personal",
      time = "",
      isEssential = false,
      repeatDays,
      scheduledDate,
    }) => {
      setActionError(null);
      try {
        const created = await addInstruction({
          title: title.trim(),
          instructions_type: "schedule",
          category,
          is_essential: Boolean(isEssential),
          ...(time ? { scheduled_time: time } : {}),
          ...(repeatDays ? { repeat_days: repeatDays } : {}),
          ...(scheduledDate ? { scheduled_date: scheduledDate } : {}),
        });
        const task = toTask(created);
        // A step for another day is saved, but it does not show today.
        if (isForToday(task, today)) {
          setTasks((list) => [task, ...list]);
        }
        refreshWeekly();
        return true;
      } catch (addError) {
        setActionError(`Your step was not added. ${errorMessage(addError)}`);
        return false;
      }
    },
    [refreshWeekly, today]
  );

  const editTask = useCallback(
    async (
      id,
      { title, category, time, isEssential, repeatDays, scheduledDate }
    ) => {
      const updates = {};
      if (title !== undefined) updates.title = title.trim();
      if (category !== undefined) updates.category = category;
      if (time !== undefined) updates.scheduled_time = time || null;
      if (isEssential !== undefined) updates.is_essential = Boolean(isEssential);
      if (repeatDays !== undefined) updates.repeat_days = repeatDays;
      if (scheduledDate !== undefined) {
        updates.scheduled_date = scheduledDate || null;
      }

      const before = tasksRef.current;
      setActionError(null);
      setTasks(
        before
          .map((t) =>
            t.id === id
              ? {
                  ...t,
                  ...(title !== undefined && { title: title.trim() }),
                  ...(category !== undefined && { category }),
                  ...(time !== undefined && { time }),
                  ...(isEssential !== undefined && {
                    isEssential: Boolean(isEssential),
                  }),
                  ...(repeatDays !== undefined && { repeatDays }),
                  ...(scheduledDate !== undefined && {
                    scheduledDate: scheduledDate || null,
                  }),
                }
              : t
          )
          // If the step was moved to another day, it leaves today's list.
          .filter((t) => isForToday(t, today))
      );
      try {
        await updateInstruction(id, updates);
        refreshWeekly();
        return true;
      } catch (editError) {
        setTasks(before);
        setActionError(`Your change was not saved. ${errorMessage(editError)}`);
        return false;
      }
    },
    [refreshWeekly, today]
  );

  const removeTask = useCallback(
    async (id) => {
      const ok = await optimistic(
        (list) => list.filter((t) => t.id !== id),
        () => deleteInstruction(id),
        "The step was not deleted."
      );
      if (ok) refreshWeekly();
    },
    [optimistic, refreshWeekly]
  );

  return {
    loading,
    error,
    actionError,
    clearActionError,
    firstName,
    energy,
    tasks,
    weekly,
    setEnergy,
    addTask,
    markDone,
    markSkipped,
    markPending,
    editTask,
    removeTask,
    reload,
  };
}