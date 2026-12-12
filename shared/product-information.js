// Complete product information from the supplied professional revised PDF.
// Prices and preview-edition controls are intentionally not invented from this document.
export const productInformation = {
  title: "THE HARD THING FIRST",
  subtitle: "A Daily Discipline Planner by NFYNYTY VAULT",
  source: "NFYNYTY_VAULT_Product_Information_Professional_Revised.pdf",
  sections: [
    {
      number: 1,
      title: "THE SYSTEM",
      paragraphs: [
        "THE HARD THING FIRST is a digital discipline and productivity planner designed to help people turn intention into action.",
        "It is built for people who know what they need to do but struggle to start, stay focused, remain consistent, or return after losing momentum.",
        "Rather than being only a place to write tasks, the planner combines daily planning, discipline, focus, habit building, reflection, and recovery into one structured system.",
        "It helps users approach the day with greater clarity, take meaningful action, protect their attention, and continue moving forward even after an imperfect day.",
      ],
    },
    {
      number: 2,
      title: "WHAT SETS IT APART",
      emphasis: 2,
      paragraphs: [
        "Most planners are primarily designed to organize tasks, schedules, appointments, or goals.",
        "THE HARD THING FIRST is built around a different question:",
        "What is stopping you from doing what you already know matters?",
        "The system focuses on the real barriers behind inaction—procrastination, distraction, perfectionism, comfort, inconsistent motivation, fragmented attention, and the tendency to abandon a routine after a missed day.",
        "Instead of relying on constant motivation, it gives the user a practical structure for starting, focusing, continuing, and returning.",
        "It is not designed to make your day look more organized on paper. It is designed to help make your actions more intentional in real life.",
      ],
    },
    {
      number: 3,
      title: "THE BARRIERS IT ADDRESSES",
      barriers: [
        {
          number: 1,
          title: "PROCRASTINATION",
          description:
            "Addresses the tendency to postpone important work by helping users identify what needs to be done and move toward meaningful action.",
          label: "Sub-problems it addresses:",
          bullets: [
            "Difficulty starting",
            "Waiting for motivation",
            "Choosing comfort over important work",
            "Avoiding difficult tasks",
            "Overthinking instead of acting",
            "Making excuses",
          ],
        },
        {
          number: 2,
          title: "LOSS OF FOCUS",
          description:
            "Creates greater awareness of where attention is being lost and encourages users to stay with the task that matters.",
          label: "Sub-problems it addresses:",
          bullets: [
            "Phone and digital distractions",
            "Task switching",
            "Fragmented attention",
            "Losing focus during important work",
            "Escaping difficult work",
            "Difficulty staying with one task",
          ],
        },
        {
          number: 3,
          title: "FELL OFF TRACK",
          description:
            "Addresses what happens after a missed day or setback, helping users recognize the break in their routine and make a practical return instead of abandoning the effort.",
          label: "Sub-problems it addresses:",
          bullets: [
            "Missing a day",
            "Breaking a routine",
            "All-or-nothing thinking",
            "Losing consistency",
            "Difficulty restarting",
            "Feeling the need to start everything over",
          ],
        },
      ],
    },
    {
      number: 4,
      title: "WHO IT IS DESIGNED FOR",
      paragraphs: [
        "THE HARD THING FIRST is designed for people who know what they need to do but struggle to consistently do it.",
      ],
      bullets: [
        "Students who struggle to study consistently",
        "Young professionals who struggle to stay productive and focused",
        "Entrepreneurs and freelancers who need greater self-discipline and consistency",
        "People trying to build better daily routines",
        "People who procrastinate or struggle to start important tasks",
        "People who lose focus because of their phone or other distractions",
        "People who repeatedly start goals but struggle to maintain them",
        "People trying to rebuild their routine after falling off track",
      ],
      audienceLabel: "Core audience:",
      audience:
        "Young adults who want to become more disciplined, focused, and consistent but struggle with procrastination, distraction, and maintaining momentum.",
    },
    {
      number: 5,
      title: "WHAT IT INCLUDES",
      bullets: [
        "Daily planning",
        "Focus system",
        "Discipline-building structure",
        "Habit system",
        "Weekly planning and reflection",
        "Monthly planning and reflection",
        "Journal pages",
        "Procrastination guidance",
        "Focus and attention guidance",
        "Reset system for missed days",
        "Excuse-breaking exercises",
        "Progress and momentum reflection",
        "Personal journey reflection",
      ],
      closing:
        "The goal is to give users a system they can actually continue using—not simply another collection of pages to fill in.",
    },
    {
      number: 6,
      title: "THE CORE PRINCIPLE",
      emphasis: 0,
      paragraphs: [
        "You do not need another system that tells you what to do. You need a system that helps you do what you already know matters.",
        "THE HARD THING FIRST was created around that principle.",
      ],
      bullets: [
        "Plan with clarity.",
        "Start with intention.",
        "Protect your attention.",
        "Build consistency.",
        "Return when you fall off.",
        "Keep moving.",
      ],
    },
  ],
};

export function productInformationText(includeTitle = true) {
  const parts = includeTitle
    ? [productInformation.title, productInformation.subtitle]
    : [];
  for (const section of productInformation.sections) {
    parts.push(
      `${section.number}. ${section.title}`,
      ...(section.paragraphs || []),
    );
    for (const barrier of section.barriers || [])
      parts.push(
        `${barrier.number}. ${barrier.title}`,
        barrier.description,
        barrier.label,
        ...barrier.bullets,
      );
    parts.push(...(section.bullets || []));
    if (section.audience) parts.push(section.audienceLabel, section.audience);
    if (section.closing) parts.push(section.closing);
  }
  return parts.join("\n");
}
