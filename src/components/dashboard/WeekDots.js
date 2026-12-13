import styles from "./WeekDots.module.css";

export default function WeekDots({ weekly = [] }) {
  if (!Array.isArray(weekly) || weekly.length === 0) {
    return null;
  }

  const lastIndex = weekly.length - 1;

  return (
    <ul className={styles.list} aria-label="Progress for the last 7 days">
      {weekly.map((item, index) => {
        const progress = Math.max(0, Math.min(100, Number(item.progress) || 0));
        const isToday = index === lastIndex;

        return (
          <li
            key={item.date}
            className={styles.item}
            aria-label={`${item.day}: ${progress}% done${isToday ? " (today)" : ""}`}
          >
            <span
              className={`${styles.dot} ${isToday ? styles.today : ""}`}
              style={{ "--progress": `${progress}%` }}
            />
            <span className={isToday ? styles.dayToday : styles.day}>
              {item.day}
            </span>
          </li>
        );
      })}
    </ul>
  );
}