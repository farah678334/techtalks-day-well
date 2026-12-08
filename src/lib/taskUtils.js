export function resetTasksForNewDay(tasks) {
  const today = new Date().toDateString();

  const savedDate = localStorage.getItem("daywell-tasks-date");

  if (savedDate !== today) {
    const resetTasks = tasks.map((task) => ({
      ...task,
      done: false,
      skipped: false,
    }));

    localStorage.setItem("daywell-tasks-date", today);
    localStorage.setItem(
      "daywell-tasks",
      JSON.stringify(resetTasks)
    );

    return resetTasks;
  }

  return tasks;
}