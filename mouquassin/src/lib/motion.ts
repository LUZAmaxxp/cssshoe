export const EASE = [0.25, 0.1, 0.25, 1] as const;

export const durations = {
  feedback: 0.25,
  hover: 0.35,
  reveal: 0.9,
  progress: 0.6,
  draw: 0.7,
} as const;

export const STAGGER = 0.1;

export const drawerSpring = {
  type: "spring" as const,
  damping: 30,
  stiffness: 300,
};
