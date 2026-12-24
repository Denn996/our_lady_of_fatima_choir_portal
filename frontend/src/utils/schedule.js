const DAY_TO_JS = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

/**
 * Returns the soonest upcoming PracticeSchedule session and a friendly countdown string.
 */
export function getNextPractice(schedules = []) {
  if (!Array.isArray(schedules) || schedules.length === 0) return null;
  const now = new Date();
  let best = null;

  for (const slot of schedules) {
    if (slot.is_active === false) continue;
    const targetDay = DAY_TO_JS[slot.day_of_week];
    if (targetDay === undefined) continue;

    const [hh, mm] = (slot.start_time || "17:30").split(":").map(Number);
    const candidate = new Date(now);
    let diffDays = (targetDay - now.getDay() + 7) % 7;
    candidate.setDate(now.getDate() + diffDays);
    candidate.setHours(hh || 0, mm || 0, 0, 0);

    if (candidate <= now) {
      candidate.setDate(candidate.getDate() + 7);
    }

    if (!best || candidate < best.date) {
      best = { slot, date: candidate };
    }
  }

  if (!best) return null;
  const diffMs = best.date - now;
  const totalHours = Math.floor(diffMs / 3600000);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const mins = Math.floor((diffMs % 3600000) / 60000);

  let countdown = "";
  if (days >= 1) {
    countdown = `In ${days} day${days === 1 ? "" : "s"}${hours ? `, ${hours} hr${hours === 1 ? "" : "s"}` : ""}`;
  } else if (hours >= 1) {
    countdown = `Today in ${hours} hr${hours === 1 ? "" : "s"} ${mins} min`;
  } else {
    countdown = `Starting in ${Math.max(1, mins)} min`;
  }

  return { ...best, countdown };
}
