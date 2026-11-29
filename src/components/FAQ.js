"use client";

import { useState } from "react";
import styles from "./FAQ.module.css";

const questions = [
  {
    question: "Does Daywell work for my specific condition(s)?",
    answer:
      "Daywell is designed to help people manage daily routines while living with one or more health conditions. You can organize the lifestyle guidance you’ve received from your healthcare professionals around your own needs. Daywell isn’t condition-specific medical care, and it doesn’t replace your healthcare professional’s advice.",
  },
  {
    question: "I often forget to use apps. How is Daywell different?",
    answer:
      "Daywell is designed to make checking in feel simple, not like another task you have to keep up with. Your daily plan keeps things organized, and Light Day lets you focus on what’s manageable when you have less energy. You don’t need to have a perfect streak to make progress.",
  },
  {
    question: "Can’t I just use my notes app or journal for this?",
    answer:
      "You certainly can! But keeping everything in notes often means having to organize and revisit it yourself. Daywell brings your guidance, daily routines, check-ins, and progress together in one structured space, so it’s easier to see what’s relevant today and reflect on your week.",
  },
  {
    question: "What does Daywell actually do?",
    answer:
      "Daywell helps you turn the lifestyle guidance you’ve received from your healthcare professionals into an organized daily routine. You can keep track of your tasks, check in on how you’re feeling, and reflect on your routines over time — all in one place, at your own pace.",
  },
  {
    question: "What aspects of my health can I track in Daywell?",
    answer:
      "You can organize lifestyle routines such as meals, movement, and sleep, and record daily check-ins about your habits, energy, and symptoms. Daywell helps you keep track of your own records without diagnosing conditions or interpreting symptoms medically.",
  },
  {
    question: "Can I share my data with my doctor?",
    answer:
      "Daywell is designed to help you keep your personal routines and check-ins organized. Direct sharing with healthcare professionals isn’t currently part of the app. You can still review your own records and choose to discuss them with your doctor during an appointment.",
  },
];

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState(null);

  function toggleQuestion(index) {
    setOpenIndex((currentIndex) => (currentIndex === index ? null : index));
  }

  return (
    <section
      id="faq"
      className={styles.section}
      aria-labelledby="faq-heading"
    >
      <div className={styles.inner}>
        <header className={styles.intro}>
          <h2 id="faq-heading" className={styles.heading}>
            FAQ
          </h2>
        </header>

        <div className={styles.accordion}>
          {questions.map((item, index) => {
            const isOpen = openIndex === index;
            const questionId = `faq-question-${index + 1}`;
            const answerId = `faq-answer-${index + 1}`;

            return (
              <article className={styles.item} key={item.question}>
                <h3 className={styles.questionHeading}>
                  <button
                    id={questionId}
                    className={styles.question}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={answerId}
                    onClick={() => toggleQuestion(index)}
                  >
                    <span className={styles.icon} aria-hidden="true" />
                    <span>{item.question}</span>
                  </button>
                </h3>
                <div
                  id={answerId}
                  className={isOpen ? styles.answerOpen : styles.answer}
                  role="region"
                  aria-labelledby={questionId}
                  aria-hidden={!isOpen}
                >
                  <div className={styles.answerInner}>
                    <p>{item.answer}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
