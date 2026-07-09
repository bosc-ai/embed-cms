import ImpersonationBanner from "@/components/ImpersonationBanner";

export default function RootDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <ImpersonationBanner />
      {children}
    </>
  );
}
