// GitHub lists an issue's comments oldest first. The last ten can span two pages.
export async function recentReplies(count, fetchPage) {
  if (!count) return [];
  const last = Math.ceil(count / 10);
  let rows = await fetchPage(last);
  if (last > 1 && rows.length < 10) rows = [...await fetchPage(last - 1), ...rows];
  if (!rows.length) throw new Error('Missing comments');
  return rows.slice(-10).reverse().map(({id, user, created_at, body}) => ({
    id, author: user?.login || '已注销用户', date: created_at.slice(0,10),
    text: body.length > 1200 ? body.slice(0,1200)+'…' : body
  }));
}
