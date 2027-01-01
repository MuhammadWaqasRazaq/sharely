import Sidebar from "./Sidebar";

// Common frame for every logged-in page: sidebar + page content.
// On mobile the Sidebar provides a top bar (56px) and a bottom nav (62px),
// so the content leaves that much space so neither overlaps the content.
function AppLayout({ children }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-[1440px] max-[1200px]:max-w-[1100px] max-md:block max-md:max-w-full max-md:pb-[62px] max-md:pt-14">
      <Sidebar />
      {children}
    </div>
  );
}

export default AppLayout;
