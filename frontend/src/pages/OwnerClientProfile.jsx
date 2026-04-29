import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Phone, Mail, Scissors, Calendar, CheckCircle2, Star } from 'lucide-react';
import { api } from '../lib/api';
import Layout from '../components/Layout';
import Loading from '../components/ui/Loading';
import EmptyState from '../components/ui/EmptyState';
import StatusBadge from '../components/ui/StatusBadge';

function formatDateTime(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) +
    ' · ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export default function OwnerClientProfile() {
  const { id } = useParams();
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get(`/clients/${id}`)
      .then(res => setClient(res.data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Layout><Loading message="Loading client profile..." /></Layout>;

  if (error) {
    return (
      <Layout>
        <div className="max-w-3xl mx-auto px-4 py-8">
          <Link to="/owner" className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6">
            <ArrowLeft className="w-4 h-4" /> Back to dashboard
          </Link>
          <div className="card card-body text-center">
            <p className="text-red-600 mb-3">{error}</p>
            <button onClick={() => window.location.reload()} className="btn-secondary">Retry</button>
          </div>
        </div>
      </Layout>
    );
  }

  const appointments = client?.appointments || [];
  const completed = appointments.filter(a => a.status === 'completed');
  const upcoming = appointments.filter(a => ['scheduled', 'confirmed'].includes(a.status) && new Date(a.startTime) >= new Date());
  const depositsPaid = appointments.filter(a => a.depositPaid).length;

  const serviceCounts = appointments.reduce((acc, a) => {
    acc[a.service] = (acc[a.service] || 0) + 1;
    return acc;
  }, {});
  const topService = Object.entries(serviceCounts).sort((a, b) => b[1] - a[1])[0]?.[0];

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

        {/* Back nav */}
        <Link
          to="/owner"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors duration-150"
        >
          <ArrowLeft className="w-4 h-4" /> Back to dashboard
        </Link>

        {/* Client header */}
        <div className="card card-body">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-primary-100 flex items-center justify-center text-2xl font-bold text-primary-700">
              {client.name.charAt(0)}
            </div>
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900">{client.name}</h1>
              <p className="text-sm text-gray-500 mt-0.5">Client since {formatDate(client.createdAt)}</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
              <a
                href={`tel:${client.phone}`}
                className="btn-secondary flex items-center gap-2 text-sm"
              >
                <Phone className="w-4 h-4" /> {client.phone || 'No phone'}
              </a>
              <a
                href={`mailto:${client.email}`}
                className="btn-secondary flex items-center gap-2 text-sm"
              >
                <Mail className="w-4 h-4" /> Email
              </a>
            </div>
          </div>

          {/* Contact details */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-gray-100">
            <div>
              <p className="text-xs text-gray-400 mb-1">Email</p>
              <p className="text-sm text-gray-900 font-medium">{client.email}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Phone</p>
              <p className="text-sm text-gray-900 font-medium">{client.phone || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Preferences</p>
              <p className="text-sm text-gray-900">{client.servicePreferences || '—'}</p>
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="card card-body text-center">
            <p className="text-2xl font-bold text-gray-900">{appointments.length}</p>
            <p className="text-xs text-gray-500 mt-1">Total visits</p>
          </div>
          <div className="card card-body text-center">
            <p className="text-2xl font-bold text-emerald-600">{completed.length}</p>
            <p className="text-xs text-gray-500 mt-1">Completed</p>
          </div>
          <div className="card card-body text-center">
            <p className="text-2xl font-bold text-primary-600">{upcoming.length}</p>
            <p className="text-xs text-gray-500 mt-1">Upcoming</p>
          </div>
          <div className="card card-body text-center">
            <p className="text-2xl font-bold text-amber-600">{depositsPaid}</p>
            <p className="text-xs text-gray-500 mt-1">Deposits paid</p>
          </div>
        </div>

        {/* Favourite service */}
        {topService && (
          <div className="flex items-center gap-3 px-5 py-4 bg-amber-50 border border-amber-200 rounded-xl">
            <Star className="w-4 h-4 text-amber-500 flex-shrink-0" />
            <p className="text-sm text-amber-800">
              Favourite service: <strong>{topService}</strong>
              {serviceCounts[topService] > 1 ? ` · booked ${serviceCounts[topService]} times` : ''}
            </p>
          </div>
        )}

        {/* Appointment history */}
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary-600" /> Appointment history
            </h2>
            <span className="text-xs text-gray-400">{appointments.length} total</span>
          </div>

          {appointments.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Calendar}
                title="No appointments yet"
                description="This client hasn't booked any appointments yet."
              />
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {appointments.map(appt => {
                const isPast = new Date(appt.startTime) < new Date();
                return (
                  <div key={appt.id} className="px-6 py-4 flex items-center gap-4">
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isPast ? 'bg-gray-300' : 'bg-primary-500'}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium text-gray-900">{appt.service}</p>
                        <StatusBadge status={appt.status} />
                        {appt.depositPaid && (
                          <span className="flex items-center gap-1 text-xs text-emerald-600">
                            <CheckCircle2 className="w-3 h-3" /> Paid
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-0.5">
                        <p className="text-xs text-gray-500">{formatDateTime(appt.startTime)}</p>
                        <span className="text-gray-300">·</span>
                        <p className="text-xs text-gray-500 flex items-center gap-1">
                          <Scissors className="w-3 h-3" /> {appt.barberName}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
