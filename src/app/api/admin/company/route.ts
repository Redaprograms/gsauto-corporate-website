import { NextResponse, type NextRequest } from "next/server";
import { companyDefaults } from "@/content/company";
import { authorized } from "@/lib/admin/auth";
import { COMPANY_OWNER, listPhotos, requestPublish } from "@/lib/admin/data";
import { body, denied, failure } from "@/lib/admin/http";
import { readCompany, saveCompany } from "@/lib/admin/records";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The company details as saved on the admin page, the website's original values, and the WeChat QR code. */
export async function GET(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  const { contact, figures } = companyDefaults;
  return NextResponse.json({
    settings: await readCompany(),
    defaults: {
      whatsapp: contact.whatsappDisplay,
      phone: contact.phoneDisplay,
      email: contact.email,
      wechatId: contact.wechatId,
      ...figures,
    },
    photos: (await listPhotos({ company: COMPANY_OWNER })).map(({ name, v }) => ({ name, v })),
  });
}

/** Save the company details, then publish. */
export async function PUT(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  try {
    const settings = await saveCompany(await body(request));
    await requestPublish();
    return NextResponse.json({ ok: true, settings });
  } catch (error) {
    return failure(error);
  }
}
