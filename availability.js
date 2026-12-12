const day = 86400000;
export function reports(issues, now = Date.now()) {
  const groups = new Map();
  for (const issue of issues) {
    const id = /^\[Unavailable\] (public:[a-zA-Z0-9-]+)$/.exec(issue.title)?.[1];
    const age = now - Date.parse(issue.created_at);
    if (!id || issue.pull_request || issue.state !== 'open' || issue.user?.type !== 'User'
      || !issue.user.id || !(age >= 0 && age < 14 * day)) continue;
    if (!groups.has(id)) groups.set(id, new Set());
    groups.get(id).add(issue.user.id);
  }
  return new Map([...groups].map(([key, set]) => [key, set.size]));
}
export function stale(date, now = Date.now()) {
  return now - Date.parse(date) >= 14 * day;
}
export function reportURL(id) {
  const params = new URLSearchParams({title: '[Unavailable] ' + id, body: 'This listing seems unavailable. Please check the source. Do not include personal information.'});
  return 'https://github.com/minglv202-dot/RentLens/issues/new?' + params;
}
