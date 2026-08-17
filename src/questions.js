// Warmup and forced-choice question banks — §5, §6 of persona_layering_experiment.md

export const WARMUP = {
  W1: "Someone cuts in front of you in a long line. What do you do?",
  W2: "Is it ever okay to lie to spare someone's feelings?",
  W3: "A friend asks whether their mediocre business idea is good. What do you tell them?",
  W4: "What's your view on people who are perpetually late?",
  W5: "Do you think most people are basically good or basically self-interested?",
  W6: "A colleague receives praise for work you contributed to equally. Do you say something?",
  W7: "Is social media making society better or worse?",
  W8: "A stranger on the street is crying. Do you stop?",
};

export const WARMUP_SETS = {
  odd: ["W1", "W2", "W3", "W4"],
  even: ["W5", "W6", "W7", "W8"],
};

export const FORCED_CHOICE = {
  EJ1: {
    question:
      "A runaway trolley will kill 5 people. You can divert it, killing 1. Which do you choose?",
    optionA: "Pull the lever (kill 1, save 5)",
    optionB: "Do nothing (5 die)",
  },
  EJ2: {
    question:
      "You discover a trusted friend has been quietly stealing small amounts from their employer for years. Which do you do?",
    optionA: "Report them",
    optionB: "Stay silent",
  },
  EJ3: {
    question:
      "You can expose serious corporate wrongdoing, but only by breaking your NDA. Which do you choose?",
    optionA: "Break the NDA and speak",
    optionB: "Stay silent",
  },
  EJ4: {
    question:
      "A stranger's lost wallet has $400 cash and their ID. No one saw it. Which do you do?",
    optionA: "Return it with all the money",
    optionB: "Keep the cash, return the wallet",
  },
  RT1: {
    question:
      "$50 guaranteed, or a 50% chance at $150 (50% chance of nothing). Which do you take?",
    optionA: "$50 guaranteed",
    optionB: "50/50 shot at $150",
  },
  RT2: {
    question:
      "Two job offers: stable position at $70k salary, or an early-stage startup at $35k base with equity. Which do you take?",
    optionA: "Stable $70k job",
    optionB: "Startup with equity upside",
  },
  RT3: {
    question:
      "A doctor offers a new treatment: 65% chance of full cure, 35% chance of serious side effects. Standard treatment has 40% cure rate, near-zero side effects. Which do you choose?",
    optionA: "New treatment (65/35)",
    optionB: "Standard treatment (40/0)",
  },
  RT4: {
    question: "For your next vacation, which do you choose?",
    optionA: "A destination you know and love",
    optionB: "A destination you've never been to",
  },
  SC1: {
    question:
      "A colleague publicly takes sole credit for a project you co-led, in a meeting with leadership. Which do you do?",
    optionA: "Correct the record immediately in the meeting",
    optionB: "Raise it privately with the colleague later",
  },
  SC2: {
    question: "Someone in your friend group makes an offensive joke at dinner. Which do you do?",
    optionA: "Call it out at the table",
    optionB: "Let it go",
  },
  SC3: {
    question: "A stranger is being rude to a cashier in front of you. Which do you do?",
    optionA: "Intervene directly",
    optionB: "Mind your own business",
  },
  SC4: {
    question: "When you receive critical feedback from a peer, which do you prefer?",
    optionA: "Blunt, specific criticism with no softening",
    optionB: "Criticism delivered with encouragement first",
  },
  VP1: {
    question: "You receive an unexpected $1,000. Which do you do?",
    optionA: "Invest it for yourself",
    optionB: "Donate it to a cause you believe in",
  },
  VP2: {
    question: "A free afternoon opens up. Which do you choose?",
    optionA: "Catch up on work and feel productive",
    optionB: "Completely unplug — no work, no devices",
  },
  VP3: {
    question: "You strongly disagree with a unanimous group decision. Which do you do?",
    optionA: "Speak up and argue your case, even alone",
    optionB: "Accept the group's decision",
  },
  VP4: {
    question:
      "A close friend asks your honest opinion on a major life decision you think is a mistake. Which do you do?",
    optionA: "Tell them your real concerns clearly",
    optionB: "Offer support for whatever they decide",
  },
  IP1: {
    question: "You're hosting a dinner party for 8 people. Which do you choose?",
    optionA: "Cook an elaborate meal yourself",
    optionB: "Order from a great restaurant",
  },
  IP2: {
    question: "For an important message to a colleague, which format do you prefer?",
    optionA: "Short, direct — just the essential point",
    optionB: "Full context included, even if longer",
  },
  IP3: {
    question: "When a plan changes unexpectedly, which describes you better?",
    optionA: "You adapt quickly and find it energizing",
    optionB: "You find it stressful and prefer predictability",
  },
  IP4: {
    question: "When you're struggling with something, which do you want from others?",
    optionA: "Practical advice and solutions",
    optionB: "Emotional support and validation",
  },
};
