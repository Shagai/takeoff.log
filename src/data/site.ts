export interface SiteConfig {
  name: string;
  subtitle: string;
  description: string;
  author: { name: string; bio: string };
  about: string[];
  githubUrl?: string;
  repository?: { url: string; branch: string };
}

/** Edit the identity here. Add GitHub links only after the repository is known. */
export const siteConfig: SiteConfig = {
  name: 'takeoff.log',
  subtitle: 'Notes from free fall into the singularity.',
  description: 'Technical notes from an accelerating world.',
  author: {
    name: 'Jorge',
    bio: 'Notes on software, science, and what comes next.',
  },
  about: [
    'I’m Jorge. This is a place to think in public about software, science, and the technological future.',
    'The subjects range from AI and C++ to infrastructure, physics, and economics. The common thread is an engineering perspective: understand the mechanism, examine the evidence, and make the assumptions explicit.',
    'The name is a question as much as a premise. Technology seems to be accelerating, but neither its direction nor its destination is settled. These are notes from inside that uncertainty — a record of ideas to revisit as the world changes.',
  ],
};
