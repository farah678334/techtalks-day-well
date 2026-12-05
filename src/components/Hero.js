import Link from "next/link";
import styles from "./Hero.module.css";

const dailyTasks = [
  { label: "Meals", detail: "Plan with intention", progress: "1 of 3" },
  { label: "Movement", detail: "Make time to move", progress: "Done" },
  { label: "Sleep", detail: "Prepare for rest", progress: "Tonight" },
];

const headlineFirstLine = "Your daily health guidance,";
const headlineSecondLine = "all in one place.";
const headlineLength = headlineFirstLine.length + headlineSecondLine.length;

function renderHeadlineLine(text, startIndex) {
  return Array.from(text, (character, index) => {
    const characterIndex = startIndex + index;
    const isFinalCharacter = characterIndex === headlineLength - 1;

    return (
      <span
        className={
          isFinalCharacter
            ? `${styles.typedCharacter} ${styles.finalCharacter}`
            : styles.typedCharacter
        }
        key={characterIndex}
        style={{ "--character-index": characterIndex }}
      >
        {character}
      </span>
    );
  });
}

export default function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-heading">
      <div className={styles.inner}>
        <div className={styles.copy}>
          <h1
            id="hero-heading"
            className={styles.heading}
            aria-label="Your daily health guidance, all in one place."
          >
            {renderHeadlineLine(headlineFirstLine, 0)}
            <br />
            {renderHeadlineLine(headlineSecondLine, headlineFirstLine.length)}
          </h1>
          <p className={styles.description}>
            Bring together the lifestyle routines and personal notes in one calm, organized space—making it easier to see your days clearly and move at your own pace. 
          </p>
          <Link className={styles.cta} href="#signup">
            Start Your Journey
          </Link>
        </div>

        <div className={styles.visual} aria-label="Illustration of a Daywell daily plan">
          <div className={styles.planCard}>
            <div className={styles.planHeader}>
              <div>
                <p className={styles.eyebrow}>Today</p>
                <h2 className={styles.planTitle}>Your daily plan</h2>
              </div>
              <div className={styles.progressRing} aria-label="One of three tasks complete">
                <span>1/3</span>
              </div>
            </div>

            <div className={styles.taskList}>
              {dailyTasks.map((task, index) => (
                <div className={styles.task} key={task.label}>
                  <span
                    className={
                      index === 1
                        ? `${styles.taskIndicator} ${styles.taskComplete}`
                        : styles.taskIndicator
                    }
                    aria-hidden="true"
                  />
                  <div className={styles.taskCopy}>
                    <p className={styles.taskLabel}>{task.label}</p>
                    <p className={styles.taskDetail}>{task.detail}</p>
                  </div>
                  <span className={styles.taskStatus}>{task.progress}</span>
                </div>
              ))}
            </div>

            <div className={styles.dayNote}>
              <span className={styles.noteMark} aria-hidden="true" />
              <p>One clear plan for today</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
