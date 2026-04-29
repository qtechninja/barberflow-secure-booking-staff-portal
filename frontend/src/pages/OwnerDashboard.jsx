import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar, Users, DollarSign, Scissors, UserX, ArrowRightLeft,
  CheckCircle2, AlertTriangle, Search, ChevronRight, RefreshCw,
} from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../context/ToastContext';
import Layout from '../components/Layout';
import Loading, { Spinner } from '../components/ui/Loading';
import EmptyState from '../components/ui/EmptyState';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';

function StatCard({ icon: Icon, label, value, color = 'primary' }) {
  const colors = {
    primary: 'bg-primary-50 text-primary-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    purple: 'bg-purple-50 text-purple-600',
  };
  return (
    <div className="card card-body flex items-center gap-4">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${colors[color]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-xs text-gray-500 mb-0.5">{label}</p>
        <p className="text-2xl font-bold text-gray-900">{value ?? '—'}</p>
      </div>
    </div>
  );
}

function formatDateTime(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' · ' +
    d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}

export default function OwnerDashboard() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('appointments');
  const [stats, setStats] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [clients, setClients] = useState([]);
  const [barbers, setBarbers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [deactivateModal, setDeactivateModal] = useState(null);
  const [reassignModal, setReassignModal] = useState(null);
  const [targetBarberId, setTargetBarberId] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadAll();
  }, []);

  function loadAll() {
    setLoading(true);
    Promise.all([
      api.get('/barbers/stats'),
      api.get('/appointments'),
      api.get('/clients'),
      api.get('/barbers/all'),
    ]).then(([statsRes, apptRes, clientRes, barberRes]) => {
      setStats(statsRes.data);
      setAppointments(apptRes.data);
      setClients(clientRes.data);
      setBarbers(barberRes.data);
    }).catch(err => {
      showToast(err.message || 'Failed to load dashboard', 'error');
    }).finally(() => setLoading(false));
  }

  async function handleDeactivate() {
    if (!deactivateModal) return;
    setActionLoading(true);
    try {
      await api.post(`/barbers/${deactivateModal.id}/deactivate`);
      showToast(`${deactivateModal.name} has been deactivated. Their session is now invalid.`);
      setDeactivateModal(null);
      loadAll();
    } catch (err) {
      showToast(err.message || 'Failed to deactivate', 'error');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleReactivate(barber) {
    try {
      await api.post(`/barbers/${barber.id}/reactivate`);
      showToast(`${barber.name} has been reactivated`);
      loadAll();
    } catch (err) {
      showToast(err.message || 'Failed to reactivate', 'error');
    }
  }

  async function handleReassign() {
    if (!reassignModal || !targetBarberId) return;
    setActionLoading(true);
    try {
      const res = await api.post(`/barbers/${reassignModal.id}/reassign`, { targetBarberId: Number(targetBarberId) });
      showToast(res.data.message);
      setReassignModal(null);
      setTargetBarberId('');
      loadAll();
    } catch (err) {
      showToast(err.message || 'Failed to reassign', 'error');
    } finally {
      setActionLoading(false);
    }
  }

  const filteredAppts = appointments.filter(a =>
    !search ||
    a.clientName?.toLowerCase().includes(search.toLowerCase()) ||
    a.barberName?.toLowerCase().includes(search.toLowerCase()) ||
    a.service?.toLowerCase().includes(search.toLowerCase())
  );

  const filteredClients = clients.filter(c =>
    !search ||
    c.name?.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase())
  );

  const todayAppts = appointments.filter(a =>
    new Date(a.startTime).toDateString() === new Date().toDateString()
  );

  const tabs = [
    { id: 'appointments', label: 'Appointments', count: appointments.length },
    { id: 'clients', label: 'Clients', count: clients.length },
    { id: 'barbers', label: 'Barbers', count: barbers.length },
  ];

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Owner Dashboard</h1>
            <p className="text-sm text-gray-500 mt-0.5">Full access — all barbers, complete client profiles</p>
          </div>
          <button onClick={loadAll} disabled={loading} className="btn-secondary flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>

        {/* Stats */}
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1,2,3,4].map(i => <div key={i} className="card card-body animate-pulse h-20 bg-gray-100" />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={Calendar} label="Today's appointments" value={todayAppts.length} color="primary" />
            <StatCard icon={DollarSign} label="Total revenue (deposits)" value={`$${(stats?.totalRevenue || 0).toFixed(0)}`} color="emerald" />
            <StatCard icon={Scissors} label="Active barbers" value={stats?.activeBarbers} color="amber" />
            <StatCard icon={Users} label="Total clients" value={stats?.totalClients} color="purple" />
          </div>
        )}

        {/* Tabs */}
        <div className="card overflow-hidden">
          <div className="border-b border-gray-100 px-6">
            <div className="flex gap-6">
              {tabs.map(t => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`py-4 text-sm font-medium border-b-2 transition-colors duration-150 flex items-center gap-1.5 ${
                    tab === t.id
                      ? 'border-primary-600 text-primary-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {t.label}
                  <span className={`text-xs px-1.5 py-0.5 rounded-full ${tab === t.id ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-500'}`}>
                    {t.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Search */}
          {(tab === 'appointments' || tab === 'clients') && (
            <div className="px-6 py-4 border-b border-gray-50">
              <div className="relative max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder={tab === 'appointments' ? 'Search client, barber, service...' : 'Search clients...'}
                  className="input-field pl-9 text-sm"
                />
              </div>
            </div>
          )}

          {/* Appointments Tab */}
          {tab === 'appointments' && (
            loading ? <div className="p-6"><Loading /></div> :
            filteredAppts.length === 0 ? (
              <div className="p-6">
                <EmptyState icon={Calendar} title="No appointments found" description="No appointments match your search." />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left">
                      <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Client</th>
                      <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Service</th>
                      <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Barber</th>
                      <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Date & Time</th>
                      <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Deposit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredAppts.map(appt => (
                      <tr key={appt.id} className="hover:bg-gray-50 transition-colors duration-150">
                        <td className="px-6 py-4">
                          <div>
                            <p className="font-medium text-gray-900">{appt.clientName}</p>
                            <p className="text-xs text-gray-400">{appt.clientEmail}</p>
                            <p className="text-xs text-gray-400">{appt.clientPhone}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-gray-700">{appt.service}</td>
                        <td className="px-6 py-4 text-gray-700">{appt.barberName}</td>
                        <td className="px-6 py-4 text-gray-500 text-xs">{formatDateTime(appt.startTime)}</td>
                        <td className="px-6 py-4"><StatusBadge status={appt.status} /></td>
                        <td className="px-6 py-4">
                          {appt.depositPaid
                            ? <span className="flex items-center gap-1 text-emerald-600 text-xs"><CheckCircle2 className="w-3.5 h-3.5" /> Paid</span>
                            : <span className="text-xs text-gray-400">Pending</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {/* Clients Tab */}
          {tab === 'clients' && (
            loading ? <div className="p-6"><Loading /></div> :
            filteredClients.length === 0 ? (
              <div className="p-6">
                <EmptyState icon={Users} title="No clients found" />
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {filteredClients.map(client => (
                  <Link
                    key={client.id}
                    to={`/owner/clients/${client.id}`}
                    className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors duration-150 group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center font-semibold text-primary-700 text-sm">
                        {client.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{client.name}</p>
                        <p className="text-xs text-gray-500">{client.email} · {client.phone}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      {client.servicePreferences && (
                        <span className="hidden sm:block text-gray-400 max-w-48 truncate">{client.servicePreferences}</span>
                      )}
                      <ChevronRight className="w-4 h-4 group-hover:text-primary-500 transition-colors" />
                    </div>
                  </Link>
                ))}
              </div>
            )
          )}

          {/* Barbers Tab */}
          {tab === 'barbers' && (
            loading ? <div className="p-6"><Loading /></div> :
            barbers.length === 0 ? (
              <div className="p-6"><EmptyState icon={Scissors} title="No barbers found" /></div>
            ) : (
              <div className="divide-y divide-gray-50">
                {barbers.map(barber => (
                  <div key={barber.id} className="flex items-center justify-between px-6 py-5">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center font-semibold text-sm ${barber.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                        {barber.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{barber.name}</p>
                        <p className="text-xs text-gray-500">{barber.email}</p>
                      </div>
                      <StatusBadge status={barber.isActive ? 'active' : 'inactive'} />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setReassignModal(barber)}
                        className="btn-secondary flex items-center gap-1.5 text-xs px-3 py-2"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Reassign</span>
                      </button>
                      {barber.isActive ? (
                        <button
                          onClick={() => setDeactivateModal(barber)}
                          className="btn-danger flex items-center gap-1.5 text-xs px-3 py-2"
                        >
                          <UserX className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Deactivate</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => handleReactivate(barber)}
                          className="btn-secondary flex items-center gap-1.5 text-xs px-3 py-2 text-emerald-600 border-emerald-200 hover:bg-emerald-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Reactivate</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>

      {/* Deactivate modal */}
      <Modal open={!!deactivateModal} onClose={() => setDeactivateModal(null)} title="Deactivate barber" size="sm">
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-4 bg-red-50 rounded-xl">
            <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-red-800">Immediate session invalidation</p>
              <p className="text-xs text-red-600 mt-0.5">
                {deactivateModal?.name}'s JWT token will be rejected instantly — the DB check happens on every request.
              </p>
            </div>
          </div>
          <p className="text-sm text-gray-600">
            Are you sure you want to deactivate <strong>{deactivateModal?.name}</strong>?
            They will be logged out immediately and cannot sign in until reactivated.
          </p>
          <div className="flex gap-3">
            <button onClick={() => setDeactivateModal(null)} className="btn-secondary flex-1">Cancel</button>
            <button onClick={handleDeactivate} disabled={actionLoading} className="btn-danger flex-1">
              {actionLoading ? <Spinner className="w-4 h-4" /> : 'Deactivate'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Reassign modal */}
      <Modal open={!!reassignModal} onClose={() => { setReassignModal(null); setTargetBarberId(''); }} title="Reassign appointments" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Transfer all upcoming appointments from <strong>{reassignModal?.name}</strong> to another barber in one action.
          </p>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Transfer appointments to</label>
            <select
              className="input-field"
              value={targetBarberId}
              onChange={e => setTargetBarberId(e.target.value)}
            >
              <option value="">Select a barber...</option>
              {barbers.filter(b => b.id !== reassignModal?.id && b.isActive).map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-3">
            <button onClick={() => { setReassignModal(null); setTargetBarberId(''); }} className="btn-secondary flex-1">Cancel</button>
            <button onClick={handleReassign} disabled={actionLoading || !targetBarberId} className="btn-primary flex-1">
              {actionLoading ? <Spinner className="w-4 h-4" /> : 'Reassign all'}
            </button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}
