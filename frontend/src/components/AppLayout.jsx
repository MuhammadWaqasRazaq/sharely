import Sidebar from "./Sidebar";

// Har logged-in page ka common frame: sidebar + page content.
// Mobile par Sidebar upar top bar (56px) aur neeche bottom nav (62px) deti hai,
// is liye content ko utni jagah chhori gayi hai taake dono content ke upar na aayen.
function AppLayout({ children }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-[1440px] max-[1200px]:max-w-[1100px] max-md:block max-md:max-w-full max-md:pb-[62px] max-md:pt-14">
      <Sidebar />
      {children}
    </div>
  );
}

export default AppLayout;
