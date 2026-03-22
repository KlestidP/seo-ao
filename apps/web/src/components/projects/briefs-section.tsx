import type { ContentBrief, BriefOutlineItem, BriefFaqItem } from '@seo-ao/types';
import { StatusBadge, FeedbackMessage, type FeedbackMsg } from './shared';

interface BriefWithCluster extends ContentBrief {
  clusterName: string | null;
}

export interface BriefsSectionProps {
  briefs: BriefWithCluster[];
  message: FeedbackMsg;
  onRefresh: () => void;
}

export function BriefsSection({ briefs, message, onRefresh }: BriefsSectionProps) {
  return (
    <section>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          Content Briefs {briefs.length > 0 && <span className="text-sm font-normal text-gray-400">({briefs.length})</span>}
        </h2>
        {briefs.length > 0 && (
          <button onClick={onRefresh} className="text-xs text-gray-500 hover:text-gray-700">Refresh</button>
        )}
      </div>
      <FeedbackMessage message={message} />

      {briefs.length === 0 ? (
        <p className="mt-3 text-sm text-gray-400">No briefs generated yet. Click &ldquo;Generate Brief&rdquo; on a cluster above.</p>
      ) : (
        <div className="mt-3 space-y-4">
          {briefs.map((b) => (
            <div key={b.id} className="rounded-md border border-gray-200 bg-white p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900">{b.title}</h3>
                  <p className="mt-0.5 text-sm text-gray-500">H1: {b.h1}</p>
                </div>
                <StatusBadge status={b.status} />
              </div>
              <div className="mt-2 flex gap-3 text-xs text-gray-400">
                <span>Keyword: <span className="text-gray-600">{b.targetKeyword}</span></span>
                {b.searchIntent && <span>Intent: <span className="text-gray-600">{b.searchIntent}</span></span>}
                {b.clusterName && <span>Cluster: <span className="text-gray-600">{b.clusterName}</span></span>}
              </div>
              <p className="mt-3 text-sm text-gray-700">{b.summary}</p>

              {Array.isArray(b.outline) && b.outline.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-medium uppercase text-gray-400">Outline</p>
                  <ul className="mt-1 space-y-1 text-sm">
                    {(b.outline as BriefOutlineItem[]).map((item, i) => (
                      <li key={i} className="text-gray-700">
                        <span className="font-medium">{item.heading}</span>
                        {item.notes && <span className="ml-2 text-gray-400">— {item.notes}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {Array.isArray(b.faqItems) && b.faqItems.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-medium uppercase text-gray-400">FAQ</p>
                  <dl className="mt-1 space-y-1 text-sm">
                    {(b.faqItems as BriefFaqItem[]).map((faq, i) => (
                      <div key={i}>
                        <dt className="font-medium text-gray-700">{faq.question}</dt>
                        <dd className="ml-4 text-gray-500">{faq.answer}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              {Array.isArray(b.internalLinks) && b.internalLinks.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-medium uppercase text-gray-400">Suggested Internal Links</p>
                  <ul className="mt-1 text-sm text-gray-500">
                    {(b.internalLinks as string[]).map((link, i) => (
                      <li key={i}>{link}</li>
                    ))}
                  </ul>
                </div>
              )}

              {b.notes && (
                <div className="mt-3">
                  <p className="text-xs font-medium uppercase text-gray-400">Notes</p>
                  <p className="mt-1 text-sm text-gray-600">{b.notes}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
