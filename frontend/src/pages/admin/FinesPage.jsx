import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { finesApi, vehicleApi } from '../../services/api';
import { formatCurrency, formatDate, formatTime } from '../../utils/helpers';
import { useToast } from '../../hooks/useToast';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import Loader from '../../components/ui/Loader';

const defaultForm = () => ({
  vehicle_id: '',
  fine_date: new Date().toISOString().split('T')[0],
  fine_time: '10:00',
  fine_amount: '',
  fine_reason: 'Red light violation',
});

export default function FinesPage() {
  const { addToast } = useToast();
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(defaultForm);

  const { data: fines = [], isLoading } = useQuery({
    queryKey: ['fines'],
    queryFn: finesApi.getAll,
  });

  const { data: vehicles = [] } = useQuery({
    queryKey: ['vehicles'],
    queryFn: vehicleApi.getAll,
  });

  const createFine = useMutation({
    mutationFn: finesApi.create,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['fines'] });
      queryClient.invalidateQueries({ queryKey: ['learnerFines'] });
      queryClient.invalidateQueries({ queryKey: ['instructorFines'] });
      setModalOpen(false);
      setForm(defaultForm());
      addToast(
        res?.attributed
          ? `Fine added & auto-attributed to ${res.learner_name || res.learnerId}.`
          : 'Fine added (no matching booking found — manual review needed).',
        res?.attributed ? 'success' : 'warning'
      );
    },
    onError: (err) => {
      addToast(err.message || 'Failed to add fine', 'error');
    },
  });

  const payFine = useMutation({
    mutationFn: finesApi.pay,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fines'] });
      addToast('Fine marked as paid', 'success');
    },
    onError: (err) => {
      addToast(err.message || 'Failed to update fine', 'error');
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center gap-3">
        <Loader size="lg" />
        <span className="text-slate-600 font-medium">Loading traffic fines...</span>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2">
            <AlertTriangle className="w-7 h-7 text-warning-500" /> Traffic Fines
          </h1>
          <p className="text-slate-500 text-sm sm:text-base mt-0.5">
            Automatically attribute traffic violations to the learner booked on that vehicle
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="w-4 h-4" /> Add Fine
        </Button>
      </div>

      <Card variant="solid" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Vehicle', 'Learner', 'Date', 'Time', 'Amount', 'Reason', 'Attribution', 'Status', 'Action'].map(
                  (h) => (
                    <th
                      key={h}
                      className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider"
                    >
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {fines.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-slate-500 text-sm">
                    No traffic fines recorded yet.
                  </td>
                </tr>
              ) : (
                fines.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-4 font-semibold text-sm text-slate-900 whitespace-nowrap">
                      {f.vehicle_number}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-700">
                      {f.learner_name || <span className="text-slate-400">Not attributed</span>}
                    </td>
                    <td className="px-5 py-4 text-sm whitespace-nowrap">{formatDate(f.fine_date)}</td>
                    <td className="px-5 py-4 text-sm whitespace-nowrap">{formatTime(f.fine_time)}</td>
                    <td className="px-5 py-4 text-sm font-semibold text-slate-900">
                      {formatCurrency(f.fine_amount)}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">{f.fine_reason}</td>
                    <td className="px-5 py-4">
                      <Badge variant={f.attributed_auto ? 'success' : 'danger'} size="sm">
                        {f.attributed_auto ? 'Auto' : 'Manual'}
                      </Badge>
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant={f.status === 'paid' ? 'success' : 'warning'}>
                        {f.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-4">
                      {f.status === 'pending' ? (
                        <Button
                          size="sm"
                          variant="outline"
                          loading={payFine.isPending && payFine.variables === f.id}
                          onClick={() => payFine.mutate(f.id)}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Mark Paid
                        </Button>
                      ) : (
                        <span className="text-xs text-slate-400">Paid</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Traffic Fine"
        subtitle="System will auto-match the learner booked on this vehicle at the fine time"
        size="md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createFine.mutate(form);
          }}
          className="space-y-4"
        >
          <Select
            label="Vehicle *"
            options={vehicles.map((v) => ({
              value: v.id,
              label: `${v.vehicle_number} (${v.vehicle_type})`,
            }))}
            value={form.vehicle_id}
            onChange={(e) => setForm((f) => ({ ...f, vehicle_id: e.target.value }))}
            required
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Date *"
              type="date"
              value={form.fine_date}
              onChange={(e) => setForm((f) => ({ ...f, fine_date: e.target.value }))}
              required
            />
            <Input
              label="Time *"
              type="time"
              value={form.fine_time}
              onChange={(e) => setForm((f) => ({ ...f, fine_time: e.target.value }))}
              required
            />
          </div>
          <Input
            label="Amount (₹) *"
            type="number"
            min="1"
            value={form.fine_amount}
            onChange={(e) => setForm((f) => ({ ...f, fine_amount: e.target.value }))}
            placeholder="500"
            required
          />
          <Select
            label="Reason *"
            options={[
              { value: 'Red light violation', label: 'Red Light Violation' },
              { value: 'Speeding', label: 'Speeding' },
              { value: 'Wrong parking', label: 'Wrong Parking' },
              { value: 'No helmet', label: 'No Helmet' },
              { value: 'Other', label: 'Other' },
            ]}
            value={form.fine_reason}
            onChange={(e) => setForm((f) => ({ ...f, fine_reason: e.target.value }))}
            required
          />
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createFine.isPending}>
              Add Fine
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
