import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <Navbar variant="public" />
      <div className="flex flex-1 flex-col">{children}</div>
      <Footer />
    </div>
  );
}
