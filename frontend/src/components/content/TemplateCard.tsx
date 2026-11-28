import React from 'react';
import { BookOpen, Megaphone, Mail, Share2, ShoppingBag, Search, Sparkles, FileText } from 'lucide-react';
import { ContentTemplate } from '../../types';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';

interface TemplateCardProps {
  template: ContentTemplate;
  isSelected?: boolean;
  onSelect: (template: ContentTemplate) => void;
}

const iconMap: Record<string, React.FC<{ className?: string }>> = {
  BookOpen,
  FileText,
  Megaphone,
  Mail,
  Share2,
  ShoppingBag,
  Search,
};

export const TemplateCard: React.FC<TemplateCardProps> = ({
  template,
  isSelected = false,
  onSelect,
}) => {
  const IconComponent = iconMap[template.icon] || Sparkles;

  return (
    <Card
      interactive
      onClick={() => onSelect(template)}
      className={`relative p-5 transition-all duration-200 ${
        isSelected
          ? '!border-indigo-500 !bg-indigo-500/10 ring-2 ring-indigo-500/30 shadow-lg shadow-indigo-500/20'
          : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
          <IconComponent className="w-5 h-5" />
        </div>
        <Badge variant="indigo" size="sm">
          {template.category}
        </Badge>
      </div>

      <h3 className="text-base font-semibold text-white mb-1.5">{template.name}</h3>
      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-4">
        {template.description}
      </p>

      <div className="flex items-center justify-between text-[11px] text-slate-400 pt-3 border-t border-white/5">
        <span className="capitalize">Default: {template.default_tone}</span>
        <span className="text-indigo-400 font-medium group-hover:translate-x-1 transition-transform">
          Use Template &rarr;
        </span>
      </div>
    </Card>
  );
};
