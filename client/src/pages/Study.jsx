import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Label, Select } from '../components/ui/form';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { getApiErrorMessage } from '../lib/errors';

function Progress({ items, label }) {
  const count = items.filter(Boolean).length;
  return <div className="mt-3 flex items-center gap-3">
    <progress className="h-2 min-w-0 flex-1 accent-indigo-600" aria-label={label} value={count} max={items.length} />
    <span className="text-xs font-medium text-slate-600">{count} of {items.length} complete</span>
  </div>;
}

function Task({ checked, disabled, toggle, title, children }) {
  return <label className="flex cursor-pointer items-start gap-3 py-4">
    <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-indigo-600" checked={checked} disabled={disabled} onChange={e => toggle(e.target.checked)} />
    <span className="min-w-0 space-y-1 break-words">
      <span className={'block text-sm font-semibold ' + (checked ? 'text-slate-500 line-through' : 'text-slate-950')}>{title}</span>
      <span className="block text-sm leading-6 text-slate-600">{children}</span>
    </span>
  </label>;
}

export default function Study() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('SDE');
  const [minutes, setMinutes] = useState(60);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api.get('/study', { signal: controller.signal }).then(({ data }) => {
      const names = Object.keys(data.tracks);
      const target = [params.get('company'), ...user.targetCompanies, ...Object.keys(data.plans)]
        .map(value => names.find(n => n.toLowerCase() === value?.toLowerCase())).find(Boolean) || names[0];
      setCompany(target);
      setRole(data.plans[target]?.role || 'SDE');
      setMinutes(data.plans[target]?.minutes || 60);
      setData(data);
    }).catch(err => {
      if (!controller.signal.aborted) setError(getApiErrorMessage(err, 'Could not load plans.'));
    });
    return () => controller.abort();
  }, [params, user]);

  if (!data) return <p role="status">{error || 'Loading study plans…'}</p>;
  const plan = data.plans[company];
  const track = data.tracks[company];
  const checked = track.map((_, i) => data.practiceDone.includes(company + '-' + i));
  const target = '?company=' + encodeURIComponent(company);

  async function generate() {
    if (plan && !window.confirm('Replace the saved ' + company + ' roadmap and its day checkmarks?')) return;
    setBusy('generate');
    setError('');
    try {
      const response = await api.post('/study/generate', { company, role, minutes });
      setData(prev => ({ ...prev, plans: { ...prev.plans, [company]: response.data } }));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not generate your roadmap.'));
    } finally { setBusy(''); }
  }

  async function mark(index, done, roadmap = false) {
    setBusy('save');
    setError('');
    try {
      await api.put('/study/progress', { company, index, done, planId: roadmap ? plan.id : undefined });
      const key = company + '-' + index;
      setData(prev => {
        if (!roadmap) return { ...prev, practiceDone: done ? [...prev.practiceDone, key] : prev.practiceDone.filter(k => k !== key) };
        const days = plan.days.map((day, i) => i === index ? { ...day, done } : day);
        return { ...prev, plans: { ...prev.plans, [company]: { ...plan, days } } };
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not save progress.'));
    } finally { setBusy(''); }
  }

  return <div className="space-y-5">
    <div>
      <h2 className="text-2xl font-semibold">Study plans</h2>
      <p className="mt-1 text-sm text-slate-600">Choose a company to practice its exercises or build your own week with Gemini.</p>
    </div>
    <Card>
      <CardContent className="space-y-3 p-5">
        <div className="grid items-end gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <div className="space-y-1">
            <Label htmlFor="target">Company</Label>
            <Select id="target" disabled={!!busy} value={company} onChange={e => { setError(''); setParams({ company: e.target.value }); }}>
              {Object.keys(data.tracks).map(name => <option value={name} key={name}>{name}{data.plans[name] ? ' · Saved' : ''}</option>)}
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="studyRole">Target role</Label>
            <Select id="studyRole" disabled={!!busy} value={role} onChange={e => setRole(e.target.value)}>
              {data.roles.map(name => <option key={name}>{name}</option>)}
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="time">Daily study time</Label>
            <Select id="time" disabled={!!busy} value={minutes} onChange={e => setMinutes(Number(e.target.value))}>
              {[30, 60, 90, 120].map(n => <option value={n} key={n}>{n} minutes</option>)}
            </Select>
          </div>
          <Button onClick={generate} disabled={!!busy} className="bg-indigo-700 hover:bg-indigo-800 sm:col-span-3 lg:col-span-1">
            <Sparkles className="h-4 w-4" />{busy === 'generate' ? 'Planning your week…' : plan ? 'Regenerate roadmap' : 'Generate roadmap'}
          </Button>
        </div>
        <p className="text-xs leading-5 text-slate-500">Gemini uses your practice statistics, interview scores, missing skills and synced LeetCode totals. One roadmap is saved per company.</p>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </CardContent>
    </Card>
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_1.25fr]">
      <Card>
        <CardContent className="p-5">
          <h3 className="text-lg font-semibold">{company} practice plan</h3>
          <p className="mt-1 text-xs leading-5 text-slate-500">Suggested exercises for practice. Actual interviews vary.</p>
          <Progress items={checked} label="Company practice progress" />
          <div className="divide-y">{track.map((task, i) => <Task key={i} title={'Exercise ' + (i + 1)} checked={checked[i]} disabled={!!busy} toggle={done => mark(i, done)}>{task}</Task>)}</div>
          <div className="flex flex-wrap gap-4 border-t pt-4 text-sm font-medium text-indigo-700">
            <Link to={'/questions' + target}>View {company} questions</Link>
            <Link to={'/interview' + target + '&role=' + encodeURIComponent(role)}>Practice interview →</Link>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-5">
          <h3 className="text-lg font-semibold">Your seven-day roadmap</h3>
          {plan ? <>
            <p className="mt-1 text-sm text-slate-600">{company} · {plan.role} · {plan.minutes} min/day</p>
            <Progress items={plan.days.map(day => day.done)} label="Weekly progress" />
            <div className="divide-y">{plan.days.map((day, i) =>
              <Task key={i} title={'Day ' + (i + 1) + ' · ' + day.title} checked={day.done} disabled={!!busy} toggle={done => mark(i, done, true)}>{day.task}</Task>)}</div>
          </> : <div className="mt-4 rounded-lg bg-indigo-50 p-5 text-sm leading-6 text-indigo-950">
            <p className="font-semibold">Start with your current progress</p>
            <p className="mt-1">Generate a daily checklist tailored to your role and time budget. If you are just starting, your first task will help identify gaps.</p>
            <Link className="mt-4 inline-flex items-center gap-2 font-semibold" to="/dsa">Log practice or sync LeetCode <ArrowRight className="h-4 w-4" /></Link>
          </div>}
        </CardContent>
      </Card>
    </div>
  </div>;
}
