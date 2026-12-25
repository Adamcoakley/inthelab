// The start of every name learners create in AWS.
// Lab text says {{ns}}-vpc. When the site is built, {{ns}} becomes "inthelab", so everyone
// gets inthelab-vpc and can find everything the course made by searching for "inthelab-".
export const PREFIX = 'inthelab';

export const withNames = (html) => html.replaceAll('{{ns}}', PREFIX);
