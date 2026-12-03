import { AdminApp } from "@/components/admin/AdminApp";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { isSignedIn, passwordIsSet } from "@/lib/admin/auth";
import { adminAvailable } from "@/lib/admin/paths";

export const dynamic = "force-dynamic";

/** Website admin: update the stock list and car photos (on the server only). */
export default async function AdminPage() {
  if (!adminAvailable || !(await passwordIsSet())) {
    return (
      <main className="mx-auto max-w-lg px-6 py-24 text-center">
        <h1 className="text-2xl font-semibold">网站管理 · Website admin</h1>
        <p className="mt-4 text-steel-500">
          此处无法使用网站管理（只在服务器上可用，并需先设置密码）。
          <br />
          The admin page is not available here (it works on the server, once a password is set).
        </p>
      </main>
    );
  }
  return (await isSignedIn()) ? <AdminApp /> : <AdminLogin />;
}
