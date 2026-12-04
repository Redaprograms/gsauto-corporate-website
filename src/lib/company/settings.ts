/**
 * The company details edited on the admin page (data/company.json): contacts
 * and the figures shown on the home and About pages. What is not filled in
 * keeps the value written in src/content/company.ts.
 */

/** data/company.json, as saved by the admin page. */
export interface CompanySettings {
  whatsapp: string | null;
  phone: string | null;
  email: string | null;
  wechatId: string | null;
  monthlyExportVolume: number | null;
  parkingAreaSqm: number | null;
  plateServiceStations: number | null;
  updatedAt?: string;
}

/** What the import writes into src/data/company.generated.ts for the website. */
export interface CompanyOverrides {
  contact?: Partial<{
    whatsapp: string;
    whatsappDisplay: string;
    phone: string;
    phoneDisplay: string;
    email: string;
    wechatId: string;
    wechatQr: string;
  }>;
  figures?: Partial<{
    monthlyExportVolume: number;
    parkingAreaSqm: number;
    plateServiceStations: number;
  }>;
}
