import type { UXArchitectureResponse } from "@/types/ux-architect";

export const sampleBrief: UXArchitectureResponse = {
  quickAnswer: {
    answer:
      "Show who can make the walk and why the owner can trust them. A long list of nearby walkers won’t help someone stuck at work if nobody can confirm a time.",
    steps: [
      {
        title: "Start with the last missed walk",
        detail: "Ask an owner what they did when they couldn’t get home and where they got stuck.",
      },
      {
        title: "Check what walkers can promise",
        detail: "Find out how much notice a walker needs and when they can confirm a request.",
      },
      {
        title: "Sketch the handoff",
        detail: "Show the time, dog’s needs and pickup plan before the owner sends the request.",
      },
    ],
  },
  projectTitle: "Finding a dog walker",
  valueProposition:
    "Help dog owners find a nearby walker they trust, even on short notice.",
  researchNote:
    "This example uses fictional personas. Check the assumptions with real dog owners and walkers.",
  validation: {
    assumption: "Owners will request a walk from someone new if they can check reviews and availability first.",
    experiment: "Give a dog owner two walker profiles and ask them to arrange a walk for this afternoon. Watch what they check before they commit.",
    decision: "If they stop to ask how the walker will enter the home, add a pickup agreement before booking and test again.",
  },
  personas: [
    {
      archetype: "The time-pressed commuter",
      context: "A dog owner whose return time changes with work and travel.",
      primaryGoal: "Arrange reliable care without disrupting a busy day.",
      coreFrustration: "Availability and response times are hard to compare quickly.",
      keyBehavior: "Checks schedule, distance, and confirmation before booking.",
      techComfort: "Comfortable with mobile booking and messaging.",
    },
    {
      archetype: "The cautious first-time owner",
      context: "A newer dog owner who wants reassurance before sharing access.",
      primaryGoal: "Find a capable walker they can trust with their dog.",
      coreFrustration: "Profiles do not always make experience and expectations clear.",
      keyBehavior: "Reads reviews and asks questions before committing.",
      techComfort: "Uses common apps but values clear guidance.",
    },
    {
      archetype: "The flexible neighborhood walker",
      context: "A local walker balancing multiple requests throughout the week.",
      primaryGoal: "Manage availability and accept suitable walks efficiently.",
      coreFrustration: "Schedule changes and incomplete pet details create extra coordination.",
      keyBehavior: "Reviews location, timing, and care notes before accepting.",
      techComfort: "Comfortable managing work from a phone.",
    },
  ],
  journey: [
    {
      stageName: "Need emerges",
      userAction: "Realizes their usual care plan will not cover an upcoming day.",
      emotionalState: "Concerned",
      friction: "The need may be urgent and the schedule uncertain.",
      uxOpportunity: "Make the next available care options easy to scan.",
    },
    {
      stageName: "Explore nearby care",
      userAction: "Checks walkers by availability, distance, and experience.",
      emotionalState: "Hopeful, but cautious",
      friction: "Profiles can make qualifications and fit difficult to compare.",
      uxOpportunity: "Show consistent profile details and trust signals.",
    },
    {
      stageName: "Choose a walker",
      userAction: "Reviews a profile and sends a booking request with care notes.",
      emotionalState: "Careful",
      friction: "The owner may not know whether the walker understood key needs.",
      uxOpportunity: "Summarize schedule and pet instructions before sending.",
    },
    {
      stageName: "Coordinate the walk",
      userAction: "Confirms details and follows progress after the request is accepted.",
      emotionalState: "Reassured, if informed",
      friction: "Last-minute changes can be hard to communicate.",
      uxOpportunity: "Keep updates and a clear contact path in one place.",
    },
    {
      stageName: "Review and repeat",
      userAction: "Shares feedback and decides whether to book again.",
      emotionalState: "Satisfied or uncertain",
      friction: "Useful care preferences can be lost between bookings.",
      uxOpportunity: "Make feedback and repeat booking straightforward.",
    },
  ],
  wireframes: [
    {
      screenName: "Discover care",
      purpose: "Find available walkers who match a location and time.",
      blocks: [
        { type: "header", label: "Neighborhood + profile", annotation: "Location and account access." },
        { type: "search", label: "When and where", annotation: "Set a time window and nearby area." },
        { type: "map", label: "Walkers nearby", annotation: "See who is close enough for a last-minute walk." },
        { type: "card-grid", label: "Available walkers", annotation: "Compare experience, distance, and ratings." },
        { type: "tabs", label: "Bottom navigation", annotation: "Jump between home, bookings, messages, and profile." },
      ],
    },
    {
      screenName: "Walker profile",
      purpose: "Understand fit and request a walk with clear care details.",
      blocks: [
        { type: "header", label: "Walker summary", annotation: "Name, location, and availability." },
        { type: "media", label: "Intro photo and video", annotation: "Help owners recognize the walker before sharing access." },
        { type: "hero", label: "Experience and approach", annotation: "Introduce care style and qualifications." },
        { type: "list", label: "Reviews and details", annotation: "Surface relevant trust information." },
        { type: "cta", label: "Request a walk", annotation: "Continue with the selected time." },
      ],
    },
    {
      screenName: "Confirm request",
      purpose: "Review the booking details and share important pet instructions.",
      blocks: [
        { type: "header", label: "Request details", annotation: "Keep the selected walker visible." },
        { type: "calendar", label: "Date and time", annotation: "Pick a walk slot that fits a changing schedule." },
        { type: "list", label: "Dog and address", annotation: "Review who is being walked and where." },
        { type: "form", label: "Care notes", annotation: "Add instructions and contact preferences." },
        { type: "cta", label: "Send request", annotation: "Confirm before notifying the walker." },
      ],
    },
  ],
};
