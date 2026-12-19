import { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Card from '../ui/Card';

const FeatureCard = forwardRef(
  ({ icon: Icon, title, description, href, badge, className = '', style }, ref) => (
    <Card
      ref={ref}
      variant="glass"
      hover
      style={style}
      className={`p-6 text-center h-full flex flex-col ${className}`}
    >
      <div className="relative w-14 h-14 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-primary-500/25">
        <Icon className="w-7 h-7" />
      </div>
      <div className="flex items-center justify-center gap-2 mb-2">
        <h3 className="text-lg font-semibold text-white">{title}</h3>
        {badge && (
          <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-white/15 text-primary-200 border border-white/20">
            {badge}
          </span>
        )}
      </div>
      <p className="text-white/75 text-sm flex-1 leading-relaxed">{description}</p>
      {href && (
        <Link
          to={href}
          className="mt-5 inline-flex items-center justify-center gap-1.5 text-primary-300 hover:text-white text-sm font-medium transition-colors"
        >
          Explore <ArrowRight className="w-4 h-4" />
        </Link>
      )}
    </Card>
  )
);

FeatureCard.displayName = 'FeatureCard';
export default FeatureCard;
