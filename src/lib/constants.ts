/** Usual steps for each kind of project: [step, share of the time available]. */
export const PROJECT_PLANS: Record<string, [string, number][]> = {
  'Backend service or CLI': [
    ['Write the README first: what it does and an example', 0.08],
    ['Build the smallest version that works', 0.3],
    ['Add tests', 0.45],
    ['Handle errors and edge cases', 0.6],
    ['Package it with Docker', 0.72],
    ['Set up CI', 0.8],
    ['Deploy or release it', 0.9],
    ['Write a guide about how it works', 1],
  ],
  'Web or mobile app': [
    ['Write down who it is for and the 3 features it needs', 0.05],
    ['Sketch every screen', 0.12],
    ['Set up the repo and deploy a blank page', 0.18],
    ['Design the data model', 0.25],
    ['Build the main feature end to end', 0.5],
    ['Add sign-in and the remaining features', 0.7],
    ['Test it with 3 real users', 0.82],
    ['Fix what they stumbled on', 0.92],
    ['Write the README and record a demo', 1],
  ],
  'Machine learning': [
    ['State the question and the metric that decides success', 0.05],
    ['Read 3 to 5 related papers', 0.15],
    ['Collect and check the dataset', 0.28],
    ['Split the data and build a simple baseline', 0.4],
    ['Train the main model', 0.6],
    ['Run ablations and error analysis', 0.78],
    ['Make the plots and results table', 0.88],
    ['Write the report and clean up the code', 1],
  ],
  'Research paper': [
    ['Agree the research question with your guide', 0.05],
    ['Finish the literature review', 0.2],
    ['Settle the method', 0.32],
    ['Run the experiments', 0.6],
    ['Analyse the results', 0.75],
    ['Write the first draft', 0.88],
    ['Revise after feedback', 0.96],
    ['Submit', 1],
  ],
  Hackathon: [
    ['Read the rules and judging criteria', 0.05],
    ['Pick one problem and one user', 0.12],
    ['Agree who builds what', 0.18],
    ['Get the core demo path working', 0.6],
    ['Polish the interface', 0.75],
    ['Prepare the pitch', 0.88],
    ['Rehearse twice and submit', 1],
  ],
  'Hardware or lab': [
    ['Write the specification', 0.08],
    ['Draw the circuit or CAD', 0.22],
    ['List and order the parts', 0.3],
    ['Build the first prototype', 0.55],
    ['Test it and record measurements', 0.72],
    ['Make the second version', 0.88],
    ['Write the report and record a demo', 1],
  ],
  'Course project': [
    ['Read the brief and the marking scheme', 0.05],
    ['Choose the topic and split the work', 0.15],
    ['Finish the background study', 0.3],
    ['Do the main work', 0.65],
    ['Write the report', 0.85],
    ['Make the slides', 0.93],
    ['Rehearse and submit', 1],
  ],
};

/** Stages each kind of content moves through. The last one means finished. */
export const PIPELINES: Record<string, string[]> = {
  Writing: ['Idea', 'Drafting', 'Editing', 'Published'],
  Instagram: ['Idea', 'Script', 'Recording', 'Editing', 'Published'],
  LFX: ['Found', 'Working', 'In review', 'Merged'],
};

export const PROJECT_STATUS = ['Idea', 'Active', 'Paused', 'Done'];
export const LANES = ['To do', 'Doing', 'Done'];
export const APPLICATION_STAGES = ['To apply', 'Applied', 'Test', 'Interview', 'Offer', 'Closed'];
export const TOPIC_STATUS = ['Not started', 'Learning', 'Done', 'Revise again'];
export const PAPERS = ['Plain', 'Lines', 'Grid'];

/** What each type of subject can hold. The first one is the main kind. */
export const MATERIAL_KINDS: Record<string, string[]> = {
  Classroom: ['Lecture notes', 'Slides', 'Assignment', 'Past paper', 'Syllabus', 'Book', 'Link'],
  Project: ['Brief', 'Reference', 'Meeting notes', 'Report', 'Data', 'Slides', 'Link'],
  'Lab only': ['Experiment', 'Lab record', 'Manual', 'Viva questions', 'Reading', 'Link'],
};

export const isFinalStage = (channel: string, stage: string): boolean =>
  PIPELINES[channel]?.at(-1) === stage;
