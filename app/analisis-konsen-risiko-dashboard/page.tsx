import DashboardHeader from "@/components/DashboardHeader";
import RiskTable from "@/components/analisis-konsen-risiko-dashboard/RiskTable";
import SegmentRiskAnalysis from "@/components/analisis-konsen-risiko-dashboard/SegmentRiskAnalysis";
import ProductRiskAnalysis from "@/components/analisis-konsen-risiko-dashboard/ProductRiskAnalysis";

import { getDashboardDataTopBorrowers } from "@/app/services/analisis-konsen-risiko-dashboard/dashboardTopBorrowers.service";
import { getDashboardDataSegmentContribution } from "@/app/services/analisis-konsen-risiko-dashboard/dashboardSegmentContribution.service";
import { getDashboardDataProductRisk } from "@/app/services/analisis-konsen-risiko-dashboard/dashboardProductRisk.service";
import { dashboardDummy } from "@/data/dashboard";

export default async function ConcentrationRiskPage() {
  const topBorrowersData = await getDashboardDataTopBorrowers();
  const segmentData = await getDashboardDataSegmentContribution();
  const productData = await getDashboardDataProductRisk();
  const { meta } = dashboardDummy;

  return (
    <main className="min-h-screen bg-slate-100">
      {/* <DashboardHeader
        bankName={data.meta.bankName}
        reportTitle="Concentration Risk Analysis"
        periodLabel={topBorrowersData.meta.periodLabel}
        dataCutoff={topBorrowersData.meta.dataCutoff}
      /> */}

      <DashboardHeader
        bankName={meta.bankName}
        reportTitle={meta.reportTitle}
        periodLabel={meta.periodLabel}
        dataCutoff={meta.dataCutoff}
      />

      <div className="w-full px-6 py-6">
        {/* Row Atas: Grafik Segmen (Kiri) & Grafik Produk (Kanan) */}
        <div className="grid grid-cols-1 md:grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
          <SegmentRiskAnalysis
            items={segmentData.items}
            totalEcl={segmentData.totalEcl}
            trendData={segmentData.trendData}
            insights={segmentData.insights}
            colorMap={segmentData.colorMap}
          />
          <ProductRiskAnalysis
            items={productData.items}
            totalEcl={productData.totalEcl}
            trendData={productData.trendData}
            insights={productData.insights}
          />
        </div>

        {/* Row Bawah: Tabel Full Width */}
        <div className="mt-4">
          <RiskTable
            rows={topBorrowersData.rows as any}
            insights={topBorrowersData.meta.insights}
            footer={
              <span className="font-bold text-black">
                Data diperbarui setiap bulan berdasarkan laporan terbaru.
              </span>
            }
          />
        </div>
      </div>
    </main>
  );
}
