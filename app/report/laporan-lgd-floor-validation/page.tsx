import { getLaporanLgdFloorValidationFromDB } from "@/report/services/laporan-lgd-floor-validation/lgdFloorValidationDb.service";
import LgdFloorValidationView from "@/report/components/laporan-lgd-floor-validation/LgdFloorValidationView";
import { getDefaultPeriode } from "@/report/services/laporan-rekonsiliasi-delta-ckpn/jurnalCkpnSyariahDb.service";

export default async function LaporanLgdFloorValidationPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedSearchParams = await searchParams;
  const periodeParam = typeof resolvedSearchParams.periode === 'string' ? resolvedSearchParams.periode : undefined;
  const akadParam = typeof resolvedSearchParams.akad === 'string' ? resolvedSearchParams.akad : "ALL";
  const searchParam = typeof resolvedSearchParams.search === 'string' ? resolvedSearchParams.search : "";
  const statusParam = typeof resolvedSearchParams.status === 'string' ? resolvedSearchParams.status : "ALL";

  const defaultPeriode = await getDefaultPeriode();
  const periode = periodeParam || defaultPeriode;

  const data = await getLaporanLgdFloorValidationFromDB(periode, akadParam, searchParam, statusParam);

  return <LgdFloorValidationView initialData={data} />;
}
