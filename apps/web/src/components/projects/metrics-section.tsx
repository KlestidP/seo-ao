export interface ProjectMetrics {
  healthScore: number;
  ingestionCoverage: number;
  metadataCoverage: number;
  keywordCoverage: number;
  clusterCoverage: number;
  briefCoverage: number;
  auditHealth: number;
  geoReadiness: number;
  counts: {
    pages: number;
    keywords: number;
    clusters: number;
    briefs: number;
    openIssues: number;
    openRecommendations: number;
  };
  rationale: Record<string, string>;
}

export interface MetricsSectionProps {
  metrics: ProjectMetrics | null;
}

function ScoreRing({ value, label, size = 'sm' }: { value: number; label: string; size?: 'sm' | 'lg' }) {
  const color = value >= 70 ? 'text-green-600' : value >= 40 ? 'text-yellow-600' : 'text-red-600';
  const bgColor = value >= 70 ? 'bg-green-50' : value >= 40 ? 'bg-yellow-50' : 'bg-red-50';

  if (size === 'lg') {
    return (
      <div className={`flex flex-col items-center justify-center rounded-lg ${bgColor} p-4`}>
        <span className={`text-3xl font-bold ${color}`}>{value}</span>
        <span className="mt-1 text-xs text-gray-500">{label}</span>
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-center rounded-md ${bgColor} px-3 py-2`}>
      <span className={`text-lg font-semibold ${color}`}>{value}</span>
      <span className="text-xs text-gray-500">{label}</span>
    </div>
  );
}

function CountCard({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center rounded-md border border-gray-200 bg-white px-3 py-2">
      <span className="text-lg font-semibold text-gray-900">{value}</span>
      <span className="text-xs text-gray-500">{label}</span>
    </div>
  );
}

export function MetricsSection({ metrics }: MetricsSectionProps) {
  if (!metrics) {
    return (
      <section className="rounded-md border border-gray-200 bg-white p-4">
        <p className="text-sm text-gray-400">Metrics will appear after you add data to your project.</p>
      </section>
    );
  }

  return (
    <section className="rounded-md border border-gray-200 bg-white p-5">
      <div className="flex items-start gap-6">
        {/* Health score */}
        <ScoreRing value={metrics.healthScore} label="Health" size="lg" />

        {/* Sub-metrics */}
        <div className="flex-1">
          <div className="grid grid-cols-4 gap-2 lg:grid-cols-7">
            <ScoreRing value={metrics.ingestionCoverage} label="Ingestion" />
            <ScoreRing value={metrics.metadataCoverage} label="Metadata" />
            <ScoreRing value={metrics.keywordCoverage} label="Keywords" />
            <ScoreRing value={metrics.clusterCoverage} label="Clusters" />
            <ScoreRing value={metrics.briefCoverage} label="Briefs" />
            <ScoreRing value={metrics.auditHealth} label="Audit" />
            <ScoreRing value={metrics.geoReadiness} label="GEO" />
          </div>

          {/* Counts */}
          <div className="mt-3 grid grid-cols-3 gap-2 lg:grid-cols-6">
            <CountCard value={metrics.counts.pages} label="Pages" />
            <CountCard value={metrics.counts.keywords} label="Keywords" />
            <CountCard value={metrics.counts.clusters} label="Clusters" />
            <CountCard value={metrics.counts.briefs} label="Briefs" />
            <CountCard value={metrics.counts.openIssues} label="Issues" />
            <CountCard value={metrics.counts.openRecommendations} label="Actions" />
          </div>
        </div>
      </div>
    </section>
  );
}
