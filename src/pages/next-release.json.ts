import { nextRelease } from '../posts';

// The scheduler needs just the timestamp, never unpublished titles or URLs.
export const GET = () => Response.json(nextRelease);
