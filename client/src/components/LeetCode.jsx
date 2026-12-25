import { useEffect, useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import api from '../services/api';
import { Button } from './ui/button';
import { Input, Label } from './ui/form';
import { Card, CardContent } from './ui/card';
import { getApiErrorMessage } from '../lib/errors';

export default function LeetCode() {
  const [profile, setProfile] = useState(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      try {
        const { data } = await api.get('/leetcode', { signal });
        if (signal.aborted) return;
        setProfile(data);
        if (data && Date.now() - Date.parse(data.syncedAt) > 6 * 3600000) {
          const result = await api.post('/leetcode', { username: data.username }, { signal });
          if (!signal.aborted) setProfile(result.data);
        }
      } catch (err) {
        if (!signal.aborted) setError(getApiErrorMessage(err, 'Unable to load LeetCode progress.'));
      } finally {
        if (!signal.aborted) setBusy(false);
      }
    }
    load();
    return () => controller.abort();
  }, []);

  async function change(remove = false) {
    setBusy(true);
    setError('');
    try {
      if (remove) {
        await api.delete('/leetcode');
        setProfile(null);
        setName('');
      } else {
        const { data } = await api.post('/leetcode', { username: profile?.username || name.trim() });
        setProfile(data);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update LeetCode progress.'));
    } finally { setBusy(false); }
  }

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold">LeetCode progress</h3>
            <p className="mt-1 text-sm text-slate-500">Public totals are separate from your practice log.</p>
          </div>
          {profile && <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={busy} onClick={() => change()}>
              <RefreshCw className={busy ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />Refresh
            </Button>
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => change(true)}>Disconnect</Button>
          </div>}
        </div>
        {profile ? <>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <a className="inline-flex items-center gap-1 break-all font-semibold text-indigo-700" href={'https://leetcode.com/u/' + encodeURIComponent(profile.username) + '/'} target="_blank" rel="noreferrer">
              {profile.username}<ExternalLink className="h-3 w-3" />
            </a>
            <span>Synced {new Date(profile.syncedAt).toLocaleString()} · Refreshes on visits after six hours</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {['All', 'Easy', 'Medium', 'Hard'].map(level => <div key={level} className="rounded-md bg-slate-50 p-3">
              <p className="text-xs text-slate-600">{level === 'All' ? 'Total solved' : level}</p>
              <p className="text-xl font-semibold">{profile.counts[level]}</p>
            </div>)}
          </div>
          {profile.recent.length > 0 && <details className="text-sm">
            <summary className="cursor-pointer font-medium">Recent accepted submissions</summary>
            {profile.recent.map((item, i) => <a key={i} className="mt-2 flex justify-between gap-2 text-indigo-700" href={'https://leetcode.com/problems/' + item.slug + '/'} target="_blank" rel="noreferrer">
              {item.title}<span className="text-slate-500">{new Date(item.date).toLocaleDateString()}</span>
            </a>)}
          </details>}
        </> : <form className="flex flex-wrap items-end gap-2" onSubmit={e => { e.preventDefault(); change(); }}>
          <div className="min-w-0 flex-1 basis-48 space-y-1">
            <Label htmlFor="leetcode">Public LeetCode username</Label>
            <Input id="leetcode" value={name} onChange={e => setName(e.target.value)} placeholder="Your username" maxLength={40} required disabled={busy} />
          </div>
          <Button disabled={busy || !name.trim()}>{busy ? 'Loading…' : 'Sync LeetCode'}</Button>
        </form>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </CardContent>
    </Card>
  );
}
