export const motionTokens = {
  micro: { duration: 0.2, ease: [0.2, 0.8, 0.2, 1] as const },
  panel: { duration: 0.38, ease: [0.2, 0.8, 0.2, 1] as const },
  entry: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as const }
};

export const fadeSlide = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 }
};

export const appEntry = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { ...motionTokens.entry, staggerChildren: 0.07 }
  }
};

export const panelSlide = {
  hidden: { opacity: 0, x: 24 },
  visible: { opacity: 1, x: 0, transition: motionTokens.panel },
  exit: { opacity: 0, x: 18, transition: motionTokens.micro }
};

export const listItem = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: motionTokens.micro }
};
