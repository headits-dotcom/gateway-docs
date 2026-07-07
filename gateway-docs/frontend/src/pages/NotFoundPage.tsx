import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 text-center">
      <h1 className="text-6xl font-bold text-primary-600">404</h1>
      <p className="mt-2 text-slate-600">The page you're looking for doesn't exist.</p>
      <Link to="/dashboard" className="mt-4 text-sm font-medium text-primary-600 hover:underline">
        Back to dashboard
      </Link>
    </div>
  );
}
