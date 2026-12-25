const query = `query progress($username: String!) {
  matchedUser(username: $username) {
    username
    submitStatsGlobal { acSubmissionNum { difficulty count } }
  }
  recentAcSubmissionList(username: $username, limit: 10) { title titleSlug timestamp }
}`;

exports.readProfile = async (username) => {
  const response = await fetch('https://leetcode.com/graphql/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com/' },
    body: JSON.stringify({ query, variables: { username } }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('Unavailable');
  const { data, errors } = await response.json();
  if (data?.matchedUser === null && (!errors || errors.some(e => /does not exist|not found/i.test(e.message)))) return null;
  const profile = data?.matchedUser;
  const rows = profile?.submitStatsGlobal?.acSubmissionNum;
  const counts = {};
  for (const level of ['All', 'Easy', 'Medium', 'Hard']) {
    const count = rows?.find(row => row.difficulty === level)?.count;
    if (!Number.isInteger(count) || count < 0) throw new Error('Incomplete profile');
    counts[level] = count;
  }
  const recent = (data.recentAcSubmissionList || [])
    .filter(item => /^[a-z0-9-]+$/i.test(item.titleSlug) && typeof item.title === 'string')
    .map(item => ({ title: item.title, slug: item.titleSlug, date: new Date(Number(item.timestamp) * 1000) }));
  return { username: profile.username, counts, recent, syncedAt: new Date() };
};
