import { Link } from 'react-router-dom';
import { Home, Search, Calendar } from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';

export default function NotFound() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <Card variant="solid" className="text-center p-10 sm:p-12 max-w-md w-full">
        <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-slate-100 flex items-center justify-center">
          <Search className="w-8 h-8 text-slate-400" />
        </div>
        <h1 className="text-5xl font-extrabold text-slate-900 mb-2">404</h1>
        <p className="text-lg font-semibold text-slate-700 mb-2">Page not found</p>
        <p className="text-sm text-slate-500 mb-8">
          The page you&apos;re looking for doesn&apos;t exist or is scheduled for a future milestone.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/">
            <Button variant="primary" className="w-full sm:w-auto">
              <Home className="w-4 h-4" /> Go Home
            </Button>
          </Link>
          <Link to="/bookings">
            <Button variant="outline" className="w-full sm:w-auto">
              <Calendar className="w-4 h-4" /> View Bookings
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
