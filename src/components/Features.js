import styles from "./Features.module.css";

const weeklyDays = [
  { day: "M", level: "light" },
  { day: "T", level: "full" },
  { day: "W", level: "medium" },
  { day: "T", level: "light" },
  { day: "F", level: "full" },
  { day: "S", level: "medium" },
  { day: "S", level: "light" },
];

const patterns = ["Sleep", "Movement", "Stress", "Energy", "Mood", "Routines"];

export default function Features() {
  return (
    <section
      id="features"
      className={styles.section}
      aria-labelledby="features-heading"
    >
      <div className={styles.inner}>
        <header className={styles.intro}>
          <p className={styles.eyebrow}>A more thoughtful way to plan</p>
          <h2 id="features-heading" className={styles.heading}>
            More than a routine. A better way to manage your day.
          </h2>
          
        </header>

        <div className={styles.featureGrid}>
          <article className={`${styles.feature} ${styles.conditions}`}>
            <div className={styles.featureCopy}>
              
              <h3>Different needs. One organized space.</h3>
              <p>
                Managing more than one health condition shouldn’t mean juggling
                multiple routines. Bring your lifestyle guidance together in one
                place, organized around your needs.
              </p>
            </div>
            <div className={styles.groupVisual} role="img" aria-label="Guidance grouped by need">
              <div className={styles.groupCard}>
                <span className={styles.groupOverline}>Your space</span>
                <strong>Guidance, together</strong>
                <div className={styles.groupRow}>
                  <span className={styles.groupDot} />
                  <span>Heart health</span>
                  <span className={styles.groupCount}>03</span>
                </div>
                <div className={styles.groupRow}>
                  <span className={`${styles.groupDot} ${styles.dotSoft}`} />
                  <span>Digestive health</span>
                  <span className={styles.groupCount}>02</span>
                </div>
                <div className={styles.groupRow}>
                  <span className={`${styles.groupDot} ${styles.dotPale}`} />
                  <span>Rest &amp; recovery</span>
                  <span className={styles.groupCount}>04</span>
                </div>
              </div>
              <span className={`${styles.groupTag} ${styles.tagTop}`}>One place</span>
              <span className={`${styles.groupTag} ${styles.tagBottom}`}>Your routines</span>
            </div>
          </article>

          <article className={`${styles.feature} ${styles.checkin}`}>
            <div className={styles.featureCopy}>
             
              <h3>Make space for how you feel.</h3>
              <p>
                Take a moment to check in with yourself. Track your energy,
                symptoms, and daily habits to keep a record of how your days are
                going.
              </p>
            </div>
            <div className={styles.checkinPreview} role="img" aria-label="Daily check-in preview">
              <div className={styles.previewTop}>
                <div>
                  <span className={styles.previewOverline}>TODAY · WEDNESDAY</span>
                  <strong>A little check-in</strong>
                </div>
                <span className={styles.previewMark} aria-hidden="true">✳</span>
              </div>
              <div className={styles.checkinRow}>
                <span>Energy</span>
                <span className={styles.rating} aria-hidden="true">
                  <i /><i /><i className={styles.ratingSelected} /><i /><i />
                </span>
              </div>
              <div className={styles.checkinRow}>
                <span>Mood</span>
                <span className={styles.moodChoice}>Steady <span aria-hidden="true">⌄</span></span>
              </div>
              <div className={styles.symptomsBlock}>
                <span>Symptoms</span>
                <div className={styles.symptomTags}>
                  <span>Feeling okay</span>
                  <span>+ Add a note</span>
                </div>
              </div>
            </div>
          </article>

          <article className={`${styles.feature} ${styles.lightDay}`}>
            <div className={styles.lightCopy}>
             
              <h3>Some days, doing less is enough.</h3>
              <p>
                When your day feels overwhelming, Light Day helps you focus on a
                gentler routine and what feels manageable. No pressure. No guilt.
              </p>
              <p className={styles.lightAside}>
                Your day can meet you where you are.
              </p>
            </div>
            <div className={styles.dayComparison}>
              <div className={styles.dayPanel}>
                <div className={styles.dayPanelHead}>
                  <span className={styles.dayDot} />
                  <span>Regular day</span>
                </div>
                <ul>
                  <li><span className={styles.taskTick} /> Morning routine</li>
                  <li><span className={styles.taskTick} /> Make time to move</li>
                  <li><span className={styles.taskTick} /> Plan nourishing meals</li>
                  <li><span className={styles.taskTick} /> Wind down for rest</li>
                </ul>
                <span className={styles.dayFoot}>A little structure for today</span>
              </div>
              <div className={`${styles.dayPanel} ${styles.gentlePanel}`}>
                <div className={styles.dayPanelHead}>
                  <span className={`${styles.dayDot} ${styles.gentleDot}`} />
                  <span>Light Day</span>
                </div>
                <div className={styles.gentleNote}>
                  <span className={styles.gentleLeaf} aria-hidden="true">✳</span>
                  <strong>Keep it gentle</strong>
                  <span>Choose what feels manageable today.</span>
                </div>
                <div className={styles.gentleTask}>
                  <span className={styles.taskTick} />
                  <span>One small thing, at your pace</span>
                </div>
                <span className={styles.dayFoot}>There’s room to adjust</span>
              </div>
            </div>
          </article>

          <article className={`${styles.feature} ${styles.weekly}`}>
            <div className={styles.featureCopy}>
             
              <h3>Look back on your week.</h3>
              <p>
                See your routines and check-ins come together, giving you a
                clearer picture of how your days have been.
              </p>
            </div>
            <div className={styles.weeklyPreview} role="img" aria-label="Illustrative weekly activity overview">
              <div className={styles.weeklyHead}>
                <div>
                  <span className={styles.previewOverline}>YOUR WEEK</span>
                  <strong>A week in view</strong>
                </div>
                <span className={styles.weeklyDate}>May 12–18</span>
              </div>
              <div className={styles.weekBars}>
                {weeklyDays.map((item, index) => (
                  <div className={styles.weekDay} key={`${item.day}-${index}`}>
                    <span className={`${styles.weekBar} ${styles[item.level]}`} />
                    <span>{item.day}</span>
                  </div>
                ))}
              </div>
              <div className={styles.weeklyFoot}>
                <span className={styles.weeklyLegend} />
                Small moments, gathered over time
              </div>
            </div>
          </article>

          <article className={`${styles.feature} ${styles.guidance}`}>
            <div className={styles.guidanceCopy}>
              
              <h3>Your guidance. Your way.</h3>
              <p>
                Add the lifestyle instructions you’ve received from your
                healthcare professionals. Daywell helps you organize them
                without changing or adding to them.
              </p>
            </div>
            <div className={styles.guidancePreview} role="img" aria-label="User-added guidance organized into categories">
              <div className={styles.guidanceTop}>
                <span className={styles.guidanceIcon} aria-hidden="true">≡</span>
                <div>
                  <span className={styles.previewOverline}>YOUR GUIDANCE</span>
                  <strong>Organized by you</strong>
                </div>
                <span className={styles.addMark} aria-hidden="true">＋</span>
              </div>
              <div className={styles.guidanceItem}>
                <span>Movement</span><span>Added by you <i>↗</i></span>
              </div>
              <div className={styles.guidanceItem}>
                <span>Meals</span><span>Added by you <i>↗</i></span>
              </div>
              <div className={styles.guidanceItem}>
                <span>Rest</span><span>Added by you <i>↗</i></span>
              </div>
            </div>
          </article>
        </div>

        <section className={styles.showcase} aria-labelledby="patterns-heading">
          <div className={styles.showcaseCopy}>
            
            <h3 id="patterns-heading">Your everyday habits. Your own patterns.</h3>
            <p>
              Reflect on your daily routines and check-ins over time, and
              explore your own records in one place.
            </p>
            <p className={styles.disclaimer}>
              Daywell helps you follow your daily routines and check-ins over time in one clear, organized space made for your everyday life.
            </p>
          </div>
          <div className={styles.patternVisual} role="img" aria-label="Everyday categories gathered around a weekly check-in record">
            <div className={styles.patternCategories} aria-hidden="true">
              {patterns.map((pattern, index) => (
                <span className={`${styles.patternTag} ${styles[`pattern${index + 1}`]}`} key={pattern}>
                  <i />{pattern}
                </span>
              ))}
            </div>
            <div className={styles.recordCard}>
              <div className={styles.recordHead}>
                <span>YOUR RECORDS</span>
                <span>THIS WEEK</span>
              </div>
              <strong>Daily check-ins</strong>
              <div className={styles.recordDays}>
                {weeklyDays.map((item, index) => (
                  <span className={styles.recordDay} key={`${item.day}-record-${index}`}>
                    <i className={index === 2 || index === 5 ? styles.recordDotSoft : ""} />
                    {item.day}
                  </span>
                ))}
              </div>
              <div className={styles.recordNote}>
                <span className={styles.recordNoteLine} />
                <span className={styles.recordNoteLineShort} />
              </div>
            </div>
            <svg className={styles.patternLines} viewBox="0 0 520 300" fill="none" aria-hidden="true">
              <path d="M75 58C122 58 128 111 190 120M445 58C398 58 390 111 330 120M75 243C122 243 128 190 190 180M445 243C398 243 390 190 330 180" />
            </svg>
          </div>
        </section>
      </div>
    </section>
  );
}
