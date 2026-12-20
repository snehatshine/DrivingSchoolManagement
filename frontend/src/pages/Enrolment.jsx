import { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  User,
  Car,
  Shield,
  Home,
  UserCheck,
  CheckCircle2,
  Receipt,
  KeyRound,
  Copy,
} from 'lucide-react';
import { COURSES, GST_RATE } from '../utils/constants';
import { formatCurrency } from '../utils/helpers';
import { learnerApi, paymentApi } from '../services/api';
import { useToast } from '../hooks/useToast';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Card from '../components/ui/Card';
import Modal from '../components/ui/Modal';

export default function Enrolment() {
  const { addToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      preferred_vehicle_type: 'car',
      course_id: '2',
      has_learners_licence: false,
      wants_home_pickup: false,
      wants_woman_instructor: false,
      payment_mode: 'upi',
      is_half_payment: true,
    },
  });

  const hasLicence = watch('has_learners_licence');
  const vehicleType = watch('preferred_vehicle_type');
  const courseId = watch('course_id');
  const isHalfPayment = watch('is_half_payment');

  const filteredCourses = COURSES.filter(
    (c) =>
      (vehicleType === 'two_wheeler' && c.id === 1) ||
      (vehicleType === 'car' && c.id !== 1)
  );

  // Keep course selection aligned when vehicle type switches
  useEffect(() => {
    const valid = filteredCourses.some((c) => String(c.id) === String(courseId));
    if (!valid) {
      setValue('course_id', filteredCourses[0] ? String(filteredCourses[0].id) : '');
    }
  }, [vehicleType, courseId, filteredCourses, setValue]);

  const selectedCourse = COURSES.find((c) => String(c.id) === String(courseId)) || null;
  const gstAmount = selectedCourse ? Math.round(selectedCourse.price * GST_RATE) : 0;
  const govtFee = selectedCourse?.govtFee || 0;
  const totalAmount = selectedCourse ? selectedCourse.price + gstAmount + govtFee : 0;
  const payableNow = isHalfPayment ? Math.round(totalAmount / 2) : totalAmount;

  const minAge = vehicleType === 'two_wheeler' ? 16 : 18;

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const learner = await learnerApi.create({
        full_name: data.full_name.trim(),
        phone: data.phone.trim(),
        email: data.email?.trim() || null,
        age: parseInt(data.age, 10),
        address: data.address.trim(),
        preferred_vehicle_type: data.preferred_vehicle_type,
        has_learners_licence: !!data.has_learners_licence,
        learners_licence_number: data.has_learners_licence ? data.learners_licence_number || null : null,
        learners_licence_issue_date: data.has_learners_licence ? data.learners_licence_issue_date || null : null,
        learners_licence_expiry_date: data.has_learners_licence ? data.learners_licence_expiry_date || null : null,
        wants_home_pickup: !!data.wants_home_pickup,
        wants_woman_instructor: !!data.wants_woman_instructor,
        id_proof_path: data.id_proof_path?.[0]?.name || null,
        address_proof_path: data.address_proof_path?.[0]?.name || null,
        photo_path: data.photo_path?.[0]?.name || null,
        enrolled_course_id: data.course_id ? parseInt(data.course_id, 10) : null,
        status: data.course_id ? 'enrolled' : 'enquiry',
        enrolment_date: data.course_id ? new Date().toISOString().split('T')[0] : null,
        login_password: data.login_password?.trim() || null,
        parent_email: data.parent_email?.trim() || null,
        parent_password: data.parent_password?.trim() || null,
      });

      if (data.course_id && selectedCourse) {
        await paymentApi.create({
          learner_id: learner.id,
          course_id: selectedCourse.id,
          amount_school_fee: selectedCourse.price,
          amount_govt_fee: selectedCourse.govtFee || 0,
          payment_mode: data.payment_mode || 'upi',
          is_half_payment: !!data.is_half_payment,
        });
      }

      addToast(`${learner.full_name} enrolled successfully!`, 'success');
      queryClient.invalidateQueries({ queryKey: ['adminDashboard'] });
      queryClient.invalidateQueries({ queryKey: ['officeToday'] });
      reset();

      if (learner.credentials?.learner || learner.credentials?.parent) {
        setCreatedCredentials({
          learnerName: learner.full_name,
          ...learner.credentials,
        });
      } else {
        navigate('/learners');
      }
    } catch (err) {
      addToast(err.message || 'Failed to enrol learner', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Link
          to="/"
          className="p-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 transition-colors"
          aria-label="Back to home"
        >
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Learner Enrolment</h1>
          <p className="text-slate-500 text-sm sm:text-base">
            Capture enquiries, collect documents, and enrol learners in minutes
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Personal Details */}
        <Card variant="solid" className="p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-5 flex items-center gap-2">
            <User className="w-5 h-5 text-primary-600" /> Personal Details
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Full Name *"
              {...register('full_name', { required: 'Full name is required' })}
              error={errors.full_name?.message}
              placeholder="Aarav Patil"
            />
            <Input
              label="Phone Number *"
              type="tel"
              {...register('phone', {
                required: 'Phone number is required',
                pattern: {
                  value: /^[6-9]\d{9}$/,
                  message: 'Enter a valid 10-digit Indian mobile number',
                },
              })}
              error={errors.phone?.message}
              placeholder="9876543210"
            />
            <Input
              label="Email"
              type="email"
              {...register('email', {
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: 'Enter a valid email address',
                },
              })}
              error={errors.email?.message}
              placeholder="aarav@example.com"
            />
            <Input
              label={`Age * (min ${minAge} for ${vehicleType === 'two_wheeler' ? 'two-wheeler' : 'car'})`}
              type="number"
              {...register('age', {
                required: 'Age is required',
                min: {
                  value: minAge,
                  message: `Must be at least ${minAge} years old for this vehicle`,
                },
                max: { value: 75, message: 'Must be 75 years or younger' },
              })}
              error={errors.age?.message}
              placeholder={String(minAge)}
            />
            <Input
              label="Address *"
              {...register('address', { required: 'Address is required' })}
              error={errors.address?.message}
              placeholder="12 FC Road, Shivajinagar, Pune"
              wrapperClassName="md:col-span-2"
            />
          </div>
        </Card>

        {/* Vehicle & Preferences */}
        <Card variant="solid" className="p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-5 flex items-center gap-2">
            <Car className="w-5 h-5 text-primary-600" /> Vehicle & Preferences
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              label="Preferred Vehicle *"
              options={[
                { value: 'two_wheeler', label: 'Two-Wheeler (Scooter)' },
                { value: 'car', label: 'Car (Dual Control)' },
              ]}
              placeholder={null}
              {...register('preferred_vehicle_type', { required: true })}
              error={errors.preferred_vehicle_type?.message}
            />
            <Select
              label="Course Selection"
              options={filteredCourses.map((c) => ({
                value: String(c.id),
                label: `${c.name} — ${formatCurrency(c.price)} (${c.lessons} ${c.lessons === 1 ? 'lesson' : 'lessons'})`,
              }))}
              placeholder="Enquiry only (no course yet)"
              {...register('course_id')}
              error={errors.course_id?.message}
            />
          </div>

          <div className="mt-5 flex flex-wrap gap-6">
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                {...register('has_learners_licence')}
                className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm font-medium text-slate-700">
                Already has Learner&apos;s Licence
              </span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                {...register('wants_home_pickup')}
                className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="flex items-center gap-1.5 text-sm font-medium text-slate-700">
                <Home className="w-4 h-4 text-slate-500" /> Home Pick-up
              </span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                {...register('wants_woman_instructor')}
                className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="flex items-center gap-1.5 text-sm font-medium text-slate-700">
                <UserCheck className="w-4 h-4 text-slate-500" /> Woman Instructor
              </span>
            </label>
          </div>

          {hasLicence && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5 pt-5 border-t border-slate-100">
              <Input
                label="Licence Number"
                {...register('learners_licence_number')}
                placeholder="MH1220260001234"
              />
              <Input
                label="Issue Date"
                type="date"
                {...register('learners_licence_issue_date')}
              />
              <Input
                label="Expiry Date"
                type="date"
                {...register('learners_licence_expiry_date')}
              />
            </div>
          )}
        </Card>

        {/* Documents */}
        <Card variant="solid" className="p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-5 flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary-600" /> Documents (Upload Once)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input
              label="ID Proof"
              type="file"
              accept="image/*,application/pdf"
              {...register('id_proof_path')}
              helperText="Aadhaar, PAN, or Passport"
            />
            <Input
              label="Address Proof"
              type="file"
              accept="image/*,application/pdf"
              {...register('address_proof_path')}
              helperText="Utility bill or Rent agreement"
            />
            <Input
              label="Photo"
              type="file"
              accept="image/*"
              {...register('photo_path')}
              helperText="Passport size photo"
            />
          </div>
        </Card>

        {/* Live Course & GST Fee Summary */}
        {selectedCourse && (
          <Card variant="solid" className="p-6 bg-primary-50/70 border-primary-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <h3 className="text-lg font-semibold text-primary-900 flex items-center gap-2">
                <Receipt className="w-5 h-5 text-primary-600" /> Fee Summary — {selectedCourse.name}
              </h3>
              <span className="text-xs font-medium text-primary-700 bg-primary-100 px-2.5 py-1 rounded-full self-start sm:self-auto">
                {selectedCourse.lessons} × {selectedCourse.duration} min
                {selectedCourse.hasSimulator ? ` + ${selectedCourse.simulatorSessions} sim` : ''}
                {selectedCourse.hasTheory ? ' + theory' : ''}
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl p-4 border border-primary-100">
                <p className="text-xs font-medium text-slate-500">School Fee</p>
                <p className="text-xl font-bold text-slate-900 mt-1">
                  {formatCurrency(selectedCourse.price)}
                </p>
              </div>
              <div className="bg-white rounded-xl p-4 border border-primary-100">
                <p className="text-xs font-medium text-slate-500">GST (18%)</p>
                <p className="text-xl font-bold text-slate-900 mt-1">
                  {formatCurrency(gstAmount)}
                </p>
              </div>
              <div className="bg-white rounded-xl p-4 border border-primary-100">
                <p className="text-xs font-medium text-slate-500">Govt / RTO Fee</p>
                <p className="text-xl font-bold text-slate-900 mt-1">
                  {formatCurrency(govtFee)}
                </p>
                <p className="text-[11px] text-slate-400">GST exempt</p>
              </div>
              <div className="bg-primary-600 text-white rounded-xl p-4 shadow-md shadow-primary-600/20">
                <p className="text-xs font-medium text-primary-100">
                  {isHalfPayment ? 'Payable Now (50%)' : 'Total Payable'}
                </p>
                <p className="text-xl font-bold mt-1">{formatCurrency(payableNow)}</p>
                <p className="text-[11px] text-primary-100">
                  Total: {formatCurrency(totalAmount)}
                </p>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-primary-200/70 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <Select
                label="Payment Mode"
                options={[
                  { value: 'upi', label: 'UPI' },
                  { value: 'cash', label: 'Cash' },
                  { value: 'card', label: 'Card' },
                  { value: 'mixed', label: 'Mixed' },
                ]}
                placeholder={null}
                {...register('payment_mode')}
              />
              <label className="flex items-center gap-2.5 cursor-pointer select-none sm:mt-6">
                <input
                  type="checkbox"
                  {...register('is_half_payment')}
                  className="w-4 h-4 rounded border-primary-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm font-medium text-primary-900">
                  Half payment on joining (balance due before test)
                </span>
              </label>
            </div>
          </Card>
        )}

        {/* Login Accounts (Learner & Parent) */}
        <Card variant="solid" className="p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-1 flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-primary-600" /> Login Accounts (Optional)
          </h2>
          <p className="text-xs text-slate-500 mb-5">
            If Learner Email or Parent Email is entered, accounts are auto-created on submit. Leave password blank to auto-generate (<code>firstgear@last4</code> / <code>parent@last4</code>).
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input
              label="Learner Password"
              type="password"
              {...register('login_password', {
                minLength: { value: 4, message: 'At least 4 characters' },
              })}
              error={errors.login_password?.message}
              placeholder="Auto: firstgear@3210"
            />
            <Input
              label="Parent Email"
              type="email"
              {...register('parent_email', {
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: 'Enter a valid email address',
                },
              })}
              error={errors.parent_email?.message}
              placeholder="parent.aarav@example.com"
            />
            <Input
              label="Parent Password"
              type="password"
              {...register('parent_password', {
                minLength: { value: 4, message: 'At least 4 characters' },
              })}
              error={errors.parent_password?.message}
              placeholder="Auto: parent@3210"
            />
          </div>
        </Card>

        {/* Actions */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 justify-end">
          <Link to="/learners">
            <Button type="button" variant="ghost" className="w-full sm:w-auto">
              Cancel
            </Button>
          </Link>
          <Button type="submit" size="lg" loading={submitting} className="w-full sm:w-auto">
            <CheckCircle2 className="w-5 h-5" />
            {submitting
              ? 'Enrolling...'
              : selectedCourse
              ? 'Enrol Learner'
              : 'Save Enquiry'}
          </Button>
        </div>
      </form>

      {/* Auto-Created Credentials Modal */}
      <Modal
        isOpen={!!createdCredentials}
        onClose={() => {
          setCreatedCredentials(null);
          navigate('/learners');
        }}
        title="Login Accounts Created"
        subtitle={
          createdCredentials
            ? `Share these credentials with ${createdCredentials.learnerName} and their parent`
            : ''
        }
        size="md"
      >
        {createdCredentials && (
          <div className="space-y-4">
            {createdCredentials.learner && (
              <div className="p-4 rounded-xl bg-primary-50 border border-primary-100">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary-700 mb-2">
                  Student / Learner Login
                </p>
                <div className="space-y-1 text-sm text-slate-900">
                  <p>
                    <span className="text-slate-500">Email:</span>{' '}
                    <code className="font-semibold">{createdCredentials.learner.email}</code>
                  </p>
                  <p>
                    <span className="text-slate-500">Password:</span>{' '}
                    <code className="font-semibold">{createdCredentials.learner.password}</code>
                  </p>
                </div>
              </div>
            )}

            {createdCredentials.parent && (
              <div className="p-4 rounded-xl bg-purple-50 border border-purple-100">
                <p className="text-xs font-semibold uppercase tracking-wider text-purple-700 mb-2">
                  Parent Login
                </p>
                <div className="space-y-1 text-sm text-slate-900">
                  <p>
                    <span className="text-slate-500">Email:</span>{' '}
                    <code className="font-semibold">{createdCredentials.parent.email}</code>
                  </p>
                  <p>
                    <span className="text-slate-500">Password:</span>{' '}
                    <code className="font-semibold">{createdCredentials.parent.password}</code>
                  </p>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const lines = [];
                  if (createdCredentials.learner) {
                    lines.push(
                      `Student Login:\nEmail: ${createdCredentials.learner.email}\nPassword: ${createdCredentials.learner.password}`
                    );
                  }
                  if (createdCredentials.parent) {
                    lines.push(
                      `Parent Login:\nEmail: ${createdCredentials.parent.email}\nPassword: ${createdCredentials.parent.password}`
                    );
                  }
                  navigator.clipboard?.writeText(lines.join('\n\n'));
                  addToast('Credentials copied to clipboard', 'success');
                }}
              >
                <Copy className="w-4 h-4" /> Copy All
              </Button>
              <Button
                onClick={() => {
                  setCreatedCredentials(null);
                  navigate('/learners');
                }}
              >
                Done
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
