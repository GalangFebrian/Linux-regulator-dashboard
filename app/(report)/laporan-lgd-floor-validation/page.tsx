import { getLaporanLgdFloorValidationFromDB } from "./services/lgdFloorValidationDb.service";
import LgdFloorValidationView from "./components/LgdFloorValidationView";
import { getDefaultPeriode } from "@/app/(report)/laporan-rekonsiliasi-delta-ckpn/services/jurnalCkpnSyariahDb.service";

export default async function LaporanLgdFloorValidationPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedSearchParams = await searchParams;
  const periodeParam = typeof resolvedSearchParams.periode === 'string' ? resolvedSearchParams.periode : undefined;
  const akadParam = typeof resolvedSearchParams.akad === 'string' ? resolvedSearchParams.akad : "ALL";
  const searchParam = typeof resolvedSearchParams.search === 'string' ? resolvedSearchParams.search : "";
  
  const defaultPeriode = await getDefaultPeriode();
  const periode = periodeParam || defaultPeriode;
  
  const data = await getLaporanLgdFloorValidationFromDB(periode, akadParam, searchParam);

  return <LgdFloorValidationView initialData={data} />;
}
