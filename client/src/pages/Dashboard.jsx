import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpenCheck, Bot, Building2, CheckCircle2, GraduationCap, LibraryBig, ListTodo, UserRound, TrendingUp, Target, FileText, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import InterviewChart from '../components/InterviewChart';
import api from '../services/api';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const companies = user?.targetCompanies || [];

  const [dsaStats, setDsaStats] = useState(null);
  const [interviewSessions, setInterviewSessions] = useState([]);
  const [latestResume, setLatestResume] = useState(null);
  const [partial, setPartial] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      api.get('/dsa/stats'),
      api.get('/interview/sessions'),
      api.get('/resume/history'),
    ]).then(results => {
      if (!active) return;
      const [stats, sessions, scans] = results;
      setPartial(results.some(result => result.status === 'rejected'));
      setDsaStats(stats.value?.data ?? null);
      setInterviewSessions(sessions.value?.data ?? []);
      setLatestResume(scans.value?.data?.[0] ?? null);
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const getWeakTopics = () => {
    if (!dsaStats || !dsaStats.byTopic) return [];
    const topics = Object.entries(dsaStats.byTopic);
    return topics
      .map(([name, data]) => {
        const solveRate = data.total > 0 ? data.solved / data.total : 0;
        return { name, solveRate, ...data };
      })
      .filter(t => t.total > 0 && t.solveRate < 0.7)
      .sort((a, b) => a.solveRate - b.solveRate || b.total - a.total)
      .slice(0, 3);
  };

  const weakTopics = getWeakTopics();

  const tools = [
    {
      title: 'DSA Practice',
      body: 'Track coding problems by topic, difficulty, and status.',
      icon: ListTodo,
      action: () => navigate('/dsa'),
    },
    {
      title: 'Question Bank',
      body: 'Browse interview questions by company.',
      icon: LibraryBig,
      action: () => navigate('/questions'),
    },
    {
      title: 'AI Mock Interview',
      body: 'Generate interview questions and get answer feedback.',
      icon: Bot,
      action: () => navigate('/interview'),
    },
  ];

  const getDsaDonutSegments = () => {
    if (!dsaStats) return [];
    const { solved = 0, attempted = 0, todo = 0 } = dsaStats;
    const total = solved + attempted + todo;
    if (total === 0) return [];

    const segments = [
      { label: 'Solved', value: solved, color: '#10b981' },
      { label: 'Attempted', value: attempted, color: '#f59e0b' },
      { label: 'Todo', value: todo, color: '#64748b' }
    ];

    const radius = 35;
    const circumference = 2 * Math.PI * radius;
    let accumulatedOffset = 0;

    return segments.map(seg => {
      const percentage = seg.value / total;
      const strokeLength = percentage * circumference;
      const strokeOffset = accumulatedOffset;
      accumulatedOffset -= strokeLength;

      return {
        ...seg,
        strokeLength,
        strokeOffset,
        circumference,
        percentage: Math.round(percentage * 100)
      };
    });
  };

  const donutSegments = getDsaDonutSegments();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm font-medium text-slate-500">
        Loading your dashboard...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {partial && <p role="alert" className="text-amber-800">Some activity could not be loaded. <button className="underline" onClick={() => window.location.reload()}>Retry</button></p>}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card className="welcome">
          <CardHeader>
            <CardDescription>Welcome back</CardDescription>
            <CardTitle className="text-2xl">Hi, {user?.name || 'student'}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <p className="max-w-2xl text-sm leading-6 text-slate-600">
              Turn your practice history, interview scores and resume feedback into a personalized weekly study plan.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => navigate('/study')}>Plan my week</Button>
              <Button type="button" variant="outline" onClick={() => navigate('/interview')}>
                <Bot className="h-4 w-4" />
                Start Mock Interview
              </Button>
              <Button type="button" variant="outline" onClick={() => navigate('/resume')}>
                <FileText className="h-4 w-4" />
                Scan Resume
              </Button>
              <Button type="button" variant="outline" onClick={() => navigate('/dsa')}>
                <BookOpenCheck className="h-4 w-4" />
                Open DSA Tracker
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Profile Snapshot</CardTitle>
            <CardDescription>Your current placement details.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex items-center gap-3">
              <Building2 className="h-4 w-4 text-slate-500" />
              <span className="text-slate-600">{user?.college || 'College not added'}</span>
            </div>
            <div className="flex items-center gap-3">
              <GraduationCap className="h-4 w-4 text-slate-500" />
              <span className="text-slate-600">{user?.branch || 'Branch'} / {user?.graduationYear || 'Year'}</span>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {companies.length ? companies.map((company) => (
                <Badge key={company} variant="secondary">{company}</Badge>
              )) : <Badge variant="secondary">No target companies yet</Badge>}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-indigo-500" />
                <span className="text-slate-700 font-medium">Latest Resume Score:</span>
              </div>
              {latestResume ? (
                <Badge variant={latestResume.atsScore >= 80 ? 'success' : latestResume.atsScore >= 60 ? 'warning' : 'danger'}>
                  {latestResume.atsScore}% match
                </Badge>
              ) : (
                <button type="button" onClick={() => navigate('/resume')} className="text-xs text-indigo-600 hover:underline font-medium">
                  Scan Now
                </button>
              )}
            </div>

            <Button type="button" variant="outline" size="sm" onClick={() => navigate('/profile')} className="w-full mt-2">
              <UserRound className="h-4 w-4" />
              Edit Profile
            </Button>
          </CardContent>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="flex min-w-0 flex-col">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Target className="h-4.5 w-4.5 text-emerald-500" />
              DSA Tracker Status
            </CardTitle>
            <CardDescription>Problems grouped by status.</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-center">
            {dsaStats && dsaStats.total > 0 ? (
              <div className="flex flex-wrap items-center justify-around gap-2 py-2">
                <div className="relative h-24 w-24">
                  <svg className="h-full w-full" viewBox="0 0 100 100">
                    <circle
                      className="text-slate-100"
                      strokeWidth="10"
                      stroke="currentColor"
                      fill="transparent"
                      r="35"
                      cx="50"
                      cy="50"
                    />
                    {donutSegments.map((seg, idx) => (
                      <circle
                        key={idx}
                        strokeWidth="10"
                        strokeDasharray={`${seg.strokeLength} ${seg.circumference - seg.strokeLength}`}
                        strokeDashoffset={`${seg.strokeOffset}`}
                        strokeLinecap="butt"
                        stroke={seg.color}
                        fill="transparent"
                        r="35"
                        cx="50"
                        cy="50"
                        style={{
                          transform: 'rotate(-90deg)',
                          transformOrigin: '50% 50%',
                        }}
                      />
                    ))}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-lg font-bold text-slate-800">{dsaStats.solved}</span>
                    <span className="text-[9px] text-slate-500 uppercase font-semibold">Solved</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {donutSegments.map((seg, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs">
                      <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: seg.color }} />
                      <span className="text-slate-600 font-medium">{seg.label}:</span>
                      <span className="text-slate-800 font-bold">{seg.value} ({seg.percentage}%)</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex h-36 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-center p-4">
                <ListTodo className="h-8 w-8 text-slate-400 mb-2" />
                <p className="text-sm font-medium text-slate-900">No practice problems logged</p>
                <p className="text-xs text-slate-500 mt-1 max-w-xs">Log problems in your DSA Tracker to visualize completion rates.</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="flex min-w-0 flex-col">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4.5 w-4.5 text-indigo-500" />
              Mock Interview Score Trend
            </CardTitle>
            <CardDescription>Score progression across recent sessions.</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-center">
            <InterviewChart sessions={interviewSessions} />
          </CardContent>
        </Card>

        <Card className="flex min-w-0 flex-col">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-4.5 w-4.5 text-amber-500" />
              Topics to revisit
            </CardTitle>
            <CardDescription>Up to three topics with fewer than 70% of problems solved.</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-between">
            {weakTopics.length > 0 ? (
              <div className="space-y-3 py-1">
                {weakTopics.map(topic => (
                  <div key={topic.name} className="flex items-center justify-between p-2 rounded-lg bg-amber-50/50 border border-amber-100 text-xs">
                    <div>
                      <p className="font-semibold text-slate-800">{topic.name} Topic</p>
                      <p className="text-slate-500 mt-0.5">{topic.solved} of {topic.total} problems solved</p>
                    </div>
                    <Badge variant="warning">{Math.round(topic.solveRate * 100)}% solved</Badge>
                  </div>
                ))}
                <p className="text-[11px] text-slate-500 leading-normal">
                  These topics have a solve rate below 70%.
                </p>
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-center p-4">
                <CheckCircle2 className="h-8 w-8 text-emerald-500 mb-2" />
                <p className="text-sm font-medium text-slate-900">{dsaStats?.total ? 'All topics at or above 70%' : 'No topics to review yet'}</p>
                <p className="text-xs text-slate-500 mt-1 max-w-xs">{dsaStats?.total ? 'You’ve solved at least 70% of each topic.' : 'Add a problem to the DSA tracker to get started.'}</p>
              </div>
            )}
            <Button type="button" variant="outline" size="sm" className="w-full mt-2" onClick={() => navigate('/dsa')}>
              Practice Problems
            </Button>
          </CardContent>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {tools.map(({ title, body, icon: Icon, action }) => (
          <button key={title} type="button" onClick={action} className="text-left">
            <Card className="h-full transition-colors hover:border-slate-300 hover:bg-slate-50">
              <CardHeader>
                <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-md bg-slate-100 text-slate-700">
                  <Icon className="h-4 w-4" />
                </div>
                <CardTitle className="text-base">{title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-6 text-slate-600">{body}</p>
              </CardContent>
            </Card>
          </button>
        ))}
      </section>
    </div>
  );
}
