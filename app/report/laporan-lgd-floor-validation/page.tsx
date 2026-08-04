import { getLaporanLgdFloorValidationFromDB } from "@/report/services/laporan-lgd-floor-validation/lgdFloorValidationDb.service";
import LgdFloorValidationView from "@/report/components/laporan-lgd-floor-validation/LgdFloorValidationView";
import { getDefaultPeriode } from "@/report/services/laporan-rekonsiliasi-delta-ckpn/jurnalCkpnSyariahDb.service";

export default async function LaporanLgdFloorValidationPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedSearchParams = await searchParams;
  const periodeStartParam = typeof resolvedSearchParams.periodeStart === 'string' ? resolvedSearchParams.periodeStart : undefined;
  const periodeEndParam = typeof resolvedSearchParams.periodeEnd === 'string' ? resolvedSearchParams.periodeEnd : undefined;
  const akadParam = typeof resolvedSearchParams.akad === 'string' ? resolvedSearchParams.akad : "ALL";
  const searchParam = typeof resolvedSearchParams.search === 'string' ? resolvedSearchParams.search : "";
  const statusParam = typeof resolvedSearchParams.status === 'string' ? resolvedSearchParams.status : "ALL";

  const defaultPeriode = await getDefaultPeriode();
  const periodeStart = periodeStartParam || defaultPeriode;
  const periodeEnd = periodeEndParam || defaultPeriode;

  const data = await getLaporanLgdFloorValidationFromDB(periodeStart, periodeEnd, akadParam, searchParam, statusParam);

  return <LgdFloorValidationView initialData={data} />;
}
