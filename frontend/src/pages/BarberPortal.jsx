import { useState, useEffect } from 'react';
import { Calendar, Clock, Scissors, Shield, AlertCircle, CheckCircle2 } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import Loading from '../components/ui/Loading';
import EmptyState from '../components/ui/EmptyState';
import StatusBadge from '../components/ui/StatusBadge';

function formatTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

export default function BarberPortal() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get('/appointments')
      .then(res => setAppointments(res.data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  });

  const upcoming = appointments.filter(a =>
    ['scheduled', 'confirmed'].includes(a.status) && new Date(a.startTime) >= new Date()
  );
  const past = appointments.filter(a => new Date(a.startTime) < new Date());

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Good morning, {user?.name?.split(' ')[0]}</h1>
            <p className="text-sm text-gray-500 mt-0.5 flex items-center gap-1.5">
              <Calendar className="w-4 h-4" /> {today}
            </p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2.5 bg-emerald-50 border border-emerald-200 rounded-xl">
            <Shield className="w-4 h-4 text-emerald-600" />
            <span className="text-xs font-medium text-emerald-700">Restricted view — contact info protected</span>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="card card-body">
            <p className="text-xs text-gray-500 mb-1">Today's appointments</p>
            <p className="text-2xl font-bold text-gray-900">{loading ? '—' : appointments.length}</p>
          </div>
          <div className="card card-body">
            <p className="text-xs text-gray-500 mb-1">Upcoming</p>
            <p className="text-2xl font-bold text-primary-600">{loading ? '—' : upcoming.length}</p>
          </div>
          <div className="card card-body col-span-2 sm:col-span-1">
            <p className="text-xs text-gray-500 mb-1">Completed today</p>
            <p className="text-2xl font-bold text-emerald-600">{loading ? '—' : past.length}</p>
          </div>
        </div>

        {/* Privacy notice */}
        <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-xl p-4">
          <AlertCircle className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-blue-800">Privacy-first view</p>
            <p className="text-xs text-blue-600 mt-0.5">
              Client contact information (email, phone) is restricted at the API level.
              You see first name and service only — by design.
            </p>
          </div>
        </div>

        {/* Appointment list */}
        <div className="card">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary-600" />
              Today's Schedule
            </h2>
          </div>

          {loading ? (
            <div className="p-6"><Loading message="Loading your schedule..." /></div>
          ) : error ? (
            <div className="p-6 text-center">
              <p className="text-sm text-red-600">{error}</p>
              <button
                onClick={() => { setLoading(true); setError(null); api.get('/appointments').then(r => setAppointments(r.data)).catch(e => setError(e.message)).finally(() => setLoading(false)); }}
                className="btn-secondary text-xs mt-3"
              >
                Retry
              </button>
            </div>
          ) : appointments.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Calendar}
                title="No appointments today"
                description="You have no scheduled appointments for today. Enjoy the downtime!"
              />
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {appointments.map(appt => {
                const isPast = new Date(appt.startTime) < new Date();
                return (
                  <div
                    key={appt.id}
                    className={`px-6 py-4 flex items-center gap-4 transition-colors duration-150 ${isPast ? 'bg-gray-50/50' : 'hover:bg-gray-50'}`}
                  >
                    {/* Time column */}
                    <div className="w-20 flex-shrink-0 text-center">
                      <div className={`text-sm font-bold ${isPast ? 'text-gray-400' : 'text-primary-600'}`}>
                        {formatTime(appt.startTime)}
                      </div>
                    </div>

                    {/* Divider dot */}
                    <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${isPast ? 'bg-gray-300' : appt.status === 'confirmed' ? 'bg-emerald-500' : 'bg-amber-400'}`} />

                    {/* Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-gray-900">{appt.client?.firstName}</p>
                        <StatusBadge status={appt.status} />
                        {appt.depositPaid ? (
                          <span className="flex items-center gap-1 text-xs text-emerald-600">
                            <CheckCircle2 className="w-3 h-3" /> Deposit paid
                          </span>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Scissors className="w-3.5 h-3.5 text-gray-400" />
                        <p className="text-sm text-gray-500">{appt.service}</p>
                      </div>
                    </div>

                    {/* Duration indicator */}
                    <div className="hidden sm:flex items-center gap-1 text-xs text-gray-400">
                      <Clock className="w-3.5 h-3.5" />
                      <span>30–45 min</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Security demo section */}
        <div className="card card-body bg-gray-900 border-gray-800">
          <h3 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
            <Shield className="w-4 h-4 text-primary-400" />
            RBAC Security Demo
          </h3>
          <p className="text-xs text-gray-400 mb-3">
            Your barber token is structurally denied access to client contact data. Try these in your browser console:
          </p>
          <div className="space-y-2">
            {[
              { label: '→ 403 Forbidden', code: 'fetch("/api/clients", { headers: { Authorization: "Bearer " + localStorage.getItem("barberflow_token") } })' },
              { label: '→ 403 Forbidden', code: 'fetch("/api/appointments?full=true", { headers: { Authorization: "Bearer " + localStorage.getItem("barberflow_token") } })' },
            ].map((item, i) => (
              <div key={i} className="bg-black/30 rounded-lg p-3">
                <p className="text-xs text-red-400 font-mono mb-1">{item.label}</p>
                <code className="text-xs text-gray-300 font-mono break-all">{item.code}</code>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
