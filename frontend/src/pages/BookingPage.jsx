import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Scissors, CheckCircle, CreditCard, Calendar, User, ChevronRight } from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../context/ToastContext';
import Layout from '../components/Layout';
import Loading, { Spinner } from '../components/ui/Loading';

const STEPS = ['Service', 'Barber & Time', 'Your Info', 'Deposit'];

function StepIndicator({ current }) {
  return (
    <div className="flex items-center justify-center gap-0 mb-8">
      {STEPS.map((label, i) => (
        <div key={label} className="flex items-center">
          <div className="flex flex-col items-center">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-all ${
              i < current ? 'bg-primary-600 text-white' :
              i === current ? 'bg-primary-600 text-white ring-4 ring-primary-100' :
              'bg-gray-100 text-gray-400'
            }`}>
              {i < current ? <CheckCircle className="w-4 h-4" /> : i + 1}
            </div>
            <span className={`text-xs mt-1 hidden sm:block ${i === current ? 'text-primary-600 font-medium' : 'text-gray-400'}`}>
              {label}
            </span>
          </div>
          {i < STEPS.length - 1 && (
            <div className={`h-0.5 w-8 sm:w-16 mx-1 transition-all ${i < current ? 'bg-primary-600' : 'bg-gray-200'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

export default function BookingPage() {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const [step, setStep] = useState(0);
  const [services, setServices] = useState([]);
  const [barbers, setBarbersState] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [selectedService, setSelectedService] = useState(null);
  const [selectedBarber, setSelectedBarber] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [formError, setFormError] = useState('');

  const [appointment, setAppointment] = useState(null);
  const [stripeResult, setStripeResult] = useState(null);
  const [success] = useState(searchParams.get('success') === '1');

  useEffect(() => {
    Promise.all([
      api.get('/services'),
      api.get('/barbers').catch(() => ({ data: [] })),
    ]).then(([svcRes, barberRes]) => {
      setServices(svcRes.data);
      setBarbersState(barberRes.data.filter(b => b.isActive));
    }).catch(() => {
      showToast('Failed to load booking data', 'error');
    }).finally(() => setLoadingData(false));
  }, []);

  const timeSlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00'];

  async function submitBooking() {
    setFormError('');
    if (!clientName.trim() || !clientEmail.trim()) {
      setFormError('Name and email are required');
      return;
    }
    if (!/\S+@\S+\.\S+/.test(clientEmail)) {
      setFormError('Please enter a valid email address');
      return;
    }
    setSubmitting(true);
    try {
      const startTime = `${selectedDate}T${selectedTime}:00`;
      const apptRes = await api.post('/appointments', {
        barberId: selectedBarber.id,
        service: selectedService.name,
        startTime,
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim(),
        clientPhone: clientPhone.trim(),
      });
      setAppointment(apptRes.data);
      setStep(3);
    } catch (err) {
      setFormError(err.message || 'Failed to create appointment');
    } finally {
      setSubmitting(false);
    }
  }

  async function payDeposit() {
    if (!appointment) return;
    setSubmitting(true);
    try {
      const res = await api.post('/stripe/create-checkout-session', {
        appointmentId: appointment.id,
        successUrl: `${window.location.origin}/book?success=1`,
        cancelUrl: `${window.location.origin}/book?cancelled=1`,
      });
      setStripeResult(res.data);
      if (res.data.url) {
        window.location.href = res.data.url;
      }
    } catch (err) {
      showToast(err.message || 'Failed to start payment', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <Layout>
        <div className="max-w-lg mx-auto px-4 py-16 text-center">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-emerald-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Booking confirmed!</h1>
          <p className="text-gray-500 mb-6">Your deposit has been received. See you soon!</p>
          <Link to="/book" className="btn-primary">Book another appointment</Link>
        </div>
      </Layout>
    );
  }

  if (loadingData) {
    return <Layout><Loading message="Loading available services..." /></Layout>;
  }

  const minDate = new Date().toISOString().split('T')[0];

  return (
    <Layout>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Book an Appointment</h1>
          <p className="text-gray-500 text-sm mt-1">Secure your spot with a small deposit</p>
        </div>

        <StepIndicator current={step} />

        {/* Step 0: Select Service */}
        {step === 0 && (
          <div className="card card-body space-y-3">
            <h2 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Scissors className="w-4 h-4 text-primary-600" /> Choose a service
            </h2>
            {services.map(svc => (
              <button
                key={svc.id}
                onClick={() => { setSelectedService(svc); setStep(1); }}
                className="w-full flex items-center justify-between p-4 rounded-xl border border-gray-200 hover:border-primary-400 hover:bg-primary-50 transition-all duration-150 group"
              >
                <div className="text-left">
                  <p className="text-sm font-semibold text-gray-900 group-hover:text-primary-700">{svc.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{svc.durationMinutes} min</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-primary-600">${svc.depositAmount} deposit</span>
                  <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-primary-500" />
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Step 1: Barber + Date/Time */}
        {step === 1 && (
          <div className="card card-body space-y-6">
            <div className="flex items-center gap-3 p-3 bg-primary-50 rounded-xl">
              <Scissors className="w-4 h-4 text-primary-600" />
              <span className="text-sm font-medium text-primary-700">{selectedService?.name}</span>
              <button onClick={() => setStep(0)} className="ml-auto text-xs text-primary-500 hover:text-primary-700">Change</button>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <User className="w-4 h-4 text-primary-600" /> Choose your barber
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {barbers.map(barber => (
                  <button
                    key={barber.id}
                    onClick={() => setSelectedBarber(barber)}
                    className={`flex items-center gap-3 p-3 rounded-xl border transition-all duration-150 ${
                      selectedBarber?.id === barber.id
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-full bg-gray-200 flex items-center justify-center font-semibold text-gray-600 text-sm">
                      {barber.name.charAt(0)}
                    </div>
                    <span className="text-sm font-medium text-gray-900">{barber.name}</span>
                    {selectedBarber?.id === barber.id && <CheckCircle className="w-4 h-4 text-primary-600 ml-auto" />}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary-600" /> Pick a date
              </h3>
              <input
                type="date"
                className="input-field"
                min={minDate}
                value={selectedDate}
                onChange={e => setSelectedDate(e.target.value)}
              />
            </div>

            {selectedDate && (
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Pick a time</h3>
                <div className="grid grid-cols-4 gap-2">
                  {timeSlots.map(t => (
                    <button
                      key={t}
                      onClick={() => setSelectedTime(t)}
                      className={`py-2 px-1 text-xs font-medium rounded-lg border transition-all duration-150 ${
                        selectedTime === t
                          ? 'bg-primary-600 text-white border-primary-600'
                          : 'border-gray-200 text-gray-700 hover:border-primary-300 hover:bg-primary-50'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={() => setStep(2)}
              disabled={!selectedBarber || !selectedDate || !selectedTime}
              className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Continue
            </button>
          </div>
        )}

        {/* Step 2: Client Info */}
        {step === 2 && (
          <div className="card card-body space-y-4">
            <div className="flex items-center gap-3 p-3 bg-primary-50 rounded-xl text-xs">
              <span className="text-primary-700 font-medium">{selectedService?.name}</span>
              <span className="text-gray-400">·</span>
              <span className="text-gray-600">{selectedBarber?.name}</span>
              <span className="text-gray-400">·</span>
              <span className="text-gray-600">{selectedDate} at {selectedTime}</span>
              <button onClick={() => setStep(1)} className="ml-auto text-primary-500 hover:text-primary-700">Change</button>
            </div>

            <h2 className="text-base font-semibold text-gray-900">Your information</h2>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Full name *</label>
              <input
                type="text"
                className="input-field"
                placeholder="John Smith"
                value={clientName}
                onChange={e => setClientName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Email *</label>
              <input
                type="email"
                className="input-field"
                placeholder="john@example.com"
                value={clientEmail}
                onChange={e => setClientEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Phone (optional)</label>
              <input
                type="tel"
                className="input-field"
                placeholder="(310) 555-0100"
                value={clientPhone}
                onChange={e => setClientPhone(e.target.value)}
              />
            </div>

            {formError && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">
                {formError}
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button onClick={() => setStep(1)} className="btn-secondary flex-1">Back</button>
              <button
                onClick={submitBooking}
                disabled={submitting}
                className="btn-primary flex-1"
              >
                {submitting ? <><Spinner className="w-4 h-4 mr-2" />Booking...</> : 'Continue to deposit'}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Deposit */}
        {step === 3 && appointment && (
          <div className="card card-body text-center space-y-6">
            <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="w-7 h-7 text-emerald-600" />
            </div>

            <div>
              <h2 className="text-xl font-bold text-gray-900">Appointment created!</h2>
              <p className="text-sm text-gray-500 mt-1">Secure your booking with a ${selectedService?.depositAmount} deposit</p>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 text-sm text-left space-y-2">
              <div className="flex justify-between"><span className="text-gray-500">Service</span><span className="font-medium">{selectedService?.name}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Barber</span><span className="font-medium">{selectedBarber?.name}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Date & time</span><span className="font-medium">{selectedDate} at {selectedTime}</span></div>
              <div className="flex justify-between border-t border-gray-200 pt-2"><span className="text-gray-700 font-medium">Deposit due</span><span className="font-bold text-primary-600">${selectedService?.depositAmount}</span></div>
            </div>

            {stripeResult?.demo ? (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
                <p className="font-semibold mb-1">Demo mode — Stripe not configured</p>
                <p className="text-xs text-amber-600">{stripeResult.message}</p>
                <p className="text-xs text-amber-600 mt-1">Add STRIPE_SECRET_KEY to backend/.env to enable real payments.</p>
              </div>
            ) : null}

            <div className="flex flex-col gap-3">
              <button
                onClick={payDeposit}
                disabled={submitting}
                className="btn-primary w-full"
              >
                {submitting
                  ? <><Spinner className="w-4 h-4 mr-2" />Redirecting...</>
                  : <><CreditCard className="w-4 h-4 mr-2" />Pay ${selectedService?.depositAmount} deposit</>}
              </button>
              <Link to="/" className="text-sm text-gray-500 hover:text-gray-700">I'll pay later</Link>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
