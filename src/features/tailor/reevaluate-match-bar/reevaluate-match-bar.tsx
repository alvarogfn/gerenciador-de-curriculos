import { badgeStyles } from '@/components/ui/badge/styles';
import { buttonStyles } from '@/components/ui/button/styles';
import { cx } from 'cva';
import { ArrowDownRight, ArrowUpRight, Loader2, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { evaluateResumeJobMatch } from '@/services/opencode/classifier';
import { stripTypstDirectivesForText } from 'libraries/document-extractor';
import type { JobPosting, MatchEvaluation, ResumeDocument } from '@/types/domain';

export interface ReevaluateMatchBarProps {
  baseResume: ResumeDocument;
  currentMatch: MatchEvaluation | null;
  currentTypstCode: string;
  job: JobPosting;
  onEvaluated: (next: MatchEvaluation) => void;
  previousScore: null | number;
}

/**
 * RF-12: Re-evaluates match score % against the live in-memory Typst editor content,
 * displaying the score delta (+X% / -X%) vs previous evaluation.
 */
export function ReevaluateMatchBar({
  baseResume,
  currentMatch,
  currentTypstCode,
  job,
  onEvaluated,
  previousScore,
}: ReevaluateMatchBarProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<null | string>(null);

  const handleReevaluate = async () => {
    setError(null);
    setLoading(true);
    try {
      const plainText = stripTypstDirectivesForText(currentTypstCode);
      const next = await evaluateResumeJobMatch(job, baseResume, {
        forceRefresh: true,
        overrideResumeText: plainText,
        persistToDb: false,
      });
      onEvaluated(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao reavaliar aderência.');
    } finally {
      setLoading(false);
    }
  };

  const delta =
    currentMatch && previousScore !== null ? currentMatch.scorePercent - previousScore : null;

  return (
    <div className="border-b border-slate-200 bg-white px-3 py-2 space-y-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-600 font-medium">Aderência atual:</span>
          {currentMatch ? (
            <span
              className={`${badgeStyles()} font-bold text-xs px-2.5 py-0.5 ${
                currentMatch.scorePercent >= 80
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : currentMatch.scorePercent >= 60
                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
              data-testid="tailor-score-badge"
            >
              {currentMatch.scorePercent}%
            </span>
          ) : (
            <span className={cx(badgeStyles(), 'bg-slate-100 text-slate-600')}>—</span>
          )}

          {delta !== null && delta !== 0 && (
            <span
              className={`inline-flex items-center gap-0.5 text-xs font-semibold ${
                delta > 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
              data-testid="tailor-score-delta"
            >
              {delta > 0 ? (
                <ArrowUpRight className="h-3.5 w-3.5" />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5" />
              )}
              {delta > 0 ? `+${delta}%` : `${delta}%`}
            </span>
          )}
        </div>

        <button
          className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1 px-2.5')}
          disabled={loading}
          onClick={handleReevaluate}
          type="button"
        >
          {loading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Reavaliando…
            </>
          ) : (
            <>
              <RefreshCw className="h-3.5 w-3.5" />
              Reavaliar Match
            </>
          )}
        </button>
      </div>
      {error && <p className="text-[11px] text-rose-700">{error}</p>}
    </div>
  );
}
