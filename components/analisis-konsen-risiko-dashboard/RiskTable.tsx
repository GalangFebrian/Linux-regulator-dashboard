type Row = {
  name: string;
  sector: string;
  unwind: number;
  eclPrev: string;
  eclCurrent: string;
  bucketPrev: string | number;
  bucketCurr: string | number;
  stagePrev: number;
  stageCurr: number;
};

export default function RiskTable({
  titleLeft,
  titleCenter,
  rows,
  footer,
  insights
}: {
  titleLeft: string;
  titleCenter: string;
  rows: Row[];
  footer: string;
  insights?: string[];
}) {
  return (
    <div className="rounded-xl border bg-white shadow-sm flex-1 min-w-0">
      <div className="border-b p-4">
        <div className="flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-3 text-center">
          <div className="flex flex-col sm:flex-row gap-x-3 gap-y-1 sm:text-left">
            <div className="text-sm font-semibold text-slate-700">
              {titleLeft}
            </div>
            <div className="text-sm font-semibold text-slate-700">
              {titleCenter}
            </div>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-xs font-semibold text-slate-600">
            <tr>
              <th className="p-2 w-12 text-center">No.</th>
              <th className="p-2">Nama Debitur</th>
              <th className="p-2">Segment</th>
              <th className="p-2">Remaining Exposure</th>
              <th className="p-2 text-center">ECL (Prev)</th>
              <th className="p-2 text-center">ECL (Curr)</th>
              <th className="p-2 text-center">Bucket (Prev)</th>
              <th className="p-2 text-center">Bucket (Curr)</th>
              <th className="p-2 text-center">Stage (Prev)</th>
              <th className="p-2 text-center">Stage (Curr)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, index) => (
              <tr key={index} className="border-b hover:bg-slate-50">
                <td className="p-2 text-center text-slate-500">{index + 1}</td>
                <td className="p-2 font-semibold text-slate-900">{r.name}</td>
                <td className="p-2 text-slate-900">{r.sector}</td>
                <td className="p-2 text-slate-900">
                  {typeof r.unwind === "number"
                    ? r.unwind.toLocaleString("id-ID")
                    : r.unwind}
                </td>
                <td className="p-2 text-slate-900">{r.eclPrev}</td>
                <td className="p-2 text-slate-900 font-semibold">
                  {r.eclCurrent}
                </td>
                <td className="p-2 text-center text-slate-600 italic">
                  {r.bucketPrev}
                </td>
                <td className="p-2 text-center text-slate-900 font-medium">
                  {r.bucketCurr}
                </td>
                <td className="p-2 text-center">
                  <span className="text-[10px] text-slate-400">
                    Stage {r.stagePrev}
                  </span>
                </td>
                <td className="p-2 text-center">
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                      r.stageCurr === 1
                        ? "bg-green-100 text-green-700"
                        : r.stageCurr === 2
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-red-100 text-red-700"
                    }`}
                  >
                    Stage {r.stageCurr}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* INSIGHT WARNING BOX - DYNAMIC */}
        <div className="mt-6 flex items-start gap-4 rounded-xl border border-red-200 bg-red-50 p-4 shadow-sm">
          <div className="mt-1 flex-shrink-0 rounded-full bg-red-100 p-1">
            <svg
              className="h-5 w-5 text-red-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <div>
            <div className="text-xs font-bold text-red-800 uppercase tracking-wide">
              Peringatan Wawasan & Kepala Manajemen Risiko
            </div>
            <div className="mt-1 text-xs leading-relaxed text-slate-700 space-y-2">
              {insights && insights.length > 0 ? (
                insights.map((msg, i) => (
                  <p key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-red-400" />
                    {msg}
                  </p>
                ))
              ) : (
                <p>Tidak ada debitur dengan eksposur risiko tinggi yang memerlukan peninjauan segera bulan ini.</p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-3 text-xs text-slate-500">{footer}</div>
      </div>
    </div>
  );
}