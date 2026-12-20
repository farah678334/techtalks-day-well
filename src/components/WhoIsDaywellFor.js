import Image from "next/image";
import styles from "./WhoIsDaywellFor.module.css";

const audiences = [
  {
    title: "Managing Chronic Conditions",
    illustration: "/images/illustrations/managing-conditions.svg.svg",
    alt: "Illustration representing daily organization for managing chronic conditions",
  },
  {
    title: "Supporting a Loved One",
    illustration: "/images/illustrations/supporting-loved-one.svg.svg",
    alt: "Illustration representing support for a loved one's daily routines",
  },
  {
    title: "Organizing Health Guidance",
    illustration: "/images/illustrations/organizing-guidance.svg.svg",
    alt: "Illustration representing organized lifestyle guidance",
  },
  {
    title: "Building Consistent Routines",
    illustration: "/images/illustrations/healthy-routines.svg.svg",
    alt: "Illustration representing building consistent everyday routines",
  },
];

export default function WhoIsDaywellFor() {
  return (
    <section
      id="who-its-for"
      className={styles.section}
      aria-labelledby="who-is-daywell-for-heading"
    >
      <div className={styles.inner}>
        <header className={styles.header}>
          <h2 id="who-is-daywell-for-heading" className={styles.heading}>
            Who Daywell Is For
          </h2>
          <p className={styles.subtitle}>
            A little more organization for your everyday wellbeing.
          </p>
        </header>

        <ul className={styles.grid}>
          {audiences.map((audience) => (
            <li className={styles.item} key={audience.title}>
              <div className={styles.illustration}>
                <Image
                  src={audience.illustration}
                  alt={audience.alt}
                  width={170}
                  height={170}
                  sizes="(max-width: 760px) 132px, (max-width: 980px) 150px, 170px"
                  unoptimized
                />
              </div>
              <p className={styles.category}>
                <span>{audience.title}</span>
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
