export const topics = {
  ai: { name: 'AI', description: 'Learning machines, intelligence, and the work around them.' },
  systems: { name: 'Systems', description: 'The design and behavior of complex software systems.' },
  cpp: { name: 'C++', description: 'Language, performance, and the details that matter.' },
  physics: { name: 'Physics', description: 'Physical models, constraints, and ways of understanding the world.' },
  infrastructure: { name: 'Infrastructure', description: 'The hardware, networks, and foundations beneath software.' },
  economics: { name: 'Economics', description: 'Incentives, resources, and the economics of technological change.' },
  futures: { name: 'Futures', description: 'Predictions and possibilities, held up to evidence.' },
  notes: { name: 'Notes', description: 'Smaller observations, working ideas, and personal notes.' },
} as const;

export type TopicKey = keyof typeof topics;
export const topicKeys = Object.keys(topics) as [TopicKey, ...TopicKey[]];
