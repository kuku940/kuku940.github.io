import {destination} from '../kinds.mjs';
import rss from '@astrojs/rss';
import { posts, link } from '../posts';
export const GET = ({site}: {site: URL}) => rss({
  title: '不卜', description: '善易者不卜', site: new URL(link(), site),
  items: posts.map(p=>({ title:p.title, description:p.description, pubDate:new Date(p.date), link:new URL(destination(p),site).href }))
});
