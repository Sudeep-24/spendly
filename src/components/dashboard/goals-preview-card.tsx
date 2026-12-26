'use client';

import Link from 'next/link';
import { ArrowRight, Plus, Target } from 'lucide-react';
import { useFinance } from '@/components/providers/finance-provider';
import { formatCurrency } from '@/lib/currency';
import type { GoalProgress } from '@/types/finance';

interface GoalsPreviewCardProps {
  goals: GoalProgress[];
}

export function GoalsPreviewCard({ goals }: GoalsPreviewCardProps) {
  const { currency } = useFinance();
  const topGoals = goals.filter((g) => !g.goal.is_completed).slice(0, 3);
  const shown = topGoals.length > 0 ? topGoals : goals.slice(0, 3);

  return (
    <div className="contrast-card rounded-[20px] p-5 sm:p-6 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2 mb-5">
          <div className="flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-xl bg-white/10 text-emerald-400 flex items-center justify-center">
              <Target className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold tracking-tight text-white">
                My Savings Goals
              </h2>
              <p className="text-[11px] text-slate-400">Tracked separately from spending</p>
            </div>
          </div>
          <Link
            href="/goals"
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-full bg-white text-slate-950 text-xs font-semibold hover:bg-slate-200 transition-colors shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Goal
          </Link>
        </div>

        {shown.length === 0 ? (
          <div className="py-10 text-center rounded-2xl border border-dashed border-white/15 bg-white/5">
            <p className="text-sm text-slate-200 font-medium">No savings goals yet</p>
            <p className="text-xs text-slate-400 mt-1">
              Create goals like Emergency Fund or Laptop to track progress.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {shown.map((item) => (
              <li
                key={item.goal.id}
                className="rounded-xl bg-white/[0.06] border border-white/10 p-3.5"
              >
                <div className="flex items-center justify-between gap-2 text-sm mb-2">
                  <span className="font-medium text-white truncate">{item.goal.name}</span>
                  <span className="text-xs font-semibold tabular-nums text-emerald-400 shrink-0">
                    {item.percentage}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden mb-2">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${item.progressWidth}%`,
                      backgroundColor: item.goal.color || '#10B981',
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] tabular-nums text-slate-300">
                  <span>{formatCurrency(item.savedMinor, currency, { showDecimals: false })} saved</span>
                  <span className="text-slate-400">
                    of {formatCurrency(item.goal.target_amount_minor, currency, { showDecimals: false })}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Link
        href="/goals"
        className="mt-4 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-slate-200 transition-colors"
      >
        Manage Savings Goals
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
