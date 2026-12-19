import Card from '../ui/Card';
import { TrendingUp, TrendingDown } from 'lucide-react';

export default function StatCard({
  title,
  value,
  change,
  trend = 'up',
  icon: Icon,
  iconBg = 'bg-primary-100 text-primary-600',
  className = '',
  format = 'number',
  theme = 'light',
}) {
  const displayValue =
    format === 'currency'
      ? new Intl.NumberFormat('en-IN', {
          style: 'currency',
          currency: 'INR',
          maximumFractionDigits: 0,
        }).format(value)
      : format === 'percent'
      ? `${value}%`
      : format === 'number'
      ? new Intl.NumberFormat('en-IN').format(value)
      : value;

  const isDark = theme === 'dark';

  return (
    <Card
      variant={isDark ? 'glass-strong' : 'solid'}
      hover
      className={`p-6 ${className}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p
            className={`text-sm font-medium ${
              isDark ? 'text-white/70' : 'text-slate-500'
            }`}
          >
            {title}
          </p>
          <p
            className={`text-3xl font-bold mt-1.5 tracking-tight ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}
          >
            {displayValue}
          </p>
          {change !== undefined && (
            <div className="flex items-center gap-1.5 mt-2.5">
              {trend === 'up' ? (
                <TrendingUp
                  className={`w-4 h-4 ${
                    isDark ? 'text-success-300' : 'text-success-600'
                  }`}
                />
              ) : (
                <TrendingDown
                  className={`w-4 h-4 ${
                    isDark ? 'text-danger-300' : 'text-danger-600'
                  }`}
                />
              )}
              <span
                className={`text-xs font-semibold ${
                  trend === 'up'
                    ? isDark
                      ? 'text-success-300'
                      : 'text-success-600'
                    : isDark
                    ? 'text-danger-300'
                    : 'text-danger-600'
                }`}
              >
                {trend === 'up' ? '+' : ''}
                {change}% vs last month
              </span>
            </div>
          )}
        </div>
        {Icon && (
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
              isDark ? 'bg-white/15 text-white' : iconBg
            }`}
          >
            <Icon className="w-6 h-6" />
          </div>
        )}
      </div>
    </Card>
  );
}
