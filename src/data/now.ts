export interface NowSection {
  title: string;
  items: string[];
}

/** Fill in real activities and set updatedAt to the date you edit this page. */
export const now = {
  updatedAt: null as string | null,
  introduction: '',
  sections: [] as NowSection[],
};
