import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';
import { learnerApi, STATUS_OPTIONS, COURSES } from '../services/api';
import { formatDate, getStatusColor } from '../utils/helpers';
import { useToast } from '../hooks/useToast';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import Loader from '../components/ui/Loader';

const isExpiringSoon = (dateStr) => {
  if (!dateStr) return false;
  const daysLeft = (new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24);
  return daysLeft >= 0 && daysLeft <= 30;
};

export default function Learners() {
  const { addToast } = useToast();
  const [learners, setLearners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [viewLearner, setViewLearner] = useState(null);
  const perPage = 10;

  const fetchLearners = useCallback(async () => {
    setLoading(true);
    try {
      const res = await learnerApi.getAll({
        search,
        status: statusFilter,
        page,
        perPage,
      });
      setLearners(res.data);
      setTotal(res.total);
    } catch {
      addToast('Failed to load learners', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page, addToast]);

  useEffect(() => {
    fetchLearners();
  }, [fetchLearners]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete learner "${name}"?`)) return;
    try {
      await learnerApi.delete(id);
      addToast('Learner deleted', 'success');
      fetchLearners();
    } catch {
      addToast('Failed to delete learner', 'error');
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Learners</h1>
          <p className="text-slate-500 text-sm sm:text-base">
            Manage enquiries, trials, enrolments, and licence status
          </p>
        </div>
        <Link to="/enrolment">
          <Button>
            <Plus className="w-4 h-4" /> New Enrolment
          </Button>
        </Link>
      </div>

      {/* Search & Filter */}
      <Card variant="solid" className="p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <Input
            label="Search"
            placeholder="Search by name or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            wrapperClassName="flex-1"
            icon={<Search className="w-4 h-4" />}
          />
          <Select
            label="Status"
            options={STATUS_OPTIONS.learner.map((s) => ({
              value: s,
              label: s.charAt(0).toUpperCase() + s.slice(1),
            }))}
            placeholder="All Statuses"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            wrapperClassName="md:w-56"
          />
        </div>
      </Card>

      {/* Table */}
      <Card variant="solid" className="overflow-hidden">
        {loading ? (
          <div className="p-14 text-center">
            <Loader size="lg" />
            <p className="mt-4 text-sm text-slate-500">Loading learners...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {['Name', 'Phone', 'Course', 'Status', 'Licence', 'Enrolled', 'Actions'].map(
                    (h) => (
                      <th
                        key={h}
                        className="px-5 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider"
                      >
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {learners.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                      No learners match your search.
                    </td>
                  </tr>
                ) : (
                  learners.map((l) => {
                    const course = l.enrolled_course_id
                      ? COURSES.find((c) => c.id === l.enrolled_course_id)
                      : null;
                    const expiring = isExpiringSoon(l.learners_licence_expiry_date);
                    return (
                      <tr key={l.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-4">
                          <div className="font-semibold text-slate-900">{l.full_name}</div>
                          <div className="text-xs text-slate-500">
                            Age {l.age} • {l.preferred_vehicle_type === 'car' ? 'Car' : 'Two-Wheeler'}
                            {l.wants_woman_instructor ? ' • Woman instr.' : ''}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600">{l.phone}</td>
                        <td className="px-5 py-4">
                          <Badge variant={course ? 'primary' : 'default'}>
                            {course ? course.name : 'Not enrolled'}
                          </Badge>
                        </td>
                        <td className="px-5 py-4">
                          <Badge className={getStatusColor(l.status, 'learner')}>
                            {l.status.charAt(0).toUpperCase() + l.status.slice(1)}
                          </Badge>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-col items-start gap-1">
                            <Badge
                              variant={l.has_learners_licence ? 'success' : 'warning'}
                              dot
                            >
                              {l.has_learners_licence ? 'Has Licence' : 'No Licence'}
                            </Badge>
                            {expiring && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-danger-600">
                                <AlertTriangle className="w-3 h-3" /> Expires soon
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600">
                          {l.enrolment_date ? formatDate(l.enrolment_date) : '—'}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setViewLearner(l)}
                              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                              title="View details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(l.id, l.full_name)}
                              className="p-2 rounded-lg bg-danger-50 hover:bg-danger-100 text-danger-600 transition-colors"
                              title="Delete learner"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Pagination */}
      {total > perPage && (
        <div className="flex items-center justify-between mt-5">
          <p className="text-sm text-slate-600">
            Showing {(page - 1) * perPage + 1} to {Math.min(page * perPage, total)} of {total}{' '}
            learners
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              <ChevronLeft className="w-4 h-4" /> Prev
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              Next <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Learner Details Modal */}
      <Modal
        isOpen={!!viewLearner}
        onClose={() => setViewLearner(null)}
        title={viewLearner?.full_name || 'Learner Details'}
        subtitle={viewLearner ? `Learner ID: ${viewLearner.id}` : ''}
        size="lg"
      >
        {viewLearner && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs font-medium text-slate-500">Phone</p>
                <p className="font-semibold text-slate-900 mt-0.5">{viewLearner.phone}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Email</p>
                <p className="font-semibold text-slate-900 mt-0.5">{viewLearner.email || '—'}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Age</p>
                <p className="font-semibold text-slate-900 mt-0.5">{viewLearner.age} years</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Status</p>
                <div className="mt-1">
                  <Badge className={getStatusColor(viewLearner.status, 'learner')}>
                    {viewLearner.status.charAt(0).toUpperCase() + viewLearner.status.slice(1)}
                  </Badge>
                </div>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs font-medium text-slate-500">Address</p>
                <p className="font-semibold text-slate-900 mt-0.5">{viewLearner.address}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Course</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {viewLearner.enrolled_course_id
                    ? COURSES.find((c) => c.id === viewLearner.enrolled_course_id)?.name
                    : 'Not enrolled'}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Enrolment Date</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {formatDate(viewLearner.enrolment_date)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Learner&apos;s Licence</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {viewLearner.has_learners_licence
                    ? viewLearner.learners_licence_number || 'Yes'
                    : 'Not obtained'}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Licence Expiry</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {formatDate(viewLearner.learners_licence_expiry_date)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
              {viewLearner.wants_home_pickup && <Badge variant="info">Home Pick-up</Badge>}
              {viewLearner.wants_woman_instructor && (
                <Badge variant="purple">Woman Instructor Requested</Badge>
              )}
              <Badge variant="default">
                {viewLearner.preferred_vehicle_type === 'car' ? 'Car' : 'Two-Wheeler'}
              </Badge>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
              <Button variant="ghost" onClick={() => setViewLearner(null)}>
                Close
              </Button>
              <Link to="/bookings" onClick={() => setViewLearner(null)}>
                <Button>Book Lesson</Button>
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
