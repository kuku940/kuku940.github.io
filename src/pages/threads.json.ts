import { posts } from '../posts';
export function GET() {
  return Response.json(posts.map(({href,title})=>({href,title})));
}
